'use client';

import { TokenModal } from '@/components/common/tokenModal.component';
import ChooseDetails from '@/components/pools/chooseDetails.component';
import { PoolsMobileTabs, type MobileTabId } from '@/components/pools/poolsMobileTabs.component';
import SetPriceRange from '@/components/pools/setPrice.component';
import { StepsPanel } from '@/components/pools/stepsPanel.component';
import { feeTiers, sampleTokens } from '@/constants/sampledata';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { funnelClient, funnelClientNew } from '@/lib/apolloClient';
import { gql, useQuery } from '@apollo/client';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, RotateCcw, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

export type FeeTier = {
  id: string;
  fee: number | string;
  feeBps: number;
  label?: string;
  badge?: string;
  subtitle?: string;
  tvl?: string | number;
  selected?: number;
  src?: 'funnel' | 'funnel-hip' | 'factory';
  poolAddress?: string | null;
  creatable?: boolean;
};

type TokenModalState = { isOpen: boolean; tokenSlot: number | null };
type Phase = 'choose' | 'range';

const GET_POOL_META = gql`
  query GetPoolMeta($id: String!) {
    Pool_by_pk(id: $id) {
      id
      feeTier
      sqrtPrice
      token0 {
        id
        symbol
        decimals
      }
      token1 {
        id
        symbol
        decimals
      }
    }
  }
`;

const GET_ALL_POOL_TOKENS = gql`
  query AllPoolTokens($limit: Int! = 500) {
    Pool(limit: $limit, order_by: { totalValueLockedUSD: desc }) {
      id
      feeTier
      totalValueLockedUSD
      sqrtPrice
      token0 {
        id
        symbol
        decimals
      }
      token1 {
        id
        symbol
        decimals
      }
    }
  }
`;
const V3_FACTORY_HIP = '0xCd7794f7eDa916216c204439060Df37CFEcA4f00';
const V3_FACTORY_STD = '0x881a87925d80fbed9618873d7e2dd34cb9006595';

const norm = (s?: string) => (s ?? '').trim().toLowerCase();

const isHip1Pair = (sa?: string, sb?: string) => {
  const A = norm(sa),
    B = norm(sb);
  const is = (x: string, y: string) => (A === norm(x) && B === norm(y)) || (A === norm(y) && B === norm(x));

  return (
    is('TOKABU', 'WHYPE') ||
    is('TOKABU', 'kHYPE') ||
    is('HSTR', 'kHYPE') ||
    is('FLIP', 'kHYPE') ||
    is('WHYPE', 'LILLY') ||
    is('LILLY', 'kHYPE') ||
    is('USOL', 'TOKABU')
  );
};

const selectFactoryForPair = (symA?: string, symB?: string) =>
  isHip1Pair(symA, symB) ? V3_FACTORY_HIP : V3_FACTORY_STD;

const FACTORY_ABI = [
  'function getPool(address,address,uint24) view returns (address)',
  'function feeAmountTickSpacing(uint24 fee) view returns (int24)',
  'function createPool(address tokenA, address tokenB, uint24 fee) returns (address pool)',
] as const;

const POOL_ABI = [
  'function initialize(uint160 sqrtPriceX96)',
  'function slot0() view returns (uint160 sqrtPriceX96,int24 tick,uint16, uint16, uint16, uint8, bool initialized)',
] as const;

const IERC20_ABI = ['function decimals() view returns (uint8)'] as const;

const lc = (v: unknown) => String(v ?? '').toLowerCase();
const trimZeros = (s: string) => s.replace(/\.?0+$/, '');

const pickFromSamples = (addrOrSym: string) => {
  const key = lc(addrOrSym);
  const byId = (sampleTokens as any[]).find((t) => lc(t.id ?? t.address) === key);
  if (byId) return byId;
  const bySym = (sampleTokens as any[]).find((t) => lc(t.symbol) === key);
  if (bySym) return bySym;
  return null;
};
const makeToken = (id: string, symbol?: string | null, decimal?: number) => {
  const fromSamples = pickFromSamples(id) || {};
  const sym = symbol ?? (fromSamples as any).symbol ?? `${id.slice(0, 4).toUpperCase()}…${id.slice(-4).toUpperCase()}`;
  return {
    id,
    address: id,
    symbol: sym,
    imageUrl: (fromSamples as any).imageUrl ?? null,
    decimals: decimal,
  };
};

function unitsFromFeeValue(raw: number | string): number {
  // Converts UI fee (like 0.05, "0.05%", 1, "1%") to Uniswap V3 fee units (hundredths of a bip)
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (s.endsWith('%')) {
      const pct = parseFloat(s.slice(0, -1));
      if (!Number.isFinite(pct)) return NaN;
      return Math.round(pct * 100); // 1% -> 100, 0.05% -> 5
    }
    const n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    if (n <= 1) return Math.round(n * 1e4); // 0.05 -> 500
    if (n <= 100) return Math.round(n * 100); // 1 -> 100
    return Math.round(n); // already bps
  }
  const n = raw;
  if (!Number.isFinite(n)) return NaN;
  if (n <= 1) return Math.round(n * 1e4);
  if (n <= 100) return Math.round(n * 100);
  return Math.round(n);
}

const feeUnitsToPercentLabel = (bps: number) => `${(bps / 1e4).toFixed(2).replace(/\.?0+$/, '')}%`;

const TX_FEE_BPS = 3000 as const;

const normalizeTierFromUnits = (feeBps: number): FeeTier => ({
  id: `pool-${feeBps}`,
  fee: feeBps / 1e4,
  feeBps,
  label: feeUnitsToPercentLabel(feeBps),
  badge: feeUnitsToPercentLabel(feeBps),
});

// ---------- helpers to explain reverts & check deploys ----------
const extractErr = (err: any) =>
  err?.info?.error?.message || err?.reason || err?.shortMessage || err?.message || 'Reverted';

async function hasCode(provider: ethers.Provider, addr: string) {
  try {
    const code = await provider.getCode(addr);
    return code && code !== '0x';
  } catch {
    return false;
  }
}

async function simulateCreatePool(
  factory: ethers.Contract,
  tokenA: string,
  tokenB: string,
  feeBps: number,
): Promise<{ ok: boolean; reason?: string }> {
  try {
    await factory.createPool.staticCall(tokenA, tokenB, feeBps);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: extractErr(e) };
  }
}
// ----------------------------------------------------------------

type PoolEdge = {
  poolId: string;
  feeTier: number;
  tvl: number;
  src: 'funnel' | 'funnel-hip';
};

type SearchParams = {
  tokenA?: string;
  tokenB?: string;
  fee?: string;
  poolId?: string;
  src?: string;
};

export default function NewPositionPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = use(searchParams);
  return <NewPosition searchParams={sp} />;
}

const NewPosition = ({ searchParams }: { searchParams: SearchParams }) => {
  const router = useRouter();
  const handleMobileTabSelect = useCallback(
    (tab: MobileTabId) => {
      if (tab === 'positions') router.push('/pools');
      else router.push('/pools/explore');
    },
    [router],
  );

  const modalRef = useRef<HTMLDivElement>(null);
  useOnClickOutside(modalRef as React.RefObject<HTMLElement>, () => setSettingModal(false));

  const [phase, setPhase] = useState<Phase>('choose');
  const [selectedToken1, setSelectedToken1] = useState<any>(null);
  const [selectedToken2, setSelectedToken2] = useState<any>(null);
  const [selectedFeeTier, setSelectedFeeTier] = useState<FeeTier>(feeTiers[0]);
  const [feeTierModal, setFeeTierModal] = useState(false);
  const [settingModal, setSettingModal] = useState(false);
  const [maxSlippage, setMaxSlippage] = useState('Auto');
  const [customSlippage, setCustomSlippage] = useState('2.5');
  const [txDeadline, setTxDeadline] = useState('30');
  const [tokenModal, setTokenModal] = useState<TokenModalState>({
    isOpen: false,
    tokenSlot: null,
  });
  const [tokensForModal, setTokensForModal] = useState<any[]>([]);
  const [showPriceWarning, setShowPriceWarning] = useState(false);

  const tokenAParam = searchParams.tokenA || '';
  const tokenBParam = searchParams.tokenB || '';
  const feeParam = searchParams.fee || '';
  const poolIdParam = searchParams.poolId || '';
  const srcParam = (searchParams.src || '').toLowerCase();

  const poolClient = srcParam === 'funnel-hip' ? funnelClientNew : funnelClient;

  const [isProcessing, setIsProcessing] = useState(false);

  const { data: poolMeta } = useQuery(GET_POOL_META, {
    client: funnelClient,
    variables: { id: lc(poolIdParam) },
    skip: !poolIdParam,
    fetchPolicy: 'network-only',
  });

  const { data: poolIndexData } = useQuery(GET_ALL_POOL_TOKENS, {
    client: funnelClient,
    fetchPolicy: 'cache-and-network',
    variables: { limit: 1000 },
  });

  const { data: poolIndexDataV1 } = useQuery(GET_ALL_POOL_TOKENS, {
    client: funnelClient,
    fetchPolicy: 'cache-and-network',
    variables: { first: 1000 },
  });

  const { data: poolIndexDataV2 } = useQuery(GET_ALL_POOL_TOKENS, {
    client: funnelClientNew,
    fetchPolicy: 'cache-and-network',
    variables: { first: 1000 },
  });

  const { tokensInPools, bestPoolForPair, tokenById } = useMemo(() => {
    // Accessing .Pool (Capitalized) instead of .pools
    const list = (poolIndexData?.Pool ?? []).map((p: any) => ({
      ...p,
      __src: 'funnel' as const,
    }));

    const tmap = new Map<string, any>();
    const best = new Map<string, Map<string, Map<number, PoolEdge>>>();

    const addEdge = (a: string, b: string, edge: PoolEdge) => {
      const A = lc(a);
      const B = lc(b);
      if (!best.has(A)) best.set(A, new Map());
      const row = best.get(A)!;
      if (!row.has(B)) row.set(B, new Map());
      const feeMap = row.get(B)!;

      const prev = feeMap.get(edge.feeTier);
      if (!prev || edge.tvl > prev.tvl) {
        feeMap.set(edge.feeTier, edge);
      }
    };

    for (const p of list) {
      const t0 = p.token0;
      const t1 = p.token1;
      if (!tmap.has(lc(t0.id))) tmap.set(lc(t0.id), makeToken(t0.id, t0.symbol, t0.decimals));
      if (!tmap.has(lc(t1.id))) tmap.set(lc(t1.id), makeToken(t1.id, t1.symbol, t1.decimals));

      const edge: PoolEdge = {
        poolId: p.id,
        feeTier: Number(p.feeTier),
        tvl: Number(p.totalValueLockedUSD ?? 0),
        src: 'funnel',
      };
      addEdge(t0.id, t1.id, edge);
      addEdge(t1.id, t0.id, edge);
    }

    return {
      tokensInPools: Array.from(tmap.values()),
      bestPoolForPair: best,
      tokenById: tmap,
    };
  }, [poolIndexData]);

  useEffect(() => {
    // 1. Try to initialize from Envio Pool Metadata (if poolIdParam was provided)
    const p = poolMeta?.Pool_by_pk;

    if (p?.token0 && p?.token1) {
      const t0 = makeToken(p.token0.id, p.token0.symbol, p.token0.decimals);
      const t1 = makeToken(p.token1.id, p.token1.symbol, p.token1.decimals);

      setSelectedToken1(t0);
      setSelectedToken2(t1);

      const units = Number(p.feeTier);
      if (Number.isFinite(units)) {
        setSelectedFeeTier(normalizeTierFromUnits(units));
      }

      setPhase('range');
      return; // Exit early if we successfully loaded from pool metadata
    }

    // 2. Fallback: Initialize from individual URL Search Params
    if (tokenAParam) {
      setSelectedToken1(makeToken(tokenAParam, pickFromSamples(tokenAParam)?.symbol));
    }
    if (tokenBParam) {
      setSelectedToken2(makeToken(tokenBParam, pickFromSamples(tokenBParam)?.symbol));
    }

    if (feeParam) {
      const units = Number(feeParam);
      if (Number.isFinite(units)) {
        setSelectedFeeTier(normalizeTierFromUnits(units));
      }
    }

    // 3. Set Phase based on parameters
    // If we have a poolId or a specific fee, we usually want to jump to range setup
    if (poolIdParam || feeParam) {
      setPhase('range');
    } else {
      setPhase('choose');
    }

    // Logic for localStorage persistence
    if (typeof window !== 'undefined') {
      if (srcParam) localStorage.setItem('ACTIVE_POOL_SRC', srcParam);
      if (poolIdParam) localStorage.setItem('ACTIVE_POOL_ID', poolIdParam);
    }
  }, [poolMeta, tokenAParam, tokenBParam, feeParam, poolIdParam, srcParam]);

  const onOpenTokenModal = (slot: 1 | 2) => {
    const pickNeighbors = (anchorTokenId: string) => {
      const anchorLc = lc(anchorTokenId);
      const row = bestPoolForPair.get(anchorLc);
      const neighborIds = row ? Array.from(row.keys()) : [];
      return neighborIds.map((id) => tokenById.get(lc(id))).filter(Boolean);
    };

    if (slot === 1) {
      if (selectedToken2) {
        const filtered = pickNeighbors(selectedToken2.id).filter((tok) => lc(tok.id) !== lc(selectedToken2.id));
        setTokensForModal(filtered);
      } else {
        setTokensForModal(tokensInPools);
      }
    } else {
      if (selectedToken1) {
        const filtered = pickNeighbors(selectedToken1.id).filter((tok) => lc(tok.id) !== lc(selectedToken1.id));
        setTokensForModal(filtered);
      } else {
        setTokensForModal(tokensInPools);
      }
    }
    setTokenModal({ isOpen: true, tokenSlot: slot });
  };

  const [factoryProbe, setFactoryProbe] = useState<
    Record<
      number,
      {
        enabled: boolean;
        pool: string | null;
        creatable?: boolean;
        reason?: string;
      }
    >
  >({});

  const probeFactory = useCallback(async (tokenA?: string | null, tokenB?: string | null, factoryAddr?: string) => {
    if (!tokenA || !tokenB || !factoryAddr) {
      setFactoryProbe({});
      return;
    }
    try {
      const provider = new ethers.JsonRpcProvider('https://rpc.hyperliquid.xyz/evm');
      const factoryRo = new ethers.Contract(factoryAddr, FACTORY_ABI, provider);

      const results: Record<
        number,
        {
          enabled: boolean;
          pool: string | null;
          creatable?: boolean;
          reason?: string;
        }
      > = {};

      const a = tokenA!;
      const b = tokenB!;
      const [tokAHasCode, tokBHasCode] = await Promise.all([hasCode(provider, a), hasCode(provider, b)]);

      for (const ft of feeTiers) {
        const bps = unitsFromFeeValue(ft.fee);
        if (!Number.isFinite(bps)) continue;

        let enabled = false;
        try {
          const ts: bigint = await factoryRo.feeAmountTickSpacing(bps);
          console.log('fee tier ts', ts, ft);
          enabled = ts !== BigInt(0);
        } catch {
          enabled = false;
        }
        if (!enabled) {
          results[bps] = {
            enabled: false,
            pool: null,
            creatable: false,
            reason: 'Fee tier disabled',
          };
          continue;
        }

        const poolAddr: string = await factoryRo.getPool(a, b, bps);
        const exists = !!poolAddr && poolAddr !== ethers.ZeroAddress;

        if (exists) {
          results[bps] = { enabled: true, pool: poolAddr, creatable: false };
          continue;
        }

        const [t0, t1] = a < b ? [a, b] : [b, a];

        if (!tokAHasCode || !tokBHasCode) {
          results[bps] = {
            enabled: true,
            pool: null,
            creatable: false,
            reason: 'Token has no bytecode on this chain',
          };
        } else {
          const sim = await simulateCreatePool(factoryRo, t0, t1, bps);
          results[bps] = {
            enabled: true,
            pool: null,
            creatable: sim.ok,
            reason: sim.ok ? undefined : sim.reason,
          };
        }
      }
      console.log('fee results', results);
      setFactoryProbe(results);
    } catch {
      setFactoryProbe({});
    }
  }, []);
  const getReferenceSqrt = useCallback(
    (a: string, b: string): string | null => {
      const A = lc(a),
        B = lc(b);

      const matchesPair = (p: any) => {
        const t0 = lc(p.token0.id),
          t1 = lc(p.token1.id);
        return (t0 === A && t1 === B) || (t0 === B && t1 === A);
      };

      // Accessing .Pool (Capitalized)
      const all = (poolIndexData?.Pool ?? [])
        .filter(matchesPair)
        .filter((p: any) => p.sqrtPrice && p.sqrtPrice !== '0');

      if (!all.length) return null;

      all.sort((x: any, y: any) => Number(y.totalValueLockedUSD ?? 0) - Number(x.totalValueLockedUSD ?? 0));

      return String(all[0].sqrtPrice);
    },
    [poolIndexData?.Pool],
  );

  useEffect(() => {
    const a = selectedToken1?.id;
    const b = selectedToken2?.id;
    if (!a || !b) {
      setFactoryProbe({});
      return;
    }

    const fa = selectFactoryForPair(selectedToken1?.symbol, selectedToken2?.symbol);
    probeFactory(a, b, fa);
  }, [selectedToken1?.id, selectedToken2?.id, selectedToken1?.symbol, selectedToken2?.symbol, probeFactory]);

  const availableFeeTiers: FeeTier[] = useMemo(() => {
    if (!selectedToken1 || !selectedToken2) return [];

    const a = lc(selectedToken1.id);
    const b = lc(selectedToken2.id);

    const row = bestPoolForPair.get(a);
    const feeMap: Map<number, PoolEdge> = row?.get(b) ?? new Map();

    const tiersFromSubgraph: FeeTier[] = Array.from(feeMap.values())
      .map((e) => {
        const feeBps = Number(e.feeTier);
        const t = normalizeTierFromUnits(feeBps);
        return {
          ...t,
          id: `fee-${t.feeBps}`,
          src: e.src,
          tvl: e.tvl,
          poolAddress: e.poolId,
          creatable: false,
        } as FeeTier;
      })
      .sort((x, y) => x.feeBps - y.feeBps);

    const seen = new Set<number>(tiersFromSubgraph.map((t) => t.feeBps));
    const merged: FeeTier[] = [...tiersFromSubgraph];

    for (const ft of feeTiers) {
      const bps = unitsFromFeeValue(ft.fee as any);
      if (!Number.isFinite(bps) || seen.has(bps)) continue;

      const probe = factoryProbe[bps];

      if (!probe || !probe.enabled) continue;

      const shouldShow = !!probe.pool || !!probe.creatable;
      if (!shouldShow) continue;

      const t = normalizeTierFromUnits(bps);
      merged.push({
        ...t,
        id: `fee-${bps}`,
        src: 'factory',
        tvl: 0,
        poolAddress: probe.pool ?? null,
        creatable: !!probe.creatable && !probe.pool,
        subtitle: !probe.pool && probe.reason ? `Blocked: ${probe.reason}` : undefined,
      });

      console.log('show bps', factoryProbe);
      seen.add(bps);
    }

    merged.sort((x, y) => x.feeBps - y.feeBps);
    return merged;
  }, [selectedToken1, selectedToken2, bestPoolForPair, factoryProbe]);

  const bestFeeBps = useMemo(() => {
    if (!selectedToken1 || !selectedToken2) return null;
    const a = lc(selectedToken1.id);
    const b = lc(selectedToken2.id);
    const row = bestPoolForPair.get(a);
    const feeMap = row?.get(b);
    if (!feeMap) return null;
    const edges = Array.from(feeMap.values());
    if (!edges.length) return null;
    const top = edges.reduce((best, e) => (e.tvl > best.tvl ? e : best), edges[0]);
    return top.feeTier;
  }, [selectedToken1, selectedToken2, bestPoolForPair]);

  const handleTokenSelect = (token: any) => {
    if (tokenModal.tokenSlot === 1) {
      if (selectedToken2 && lc(selectedToken2.id) === lc(token.id)) return;
      setSelectedToken1(token);
    } else if (tokenModal.tokenSlot === 2) {
      if (selectedToken1 && lc(selectedToken1.id) === lc(token.id)) return;
      setSelectedToken2(token);
    }
    setTokenModal({ isOpen: false, tokenSlot: null });
  };

  useEffect(() => {
    const a = selectedToken1?.id ? lc(selectedToken1.id) : null;
    const b = selectedToken2?.id ? lc(selectedToken2.id) : null;
    if (!a || !b) return;

    const row = bestPoolForPair.get(a);
    const feeMap = row?.get(b);
    if (!feeMap) return;

    const edges = Array.from(feeMap.values());
    if (!edges.length) return;

    if (!selectedFeeTier) {
      const top = edges.reduce((best, e) => (e.tvl > best.tvl ? e : best), edges[0]);
      setSelectedFeeTier(normalizeTierFromUnits(top.feeTier));
      return;
    }

    const selectedBps = unitsFromFeeValue(selectedFeeTier.fee as any);
    const existsInSubgraph = feeMap.has(selectedBps);
    const selectedFromFactory = (selectedFeeTier as any).src === 'factory';

    if (!existsInSubgraph && selectedFromFactory) return;

    if (!existsInSubgraph) {
      const top = edges.reduce((best, e) => (e.tvl > best.tvl ? e : best), edges[0]);
      setSelectedFeeTier(normalizeTierFromUnits(top.feeTier));
    }
  }, [selectedToken1?.id, selectedToken2?.id, bestPoolForPair, selectedFeeTier?.id]);

  const handleContinue = async () => {
    if (!selectedToken1 || !selectedToken2 || !selectedFeeTier) return;

    setIsProcessing(true);
    try {
      const a = lc(selectedToken1.id);
      const b = lc(selectedToken2.id);
      const factoryAddr = selectFactoryForPair(selectedToken1?.symbol, selectedToken2?.symbol);

      const feeBps =
        typeof (selectedFeeTier as any).feeBps === 'number'
          ? (selectedFeeTier as any).feeBps
          : unitsFromFeeValue(selectedFeeTier.fee as any);

      const row = bestPoolForPair.get(a);
      const poolEdge = row?.get(b)?.get(feeBps);
      if (poolEdge?.poolId) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ACTIVE_POOL_ID', poolEdge.poolId);
          localStorage.setItem('ACTIVE_POOL_SRC', poolEdge.src);
          const usp = new URLSearchParams(window.location.search);
          usp.set('poolId', poolEdge.poolId);
          usp.set('fee', String(feeBps));
          usp.set('tokenA', a);
          usp.set('tokenB', b);
          usp.set('src', poolEdge.src);
          router.replace(`${window.location.pathname}?${usp.toString()}`);
        }
        setPhase('range');
        setIsProcessing(false);
        return;
      }

      const anyEth = (window as any)?.ethereum;
      const provider =
        anyEth && anyEth.request
          ? new ethers.BrowserProvider(anyEth)
          : new ethers.JsonRpcProvider(
              (process as any).env?.NEXT_PUBLIC_RPC_URL_HYPEREVM ?? (process as any).env?.RPC_URL_HYPEREVM ?? '',
            );

      if (!(provider instanceof ethers.BrowserProvider)) {
        throw new Error('Please connect a wallet');
      }

      const signer = await provider.getSigner();
      const factoryRo = new ethers.Contract(factoryAddr, FACTORY_ABI, provider);
      const factoryRw = new ethers.Contract(factoryAddr, FACTORY_ABI, signer);

      const ts: bigint = await factoryRo.feeAmountTickSpacing(feeBps);
      if (ts === BigInt(0)) {
        toast.error(`Fee tier ${feeUnitsToPercentLabel(feeBps)} is disabled on this factory.`);
        return;
      }

      const [tokenA, tokenB] = a < b ? [a, b] : [b, a];

      const pre = await factoryRo.getPool(tokenA, tokenB, feeBps);
      if (pre && pre !== ethers.ZeroAddress) {
        toast.message('Pool already exists. Opening range setup…');
        if (typeof window !== 'undefined') {
          const usp = new URLSearchParams(window.location.search);
          usp.set('poolId', pre);
          usp.set('fee', String(feeBps));
          usp.set('tokenA', tokenA);
          usp.set('tokenB', tokenB);
          usp.set('src', 'factory');
          router.replace(`${window.location.pathname}?${usp.toString()}`);
        }
        setPhase('range');
        return;
      }

      const sim = await simulateCreatePool(factoryRo, tokenA, tokenB, feeBps);
      if (!sim.ok) {
        toast.error(`Cannot create pool: ${sim.reason}`);
        return;
      }

      //@ts-expect-error : ignore

      const GAS_MULT_NUM = 15n;
      //@ts-expect-error : ignore
      const GAS_MULT_DEN = 10n;
      //@ts-expect-error : ignore
      const MIN_PAD = 50_000n;
      //@ts-expect-error : ignore
      const MAX_CAP = 6_500_000n;

      let gasLimit: bigint;
      try {
        //@ts-expect-error : ignore
        const est = await factoryRw.estimateGas.createPool(tokenA, tokenB, feeBps);
        let boosted = (est * GAS_MULT_NUM) / GAS_MULT_DEN;
        if (boosted < est + MIN_PAD) boosted = est + MIN_PAD;
        gasLimit = boosted > MAX_CAP ? MAX_CAP : boosted;
      } catch {
        //@ts-expect-error : ignore
        gasLimit = 6817374n;
      }

      const tx = await factoryRw.createPool(tokenA, tokenB, feeBps, {
        gasLimit,
      });
      toast.message(`Creating pool at ${feeUnitsToPercentLabel(feeBps)}`, {
        description: tx.hash,
      });
      await tx.wait();

      const poolAddr: string = await factoryRo.getPool(tokenA, tokenB, feeBps);
      if (!poolAddr || poolAddr === ethers.ZeroAddress) {
        toast.error('Pool creation mined but no pool address returned.');
        return;
      }

      try {
        const refSqrt = getReferenceSqrt(tokenA, tokenB);
        if (refSqrt) {
          const poolRw = new ethers.Contract(poolAddr, POOL_ABI, signer);
          const s0 = await poolRw.slot0();
          const alreadyInitialized: boolean = Boolean(s0[6]);

          if (!alreadyInitialized || s0[0] === BigInt(0)) {
            const target = BigInt(refSqrt);

            let initGas: bigint;
            try {
              const est2 = await poolRw.initialize.estimateGas(target);
              initGas = (est2 * GAS_MULT_NUM) / GAS_MULT_DEN;
            } catch {
              //@ts-expect-error : ignore
              initGas = 250_000n;
            }

            const tx2 = await poolRw.initialize(target, { gasLimit: initGas });
            toast.message('Initializing pool', {
              description: tx2.hash,
            });
            await tx2.wait();
            toast.success('Pool initialized');
          }
        } else {
          toast.message('No reference price found. Pool left uninitialized.');
        }
      } catch (e) {
        toast.error(`Initialize failed: ${extractErr(e)}`);
      }

      const whichFactory = factoryAddr === V3_FACTORY_HIP ? 'funnel-hip' : 'funnel';

      const usp = new URLSearchParams();
      usp.set('tokenA', tokenA);
      usp.set('tokenB', tokenB);
      usp.set('fee', String(feeBps));
      usp.set('poolId', poolAddr);
      usp.set('src', whichFactory);
      const target = `/pools/new?${usp.toString()}`;

      toast.success('New pool created', {
        description: `Pool: ${poolAddr}`,
        action: {
          label: 'Take me to pool',
          onClick: () => {
            router.replace(target);
            setPhase('range');
          },
        },
        duration: Infinity,
        dismissible: true,
      });
    } catch (err: any) {
      const msg = err?.info?.error?.message || err?.reason || err?.shortMessage || err?.message || 'Create pool failed';
      toast.error(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setSelectedToken1(null);
    setSelectedToken2(null);
    setSelectedFeeTier(feeTiers[0]);
    setMaxSlippage('Auto');
    setCustomSlippage('2.5');
    setTxDeadline('30');
    setPhase('choose');
    if (typeof window !== 'undefined') {
      const usp = new URLSearchParams(window.location.search);
      usp.delete('poolId');
      usp.delete('fee');
      usp.delete('tokenA');
      usp.delete('tokenB');
      usp.delete('src');
      router.replace(`${window.location.pathname}?${usp.toString()}`);
    }
  };

  const canContinue = !!(selectedToken1 && selectedToken2 && selectedFeeTier);

  return (
    <>
      <div className="mb-3 lg:hidden">
        <PoolsMobileTabs
          activeTab="explore"
          onSelect={handleMobileTabSelect}
        />
      </div>
      <div className="relative z-10 mx-auto sm:py-12">
        <div className="mx-auto mb-4 flex flex-col items-center justify-center gap-12 px-4 sm:px-6 lg:mb-0 lg:flex-row lg:items-start">
          <div className="border-default w-full max-w-2xl rounded-xl border p-4 sm:border-none sm:px-4 lg:col-span-2">
            <div className="mb-3 flex items-center justify-between sm:mb-6">
              <h1 className="text-md font-bold sm:text-xl sm:font-semibold">NEW POSITIONS</h1>
              <div className="flex gap-2.5">
                <motion.button
                  onClick={handleReset}
                  className="flex items-center gap-1 rounded border border-transparent bg-white px-3 py-1 text-xs text-black transition-colors hover:bg-gray-100"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}>
                  <RotateCcw
                    size={14}
                    strokeWidth={2.5}
                  />
                  <p className="font-semibold">Reset</p>
                </motion.button>

                <div
                  ref={modalRef}
                  className="relative">
                  <motion.button
                    onClick={() => setSettingModal(!settingModal)}
                    className="card-bg border-default flex h-7 w-7 items-center justify-center rounded-md border transition-colors hover:border-gray-600"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}>
                    <Settings size={13} />
                  </motion.button>

                  <AnimatePresence>
                    {settingModal && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="main-bg border-default absolute top-8 right-0 z-20 w-64 space-y-2 rounded-xl border px-4 py-2 sm:rounded-[4px]">
                        <div className="flex items-center justify-between">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-white sm:font-semibold">
                            Max Slippage{' '}
                            <Info
                              fill="#727272"
                              color="black"
                              size={14}
                            />
                          </p>
                          <div className="card-bg border-default flex items-center justify-between gap-1 rounded-lg border px-0.5 py-0.5 sm:rounded sm:px-1">
                            <button
                              onClick={() => setMaxSlippage('Auto')}
                              className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors sm:rounded-xs sm:px-1.5 sm:py-0 ${
                                maxSlippage === 'Auto'
                                  ? 'bg-[#022D9299] text-white sm:bg-blue-700'
                                  : 'text-white/70 hover:text-white'
                              }`}>
                              Auto
                            </button>
                            <input
                              type="number"
                              value={customSlippage}
                              onChange={(e) => {
                                setCustomSlippage(e.target.value);
                                setMaxSlippage('Custom');
                              }}
                              className="w-9 border-none bg-transparent px-1 py-0.5 text-center text-xs font-medium text-white outline-none placeholder:text-white/40"
                              placeholder="2.5"
                            />
                            <p className="text-muted text-xs font-semibold">%</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-white sm:font-semibold">
                            Tx. deadline{' '}
                            <Info
                              fill="#727272"
                              color="black"
                              size={14}
                            />
                          </p>
                          <div className="card-bg border-default flex items-center justify-between gap-1 rounded-lg border px-1 py-0.5 sm:rounded-[4px]">
                            <input
                              type="number"
                              value={txDeadline}
                              onChange={(e) => setTxDeadline(e.target.value)}
                              className="w-12 border-none bg-transparent px-1 py-0.5 text-xs font-medium text-white outline-none placeholder:text-white/40"
                              placeholder="30"
                            />
                            <p className="text-muted text-xs font-semibold">minutes</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {phase === 'choose' ? (
              <ChooseDetails
                feeTiers={availableFeeTiers.length ? availableFeeTiers : feeTiers}
                selectedFeeTier={selectedFeeTier}
                onSelectFeeTier={setSelectedFeeTier}
                feeTierModal={feeTierModal}
                setFeeTierModal={setFeeTierModal}
                selectedToken1={selectedToken1}
                selectedToken2={selectedToken2}
                onOpenTokenModal={onOpenTokenModal}
                bestFeeBps={bestFeeBps}>
                <button
                  onClick={handleContinue}
                  className={twMerge(
                    'rounded-default w-full bg-[#F5F5F5] py-2.5 text-sm font-semibold text-black transition-colors',
                    (!canContinue || isProcessing) && '!cursor-not-allowed opacity-60',
                  )}
                  disabled={!canContinue || isProcessing}>
                  {isProcessing ? 'PROCESSING…' : 'CONTINUE'}
                </button>
              </ChooseDetails>
            ) : (
              <SetPriceRange
                tokenA={selectedToken1}
                tokenB={selectedToken2}
                feeTier={selectedFeeTier as any}
                onBack={() => setPhase('choose')}
                onRangeWarningChange={setShowPriceWarning}
              />
            )}
          </div>

          <StepsPanel
            selectedToken1={selectedToken1}
            selectedToken2={selectedToken2}
            showPriceWarning={showPriceWarning}
          />
        </div>
      </div>
      <TokenModal
        isOpen={tokenModal.isOpen}
        onClose={() => setTokenModal({ isOpen: false, tokenSlot: null })}
        onTokenSelect={handleTokenSelect}
        tokens={tokensForModal}
        setTokens={() => {}}
      />
    </>
  );
};
