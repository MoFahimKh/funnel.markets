'use client';

import { GET_BUNDLE, GET_POOL_FOR_PAIR, GET_TOKENS_BY_ADDRESSES, GET_TOKENS_PRICES } from '@/app/graphql/swap';
import SwapButton from '@/components/common/swapInterchange.component';
import { SwapConfirmationModal } from '@/components/swap/swapConfirmationModal.component';
import { SwapInfoFooter } from '@/components/swap/swapFooter.component';
import { SwapHeader } from '@/components/swap/swapHeader.component';
import { TokenModal } from '@/components/swap/swapTokenModal.component';
import { TokenSelector } from '@/components/swap/tokenSelector.component';
import { KHYPE_ADDRESS, QUOTE_API, SwapPageConstants, TOKABU_ADDRESS, WHYPE_ADDRESS } from '@/constants/swapPage';
import {
  bi,
  currencyAmountToFloat,
  currencyAmountToWei,
  formatDisplayAmountFromWei,
  parseCurrencyAmountToWei,
  parseUSDLike,
} from '@/helper/swapHelper';
import { useApprovalStatus } from '@/hooks/useApprovalStatus';
import { useConfirmSwap } from '@/hooks/useConfirmSwap';
import { envioClientNew } from '@/lib/apolloClient';
import { useLazyQuery, useQuery } from '@apollo/client';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PropagateLoader } from 'react-spinners';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

const L =
  (label: string) =>
  (...args: any[]) =>
    console.log(`[${label}]`, ...args);
const swapLog = L('SWAP');
const quoteLog = L('QUOTE');
const gasLog = L('GAS');
const poolLog = L('POOL');
const urLog = L('UR▶');
const warn = L('warn');
const err = L('ERR');

export interface SwapToken {
  id: any;
  name: string;
  symbol: string;
  image: string;
  address?: `0x${string}` | string;
  decimals?: number;
}

const PLACEHOLDER: SwapToken = {
  id: 'placeholder',
  name: 'Select token',
  symbol: 'Select',
  image: '/assets/icons/tokens/placeholder.svg',
};

const NATIVE_GAS_BUFFER_WEI = ethers.parseUnits('0.003', 18);

type SearchParams = { tokenA?: string; tokenB?: string };
const TOKABU = TOKABU_ADDRESS.toLowerCase();
const KHYPE = KHYPE_ADDRESS.toLowerCase();
const WHYPE = WHYPE_ADDRESS.toLowerCase();

export default function SwapPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = use(searchParams);
  return <Page searchParams={sp} />;
}

const Page = ({ searchParams }: { searchParams: SearchParams }) => {
  const {
    HYPE_NATIVE_ID,
    QUOTER_ABI,
    QUOTER_V2,
    UNIVERSAL_ROUTER,
    UNIVERSAL_ROUTER_ABI,
    ERC20_ABI,
    FACTORY,
    FACTORY_ABI,
    POOL_ABI,
    TOKABU_KHYPE_FEE,
    PERMIT2,
    PERMIT2_IFACE,
    SWAP_ROUTER,
  } = SwapPageConstants;
  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0] ?? null;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalFor, setModalFor] = useState<'in' | 'out'>('in');
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const [tokenIn, setTokenIn] = useState<SwapToken>(PLACEHOLDER);
  const [tokenOut, setTokenOut] = useState<SwapToken>(PLACEHOLDER);
  const [amountIn, setAmountIn] = useState('');
  const [amountOut, setAmountOut] = useState('');

  const [balIn, setBalIn] = useState<{ raw: bigint; dec: number } | null>(null);
  const [balOut, setBalOut] = useState<{ raw: bigint; dec: number } | null>(null);
  const [feeTier, setFeeTier] = useState<number | null>(null);

  // const [needsApproval, setNeedsApproval] = useState(false);
  // const [isApproved, setIsApproved] = useState(false);

  const [quoteRefreshTimer, setQuoteRefreshTimer] = useState<number>(0);
  const [loadingBalIn, setLoadingBalIn] = useState(false);
  const [loadingBalOut, setLoadingBalOut] = useState(false);
  const [quoting, setQuoting] = useState(false);

  const QUOTE_REFRESH_INTERVAL = 30;
  const quoteRefreshIntervalRef = useRef<number | null>(null);
  const quoteLastRefreshRef = useRef<number>(0);

  const [sorMethodParams, setSorMethodParams] = useState<null | {
    to: string;
    data: string;
    value: string;
    deadline?: number;
  }>(null);
  const [sorReceiveWei, setSorReceiveWei] = useState<bigint | null>(null);
  const [sorGasUsd, setSorGasUsd] = useState<number | null>(null);
  const [sorLegs, setSorLegs] = useState<Array<{ fee?: number; percent?: number; outWei?: bigint }>>([]);

  const [errorIn, setErrorIn] = useState<string>('');
  const [errorOut, setErrorOut] = useState<string>('');

  const [unitOutText, setUnitOutText] = useState<string>('—');
  const [unitQuoting, setUnitQuoting] = useState(false);

  const [slippagePct, setSlippagePct] = useState<number | null>(null);
  const [lastOutWei, setLastOutWei] = useState<bigint | null>(null);

  const [balancesNonce, setBalancesNonce] = useState(0);
  const refreshBalances = useCallback(() => setBalancesNonce((n) => n + 1), []);

  const [isMaxIn, setIsMaxIn] = useState(false);
  const [maxInWei, setMaxInWei] = useState<bigint | null>(null);
  const [historyTrigger, setHistoryTrigger] = useState(0);
  const [liquidSwapCalldata, setLiquidSwapCalldata] = useState<string | null>(null);
  const [isLiquidSwapEnable, setIsLiquidSwapEnable] = useState<boolean>(true);
  const handleSwapUpdate = useCallback((status: string) => {
    if (status === 'FULFILLED') {
      setHistoryTrigger((prev) => prev + 1);
    }
  }, []);

  const [t0, t1] = useMemo(() => {
    const a0 = (tokenIn.address ?? '').toString().toLowerCase();
    const a1 = (tokenOut.address ?? '').toString().toLowerCase();
    if (!a0 || !a1) return [null, null] as const;
    const norm0 = a0 === HYPE_NATIVE_ID ? WHYPE_ADDRESS.toLowerCase() : a0;
    const norm1 = a1 === HYPE_NATIVE_ID ? WHYPE_ADDRESS.toLowerCase() : a1;
    return norm0 < norm1 ? [norm0, norm1] : [norm1, norm0];
  }, [tokenIn.address, tokenOut.address]);

  const [routerWETH, setRouterWETH] = useState<string | null>(null);

  const [urPlan, setUrPlan] = useState<null | {
    commandsHex: string;
    inputs: string[];
    deadline: number;
    msgValue: bigint;
    minOut: bigint;
    amountInWei: bigint;
    pathHex: string;
    fees: number[];
    tokens: string[];
  }>(null);

  const [getTokens, { data: initialTokenData }] = useLazyQuery(GET_TOKENS_BY_ADDRESSES, { client: envioClientNew });

  const { data: poolData } = useQuery(GET_POOL_FOR_PAIR, {
    client: envioClientNew,
    variables: {
      t0: t0 ?? '',
      t1: t1 ?? '',
    },
    skip: !t0 || !t1,
    fetchPolicy: 'cache-first',
  });

  const poolId = useMemo(() => poolData?.Pool?.[0]?.id?.toString().toLowerCase() ?? null, [poolData]);

  const { data: bundleData } = useQuery(GET_BUNDLE, {
    client: envioClientNew,
    fetchPolicy: 'cache-first',
  });

  const nativeUsd = useMemo(() => {
    const bundle = bundleData?.Bundle?.[0];
    const price = Number(bundle?.ethPriceUSD ?? 0);
    return price;
  }, [bundleData]);

  const inId = useMemo(() => {
    const a = (tokenIn.address ?? '').toString();
    if (!a) return null;
    const target = a === HYPE_NATIVE_ID ? (routerWETH ?? WHYPE_ADDRESS) : a;
    return target.startsWith('0x') ? `999-${target.toLowerCase()}` : target.toLowerCase();
  }, [tokenIn.address, routerWETH, HYPE_NATIVE_ID, WHYPE_ADDRESS]);

  const outId = useMemo(() => {
    const b = (tokenOut.address ?? '').toString();
    if (!b) return null;
    const target = b === HYPE_NATIVE_ID ? (routerWETH ?? WHYPE_ADDRESS) : b;
    return target.startsWith('0x') ? `999-${target.toLowerCase()}` : target.toLowerCase();
  }, [tokenOut.address, routerWETH, HYPE_NATIVE_ID, WHYPE_ADDRESS]);

  const bothSelected = Boolean(inId && outId);

  const { data: pricesData } = useQuery(GET_TOKENS_PRICES, {
    client: envioClientNew,
    variables: { a: inId ?? '', b: outId ?? '' },
    skip: !bothSelected,
    fetchPolicy: 'cache-first',
  });
  console.log('pricesData', pricesData);
  const priceInUSD = useMemo(() => {
    if (!bothSelected || !nativeUsd) return null;
    const der = Number(pricesData?.tokenA?.derivedETH ?? 0);
    return der * nativeUsd;
  }, [pricesData?.tokenA?.derivedETH, nativeUsd, bothSelected]);

  const priceOutUSD = useMemo(() => {
    if (!bothSelected || !nativeUsd) return null;
    const der = Number(pricesData?.tokenB?.derivedETH ?? 0);
    return der * nativeUsd;
  }, [pricesData?.tokenB?.derivedETH, nativeUsd, bothSelected]);

  const amountInUSD = useMemo(() => {
    const a = Number(amountIn || 0);
    return bothSelected && priceInUSD && a > 0 ? a * priceInUSD : null;
  }, [amountIn, priceInUSD, bothSelected]);

  const amountOutUSD = useMemo(() => {
    const b = Number(amountOut || 0);
    return bothSelected && priceOutUSD && b > 0 ? b * priceOutUSD : null;
  }, [amountOut, priceOutUSD, bothSelected]);

  const pctDiff = useMemo(() => {
    if (!bothSelected || !amountInUSD || !amountOutUSD || amountInUSD <= 0) return null;
    return ((amountOutUSD - amountInUSD) / amountInUSD) * 100;
  }, [bothSelected, amountInUSD, amountOutUSD]);

  const gasUsd = sorGasUsd;

  const getProvider = useCallback(async () => {
    if (!activeWallet) throw new Error('Connect wallet');
    const eip1193 = await activeWallet.getEthereumProvider();
    const provider = new ethers.BrowserProvider(eip1193);
    if (typeof (provider as any).pollingInterval === 'number') {
      (provider as any).pollingInterval = 1000;
    }
    const { chainId } = await provider.getNetwork();
    swapLog('Provider ready', { chainId: chainId.toString() });
    return provider;
  }, [activeWallet]);

  const startQuoteRefreshTimer = useCallback(() => {
    if (quoteRefreshIntervalRef.current !== null) {
      clearInterval(quoteRefreshIntervalRef.current);
    }

    setQuoteRefreshTimer(QUOTE_REFRESH_INTERVAL);
    quoteLastRefreshRef.current = Date.now();

    let secondsElapsed = 0;

    quoteRefreshIntervalRef.current = window.setInterval(() => {
      secondsElapsed += 1;

      if (secondsElapsed >= QUOTE_REFRESH_INTERVAL) {
        if (quoteRefreshIntervalRef.current !== null) {
          clearInterval(quoteRefreshIntervalRef.current);
          quoteRefreshIntervalRef.current = null;
        }
        setQuoteRefreshTimer(0);
        quoteLog('Quote refresh timer complete - auto refresh will trigger');
      } else {
        setQuoteRefreshTimer(QUOTE_REFRESH_INTERVAL - secondsElapsed);
      }
    }, 1000);
  }, [QUOTE_REFRESH_INTERVAL]);

  // Check approval status when quote parameters change
  const { needsApproval, isApproved, setIsApproved } = useApprovalStatus(
    tokenIn,
    amountIn,
    getProvider,
    balIn,
    isMaxIn,
    maxInWei,
    sorMethodParams,
    isLiquidSwapEnable,
  );

  useEffect(() => {
    return () => {
      if (quoteRefreshIntervalRef.current !== null) {
        clearInterval(quoteRefreshIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const tokenA_addr = searchParams.tokenA?.toLowerCase();
    const tokenB_addr = searchParams.tokenB?.toLowerCase();
    if (tokenA_addr && tokenB_addr) getTokens({ variables: { addresses: [tokenA_addr, tokenB_addr] } });
  }, [searchParams, getTokens]);

  useEffect(() => {
    if (initialTokenData?.Token && initialTokenData.Token.length > 0) {
      const tokenA_addr = searchParams.tokenA?.toLowerCase();
      const tokenB_addr = searchParams.tokenB?.toLowerCase();

      const tokenA_data = initialTokenData.Token.find((t: any) => t.id === tokenA_addr);
      const tokenB_data = initialTokenData.Token.find((t: any) => t.id === tokenB_addr);

      const mk = (d: any): SwapToken => ({
        id: d.id,
        address: d.id,
        name: d.name,
        symbol: d.symbol,
        decimals: Number(d.decimals),
        image: `/assets/icons/tokens/placeholder.svg`,
      });

      if (tokenA_data) {
        setTokenIn(mk(tokenA_data));
      }
      if (tokenB_data) {
        setTokenOut(mk(tokenB_data));
      }
    }
  }, [initialTokenData, searchParams]);

  useEffect(() => {
    const ft = Number(poolData?.pools?.[0]?.feeTier ?? NaN);
    if (Number.isFinite(ft)) {
      poolLog('Fee tier updated from subgraph', { feeTier: ft });
      setFeeTier(ft);
    }
  }, [poolData]);

  useEffect(() => {
    (async () => {
      try {
        if (!activeWallet) return;
        const provider = await getProvider();
        const ur = new ethers.Contract(UNIVERSAL_ROUTER, UNIVERSAL_ROUTER_ABI, provider);
        const w: string = await ur.WETH9();
        swapLog('Router.WETH9', { w });
        setRouterWETH(w.toLowerCase());
      } catch (e) {
        warn('UR', 'failed to read WETH9()', e);
        setRouterWETH(null);
      }
    })();
  }, [activeWallet, getProvider]);

  useEffect(() => {
    const load = async () => {
      if (!activeWallet?.address || !tokenIn.address) {
        setBalIn(null);
        return;
      }
      try {
        setLoadingBalIn(true);
        const provider = await getProvider();
        if (tokenIn.address === HYPE_NATIVE_ID) {
          const raw = await provider.getBalance(activeWallet.address);
          setBalIn({ raw, dec: 18 });
        } else {
          const erc = new ethers.Contract(tokenIn.address as string, ERC20_ABI, provider);
          const [raw, dec] = await Promise.all([
            erc.balanceOf(activeWallet.address),
            (async () =>
              typeof tokenIn.decimals === 'number' ? tokenIn.decimals : Number(await erc.decimals()) || 18)(),
          ]);
          swapLog('Balance ERC20 IN', {
            token: tokenIn.address,
            raw: bi(raw),
            dec,
          });
          setBalIn({ raw, dec });
        }
      } catch {
        setBalIn(null);
      } finally {
        setLoadingBalIn(false);
      }
    };
    load();
  }, [activeWallet?.address, tokenIn.address, tokenIn.decimals, getProvider, balancesNonce]);

  useEffect(() => {
    const load = async () => {
      if (!activeWallet?.address || !tokenOut.address) {
        setBalOut(null);
        return;
      }
      try {
        setLoadingBalOut(true);
        const provider = await getProvider();
        if (tokenOut.address === HYPE_NATIVE_ID) {
          const raw = await provider.getBalance(activeWallet.address);
          setBalOut({ raw, dec: 18 });
        } else {
          const erc = new ethers.Contract(tokenOut.address as string, ERC20_ABI, provider);
          const [raw, dec] = await Promise.all([
            erc.balanceOf(activeWallet.address),
            (async () =>
              typeof tokenOut.decimals === 'number' ? tokenOut.decimals : Number(await erc.decimals()) || 18)(),
          ]);
          swapLog('Balance ERC20 OUT', {
            token: tokenOut.address,
            raw: bi(raw),
            dec,
          });
          setBalOut({ raw, dec });
        }
      } catch {
        setBalOut(null);
      } finally {
        setLoadingBalOut(false);
      }
    };
    load();
  }, [activeWallet?.address, tokenOut.address, tokenOut.decimals, getProvider, balancesNonce]);

  const balanceTextIn = useMemo(() => (balIn ? ethers.formatUnits(balIn.raw, balIn.dec) : '0.00'), [balIn]);
  const balanceTextOut = useMemo(() => (balOut ? ethers.formatUnits(balOut.raw, balOut.dec) : '0.00'), [balOut]);

  useEffect(() => {
    setIsMaxIn(false);
    setMaxInWei(null);
  }, [tokenIn.address]);

  const debRef = useRef<number | null>(null);
  const unitQuoteReqId = useRef(0);

  const tryGetPool = useCallback(
    async (a: string, b: string, fee: number) => {
      const provider = await getProvider();
      const factory = new ethers.Contract(FACTORY, FACTORY_ABI, provider);
      const [t0, t1] = a.toLowerCase() < b.toLowerCase() ? [a, b] : [b, a];
      const pool: string = await factory.getPool(t0, t1, fee);
      return pool && pool !== ethers.ZeroAddress ? pool : null;
    },
    [getProvider],
  );

  const chooseWhypeKhypeFee = useCallback(async () => {
    const tiers = [100, 500, 3000, 10000];
    for (const f of tiers) {
      const p = await tryGetPool(WHYPE, KHYPE, f);
      poolLog('ensure WHYPE↔kHYPE: try', { fee: f, pool: p });
      if (p) {
        urLog('WHYPE↔kHYPE fee selected', { fee: f, pool: p });
        return f;
      }
    }
    return null as number | null;
  }, [tryGetPool]);

  const UR_ERRORS_IFACE = new ethers.Interface(['error ExecutionFailed(uint256 commandIndex, bytes reason)']);
  function decodeInnerReason(reasonBytes: string) {
    try {
      const [msg] = ethers.AbiCoder.defaultAbiCoder().decode(['string'], reasonBytes);
      return { type: 'Error(string)', message: msg as string };
    } catch {}
    try {
      const [code] = ethers.AbiCoder.defaultAbiCoder().decode(['uint256'], reasonBytes);
      return { type: 'Panic(uint256)', code: (code as bigint).toString() };
    } catch {}
    return { type: 'raw', data: reasonBytes } as const;
  }
  function decodeURRevert(e: any) {
    const data: string | undefined = e?.data || e?.error?.data || e?.value;
    if (!data) return { kind: 'unknown', raw: e } as const;
    try {
      const [idx, inner] = UR_ERRORS_IFACE.decodeErrorResult('ExecutionFailed', data);
      const innerDecoded = decodeInnerReason(inner);
      return {
        kind: 'UR.ExecutionFailed',
        commandIndex: (idx as bigint).toString(),
        inner: innerDecoded,
      } as const;
    } catch {}
    try {
      const [msg] = ethers.AbiCoder.defaultAbiCoder().decode(['string'], data.slice(10));
      return { kind: 'Error(string)', message: msg as string } as const;
    } catch {}
    return { kind: 'raw', data } as const;
  }

  async function sanityCheckPools(fee0: number, fee1: number) {
    const provider = await getProvider();
    const factory = new ethers.Contract(FACTORY, FACTORY_ABI, provider);
    const p0 = await factory.getPool(WHYPE < KHYPE ? WHYPE : KHYPE, WHYPE < KHYPE ? KHYPE : WHYPE, fee0);
    const p1 = await factory.getPool(KHYPE < TOKABU ? KHYPE : TOKABU, KHYPE < TOKABU ? TOKABU : KHYPE, fee1);
    urLog('Pools sanity', { p0, p1, fee0, fee1 });
    for (const [label, addr] of [
      ['p0', p0],
      ['p1', p1],
    ] as const) {
      try {
        const code = await provider.getCode(addr);
        urLog(`${label} code len}`, { addr, len: code?.length ?? 0 });
        if (code && code !== '0x') {
          const pool = new ethers.Contract(addr, POOL_ABI, provider);
          const s0 = await pool.slot0();
          urLog(`${label} slot0`, {
            addr,
            sqrtPriceX96: s0?.[0]?.toString?.() ?? 'n/a',
          });
        } else {
          warn('POOL', `${label} has no code`, { addr });
        }
      } catch (e) {
        err(`POOL ${label} slot0 failed`, e);
      }
    }
  }

  const buildURForWhypeTokabu = useCallback(
    async (amountInWei: bigint) => {
      const fee0 = await chooseWhypeKhypeFee();
      if (!fee0) {
        urLog('No WHYPE↔kHYPE pool found');
        return null;
      }
      await sanityCheckPools(fee0, TOKABU_KHYPE_FEE);

      const encFee = (n: number) => ethers.toBeHex(n, 3).slice(2);
      const pathHex =
        '0x' + WHYPE.slice(2) + encFee(fee0) + KHYPE.slice(2) + encFee(TOKABU_KHYPE_FEE) + TOKABU.slice(2);
      urLog('Build UR path (fallback)', {
        tokens: [WHYPE, KHYPE, TOKABU],
        fees: [fee0, TOKABU_KHYPE_FEE],
        pathHex,
      });
      return {
        pathHex,
        fees: [fee0, TOKABU_KHYPE_FEE],
        tokens: [WHYPE, KHYPE, TOKABU],
      };
    },
    [chooseWhypeKhypeFee],
  );

  const quoteWhypeToTokabu = useCallback(
    async (amountInWei: bigint) => {
      const provider = await getProvider();
      const quoter = new ethers.Contract(QUOTER_V2, QUOTER_ABI, provider);
      const built = await buildURForWhypeTokabu(amountInWei);
      if (!built) return null;

      const [W, K, T] = built.tokens;
      const [fee0, fee1] = built.fees;
      const [midOut] = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: W,
        tokenOut: K,
        amountIn: amountInWei,
        fee: fee0,
        sqrtPriceLimitX96: BigInt(0),
      });
      const [finalOut] = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: K,
        tokenOut: T,
        amountIn: midOut,
        fee: fee1,
        sqrtPriceLimitX96: BigInt(0),
      });
      quoteLog('Fallback UR quoter result', {
        midOut: bi(midOut),
        finalOut: bi(finalOut),
      });
      return { built, finalOut };
    },
    [getProvider, buildURForWhypeTokabu],
  );

  const fetchLiquidSwapQuote = useCallback(
    async (amountHuman: string) => {
      const inAddr = tokenIn.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenIn.address as string);
      const outAddr = tokenOut.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenOut.address as string);

      const normalizedAmount = (() => {
        const trimmed = (amountHuman || '0').trim();
        if (!trimmed || trimmed === '.') return '0';
        return trimmed;
      })();

      const qs = new URLSearchParams();
      qs.set('inputToken', inAddr);
      qs.set('outputToken', outAddr);
      qs.set('amount', normalizedAmount);
      qs.set('multiHop', 'true');
      qs.set('slippage', '1');

      const res = await fetch(`https://liqd.ag/api/swap/quote?${qs.toString()}`, {
        method: 'GET',
        headers: { 'content-type': 'application/json' },
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`LiquidSwap route ${res.status}: ${txt}`);
      }

      const data = await res.json();

      const outDec = tokenOut.decimals ?? 18;
      let outputAmountString: string | undefined;
      let outWei: bigint | null = null;

      if (typeof data?.amountOut === 'string' && data.amountOut) {
        outputAmountString = data.amountOut;
        try {
          outWei = ethers.parseUnits(data.amountOut, outDec);
        } catch {
          outWei = null;
        }
      } else if (typeof data?.execution?.details?.amountOut === 'string') {
        try {
          const rawOut = BigInt(data.execution.details.amountOut);
          outWei = rawOut;
          outputAmountString = ethers.formatUnits(rawOut, outDec);
        } catch {
          outWei = null;
        }
      }

      setAmountOut(outputAmountString ?? '');

      const calldata = data?.execution?.calldata as string | null;
      setLiquidSwapCalldata(calldata);

      let calculatedGasUsd = null;
      try {
        const provider = await getProvider();

        // Use getFeeData for ethers v6
        const feeData = await provider.getFeeData();
        const gasPrice = feeData.gasPrice ?? BigInt(0); // Safely fallback to 0 if null

        const estimatedGasUnits = BigInt(220000);

        if (gasPrice > BigInt(0) && nativeUsd > 0) {
          const totalGasWei = estimatedGasUnits * gasPrice;
          const totalGasEth = Number(ethers.formatEther(totalGasWei));
          calculatedGasUsd = totalGasEth * nativeUsd;
          console.log('calculatedGasUsd', calculatedGasUsd);
        }
      } catch (e) {
        console.error('Gas calculation failed', e);
      }

      setSorMethodParams(null);
      setSorReceiveWei(outWei);
      setSorGasUsd(calculatedGasUsd);
      setSlippagePct(null);
      setLastOutWei(outWei);
      setUrPlan(null);

      return {
        outputAmountString,
        outWei,
      };
    },
    [HYPE_NATIVE_ID, tokenIn.address, tokenOut.address, tokenOut.decimals, getProvider, nativeUsd],
  );

  const fetchSorQuote = useCallback(
    async (amountHuman: string) => {
      const provider = await getProvider();
      const signer = await provider.getSigner();
      const recipient = await signer.getAddress();

      const inAddr = tokenIn.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenIn.address as string);
      const outAddr = tokenOut.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenOut.address as string);

      const payload = {
        tokenIn: inAddr,
        tokenOut: outAddr,
        amount: (amountHuman || '0').trim(),
        exactIn: true,
        recipient,
        protocols: 'v3',
        chainId: 999,
      };

      quoteLog('SOR request', payload);

      const res = await fetch(QUOTE_API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Quote API ${res.status}: ${txt}`);
      }

      const data = await res.json();
      quoteLog('SOR response', data);

      const to = '0xb9D15780A0D52466cd1782f949df7FADd6276e8a' as string | undefined;
      const calldata = data?.methodParameters?.calldata as string | undefined;
      const valueHex = data?.methodParameters?.value as string | undefined;

      if (to && calldata) {
        setSorMethodParams({
          to,
          data: calldata,
          value: valueHex ?? '0x0',
          deadline: undefined,
        });
      } else {
        setSorMethodParams(null);
      }

      // Gas (USD)
      const gasUsdNum = parseUSDLike(data?.estimatedGasUsedUSD);
      setSorGasUsd(Number.isFinite(gasUsdNum) ? gasUsdNum : null);

      // Route legs (optional UI)
      const legs = Array.isArray(data?.route)
        ? data.route.map((leg: any) => {
            const legOut = parseCurrencyAmountToWei(leg?.quote);
            return {
              fee: leg?.route?.pools?.[0]?.fee ?? leg?.fee,
              percent: leg?.percent,
              outWei: legOut ?? undefined,
            };
          })
        : [];
      setSorLegs(legs);

      // >>> Display using server's ready-to-show string
      const outStr: string | undefined = data?.outputAmountString;
      if (outStr) {
        setAmountOut(outStr);
        setSorReceiveWei(null);
        setLastOutWei(null);
      } else {
        // fallback if backend ever omits it
        const outWei = currencyAmountToWei(
          data?.quote ?? data?.trade?._outputAmount,
          data?.quote?.currency?.decimals ?? tokenOut.decimals ?? 18,
        );
        setAmountOut(outWei > BigInt(0) ? ethers.formatUnits(outWei, tokenOut.decimals ?? 18) : '');
        setSorReceiveWei(outWei ?? null);
        setLastOutWei(outWei ?? null);
      }

      return {
        methodParameters: to && calldata ? { to, calldata, value: valueHex } : null,
        outputAmountString: data?.outputAmountString,
        gasUsdNum,
        legs,
      };
    },
    [getProvider, tokenIn.address, tokenOut.address, tokenOut.decimals],
  );

  const fetchSorUnitQuote = useCallback(async () => {
    const myReq = ++unitQuoteReqId.current;

    try {
      if (!tokenIn.address || !tokenOut.address) {
        if (unitQuoteReqId.current === myReq) setUnitOutText('—');
        return;
      }

      setUnitQuoting(true);

      // normalize to ERC-20 addresses for APIs
      const inAddr = tokenIn.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenIn.address as string);
      const outAddr = tokenOut.address === HYPE_NATIVE_ID ? WHYPE_ADDRESS : (tokenOut.address as string);

      if (isLiquidSwapEnable) {
        const qs = new URLSearchParams();
        qs.set('inputToken', inAddr);
        qs.set('outputToken', outAddr);
        qs.set('amount', '1');
        qs.set('multiHop', 'true');
        qs.set('slippage', '1');

        const res = await fetch(`https://liqd.ag/api/swap/quote?${qs.toString()}`, {
          method: 'GET',
          headers: { 'content-type': 'application/json' },
        });

        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();

        if (unitQuoteReqId.current !== myReq) return;

        let outStr: string | undefined = typeof data?.amountOut === 'string' ? data.amountOut : undefined;
        if (!outStr && typeof data?.execution?.details?.amountOut === 'string') {
          try {
            const rawOut = BigInt(data.execution.details.amountOut);
            outStr = ethers.formatUnits(rawOut, tokenOut.decimals ?? 18);
          } catch {
            outStr = undefined;
          }
        }

        if (outStr) {
          setUnitOutText(outStr);
        } else {
          setUnitOutText('—');
        }
      } else {
        const provider = await getProvider();
        const signer = await provider.getSigner();
        const recipient = await signer.getAddress();

        const res = await fetch(QUOTE_API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            tokenIn: inAddr,
            tokenOut: outAddr,
            amount: '1', // unit amount
            exactIn: true,
            recipient,
            protocols: 'v3',
            chainId: 999,
          }),
        });

        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();

        if (unitQuoteReqId.current !== myReq) return;

        // Prefer backend's string
        const outStr: string | undefined = data?.outputAmountString;
        if (outStr) {
          setUnitOutText(outStr);
        } else {
          // fallback (rare)
          const unitOut = currencyAmountToFloat(data?.quote ?? data?.trade?._outputAmount, tokenOut.decimals ?? 18);
          if (!Number.isFinite(unitOut) || unitOut <= 0) {
            setUnitOutText('—');
          } else {
            setUnitOutText(unitOut >= 1 ? unitOut.toFixed(6).replace(/\.?0+$/, '') : unitOut.toPrecision(6));
          }
        }
      }
    } catch {
      if (unitQuoteReqId.current === myReq) setUnitOutText('—');
    } finally {
      if (unitQuoteReqId.current === myReq) setUnitQuoting(false);
    }
  }, [getProvider, tokenIn.address, tokenOut.address, tokenIn.decimals, tokenOut.decimals, isLiquidSwapEnable]);

  const getQuote = useCallback(
    async (val: string) => {
      try {
        const a = (tokenIn.address ?? '')?.toString().toLowerCase();
        const b = (tokenOut.address ?? '')?.toString().toLowerCase();
        if (!a || !b) {
          quoteLog('Inputs cleared; resetting outputs');
          setAmountOut('');
          setSorMethodParams(null);
          setSorReceiveWei(null);
          setSorGasUsd(null);
          setSlippagePct(null);
          setLastOutWei(null);
          setUrPlan(null);
          setLiquidSwapCalldata(null);
          return;
        }

        const decIn = tokenIn.address === HYPE_NATIVE_ID ? 18 : (balIn?.dec ?? tokenIn.decimals ?? 18);

        const amountInWei = isMaxIn && maxInWei != null ? maxInWei : ethers.parseUnits(val || '0', decIn);

        if (amountInWei <= BigInt(0)) {
          setAmountOut('');
          setSorMethodParams(null);
          setSorReceiveWei(null);
          setSorGasUsd(null);
          setSlippagePct(null);
          setLastOutWei(null);
          setUrPlan(null);
          setLiquidSwapCalldata(null);
          return;
        }

        setQuoting(true);

        if (isLiquidSwapEnable) {
          await fetchLiquidSwapQuote(val);
        } else {
          const r = await fetchSorQuote(val);

          if (r?.outputAmountString) {
            setAmountOut(r.outputAmountString);
          } else {
            setAmountOut((prev) => prev || '');
          }
          setSlippagePct(null);
          setUrPlan(null);
        }
      } catch (e) {
        warn('QUOTE', 'Quote failed', e);
        toast.error('Failed to get quote');
        setAmountOut('');
        setSorMethodParams(null);
        setSorReceiveWei(null);
        setSorGasUsd(null);
        setSlippagePct(null);
        setLastOutWei(null);
        setUrPlan(null);
        setLiquidSwapCalldata(null);
      } finally {
        quoteLog('End getQuote');
        setQuoting(false);
        startQuoteRefreshTimer();
      }
    },
    [
      tokenIn.address,
      tokenOut.address,
      balIn?.dec,
      tokenIn.decimals,
      isMaxIn,
      maxInWei,
      isLiquidSwapEnable,
      fetchLiquidSwapQuote,
      fetchSorQuote,
      startQuoteRefreshTimer,
    ],
  );

  useEffect(() => {
    if (debRef.current) window.clearTimeout(debRef.current);
    debRef.current = window.setTimeout(() => {
      if (amountIn && Number(amountIn) > 0) getQuote(amountIn);
      else if (isMaxIn && maxInWei != null) getQuote(amountIn);
      else {
        setAmountOut('');
        setSorMethodParams(null);
        setSorReceiveWei(null);
        setSorGasUsd(null);
        setSlippagePct(null);
        setLastOutWei(null);
        setUrPlan(null);
        setLiquidSwapCalldata(null);
      }
    }, 250);
    return () => {
      if (debRef.current) window.clearTimeout(debRef.current);
    };
  }, [amountIn, isMaxIn, maxInWei, getQuote]);

  useEffect(() => {
    fetchSorUnitQuote();
  }, [fetchSorUnitQuote]);

  useEffect(() => {
    if (quoteRefreshTimer === 0 && ((amountIn && Number(amountIn) > 0) || (isMaxIn && maxInWei != null))) {
      if (quoteLastRefreshRef.current > 0) {
        quoteLog('Timer reached 0 - refreshing quote');
        getQuote(amountIn);
        quoteLastRefreshRef.current = 0;
      }
    }
  }, [quoteRefreshTimer, amountIn, isMaxIn, maxInWei, getQuote]);

  const { confirmSwap, ensurePermit2Ready, approving, swapping, wrapping, unwrapping } = useConfirmSwap({
    authenticated,
    login: async () => {
      await Promise.resolve(login());
    },
    amountIn,
    amountOut,
    amountInUSD,
    tokenIn,
    tokenOut,
    feeTier,
    balInDec: balIn?.dec ?? null,
    balOutDec: balOut?.dec ?? null,
    isMaxIn,
    maxInWei,
    getProvider,
    refreshBalances,
    sorMethodParams,
    urPlan,
    buildURForWhypeTokabu,
    quoteWhypeToTokabu,
    routerWETH,
    handleSwapUpdate,
    isLiquidSwapEnable,
    liquidSwapCalldata,
  });

  const handleConfirm = useCallback(async () => {
    await confirmSwap();
    toast.success('Swap completed');
    setAmountIn('');
    setAmountOut('');
    setIsMaxIn(false);
    setMaxInWei(null);
    setUrPlan(null);
    setLiquidSwapCalldata(null);
  }, [confirmSwap]);

  const handleModalOpen = (selectorType: 'in' | 'out') => {
    setModalFor(selectorType);
    setIsModalOpen(true);
  };
  const handleTokenSelect = (token: SwapToken) => {
    swapLog('Token selected', { modalFor, token });
    if (modalFor === 'in') {
      if (token.address === tokenOut.address) setTokenOut(tokenIn);
      setTokenIn(token);
      setErrorIn('');
    } else {
      if (token.address === tokenIn.address) setTokenIn(tokenOut);
      setTokenOut(token);
      setErrorOut('');
    }
    setIsModalOpen(false);
  };
  const handleSwapTokens = () => {
    setTokenIn(tokenOut);
    setTokenOut(tokenIn);
    setAmountIn('');
    setAmountOut('');
    setIsMaxIn(false);
    setMaxInWei(null);
    setUrPlan(null);
    setSorMethodParams(null);
    setSorReceiveWei(null);
    setSorGasUsd(null);
    setLiquidSwapCalldata(null);
    setErrorIn('');
    setErrorOut('');
    unitQuoteReqId.current++;
    setUnitOutText('…');
  };
  const handleAmountInChange = (v: string) => {
    swapLog('AmountIn changed', { v });
    setIsMaxIn(false);
    setMaxInWei(null);
    setAmountIn(v);

    let error = '';
    if (v) {
      if (!tokenIn.address) {
        error = 'Select a token';
      } else if (isNaN(Number(v))) {
        error = 'Invalid amount';
      } else if (balIn) {
        try {
          const need = ethers.parseUnits(v, balIn.dec);
          if (need > balIn.raw) {
            error = 'Insufficient balance';
          }
        } catch {
          error = 'Invalid amount format';
        }
      }
    }
    setErrorIn(error);
  };
  const onMaxIn = () => {
    if (!balIn) return;
    let wei = balIn.raw;
    if (tokenIn.address === HYPE_NATIVE_ID) wei = wei > NATIVE_GAS_BUFFER_WEI ? wei - NATIVE_GAS_BUFFER_WEI : BigInt(0);
    setIsMaxIn(true);
    setMaxInWei(wei);
    const formattedAmount = formatDisplayAmountFromWei(wei, balIn.dec);
    setAmountIn(formattedAmount);
    setErrorIn('');
  };

  const exceedsBalance = useMemo(() => {
    if (!balIn) return false;
    if (isMaxIn && maxInWei != null) return false;
    if (!amountIn) return false;
    try {
      const need = ethers.parseUnits(amountIn, balIn.dec);
      return need > balIn.raw;
    } catch {
      return false;
    }
  }, [balIn, amountIn, isMaxIn, maxInWei]);

  const excludeIdsForModal = useMemo(() => {
    const other = modalFor === 'in' ? tokenOut : tokenIn;
    const ex: string[] = [];
    const otherAddr = (other.address ?? '').toString().toLowerCase();
    if (otherAddr === HYPE_NATIVE_ID) ex.push(WHYPE_ADDRESS.toLowerCase());
    if (otherAddr === WHYPE_ADDRESS.toLowerCase()) ex.push(HYPE_NATIVE_ID);
    if (routerWETH) {
      if (otherAddr === HYPE_NATIVE_ID) ex.push(routerWETH);
      if (otherAddr === routerWETH) ex.push(HYPE_NATIVE_ID);
    }
    return ex;
  }, [modalFor, tokenIn.address, tokenOut.address, routerWETH]);
  const ctaDisabledBase =
    (!amountIn && !isMaxIn) ||
    !tokenIn.address ||
    !tokenOut.address ||
    swapping ||
    approving ||
    wrapping ||
    unwrapping ||
    quoting;

  const ctaLabel = quoting
    ? 'Quoting…'
    : approving
      ? 'Approving…'
      : swapping
        ? 'Swapping…'
        : wrapping
          ? 'Wrapping'
          : unwrapping
            ? 'Unwrapping'
            : exceedsBalance
              ? `Insufficient ${tokenIn.symbol} balance`
              : 'Review';

  return (
    <div className={twMerge('relative z-10 mx-auto h-auto p-4 lg:px-0', bothSelected ? 'lg:pt-6 lg:pb-3' : 'lg:py-12')}>
      <div className="flex items-start justify-center gap-8">
        <div className="z-10 mt-0 flex w-full max-w-lg flex-col items-center gap-3 md:mt-1.5">
          <SwapHeader
            isLiquidSwapEnable={isLiquidSwapEnable}
            setIsLiquidSwapEnable={setIsLiquidSwapEnable}
            historyTrigger={historyTrigger}
          />

          <TokenSelector
            selectedToken={tokenIn}
            amount={amountIn}
            onAmountChange={handleAmountInChange}
            onSelectToken={() => handleModalOpen('in')}
            readOnly={false}
            placeholder="0.0"
            showSelectWhenEmpty
            balanceText={loadingBalIn ? '…' : balanceTextIn}
            onMax={onMaxIn}
            maxEnabled={!!balIn && balIn.raw > BigInt(0)}
            showUsd={bothSelected}
            usdValue={amountInUSD}
            error={errorIn}
          />

          <SwapButton handleSwapTokens={handleSwapTokens} />

          <TokenSelector
            selectedToken={tokenOut}
            amount={amountOut}
            onAmountChange={() => {}}
            onSelectToken={() => handleModalOpen('out')}
            readOnly
            placeholder="0.0"
            showSelectWhenEmpty
            balanceText={loadingBalOut ? '…' : balanceTextOut}
            onMax={() => {}}
            maxEnabled={false}
            isReceiver
            showUsd={bothSelected}
            usdValue={amountOutUSD}
            pctChange={pctDiff}
            error={errorOut}
            isQuoting={quoting}
            quoteRefreshTimer={quoteRefreshTimer}
            quoteRefreshInterval={QUOTE_REFRESH_INTERVAL}
          />

          <SwapInfoFooter
            tokenIn={tokenIn}
            tokenOut={tokenOut}
            amountIn={amountIn}
            amountOut={amountOut}
            gasUsd={quoting ? null : gasUsd}
            slippagePct={slippagePct}
            loading={quoting}
            unitOutText={unitOutText}
            unitQuoting={unitQuoting}
          />

          {authenticated ? (
            ctaLabel === 'Quoting…' ? (
              <button className="rounded-default pointer-events-none flex h-9 w-full items-center justify-center bg-[#F5F5F5] text-black uppercase opacity-50">
                <PropagateLoader
                  className="z-20 flex h-full w-full scale-[0.8] items-center justify-center"
                  size={10}
                  color="#17181b"
                />
              </button>
            ) : (
              <button
                onClick={() => setIsConfirmModalOpen(true)}
                disabled={ctaDisabledBase || exceedsBalance}
                className={twMerge(
                  'rounded-default !disabled:cursor-not-allowed w-full bg-[#F5F5F5] py-2 text-sm font-semibold text-black uppercase disabled:opacity-50',
                )}>
                {ctaLabel}
              </button>
            )
          ) : (
            <button
              onClick={login}
              className={twMerge(
                'rounded-default main-bg text-muted border-default w-full border py-2 text-sm font-semibold uppercase',
              )}>
              CONNECT WALLET
            </button>
          )}

          {/* {bothSelected && (
            <SwapTokenPriceCharts
              poolId={poolId}
              tokenIn={tokenIn}
              tokenOut={tokenOut}
              priceInUsd={priceInUSD}
              priceOutUsd={priceOutUSD}
            />
          )} */}
        </div>

        {/* <div className="hidden w-84 space-y-4 lg:block">
          <SwapPools />
        </div> */}
      </div>

      <SwapConfirmationModal
        isLiquidSwapEnable={isLiquidSwapEnable}
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        handleConfirm={handleConfirm}
        tokenIn={tokenIn}
        tokenOut={tokenOut}
        amountIn={amountIn}
        amountOut={amountOut}
        amountInUSD={amountInUSD}
        amountOutUSD={amountOutUSD}
        gasUsd={gasUsd}
        slippagePct={slippagePct}
        minReceive={sorReceiveWei}
        swapping={swapping}
        approving={approving}
        wrapping={wrapping}
        unwrapping={unwrapping}
        needsApproval={needsApproval}
        isApproved={isApproved}
        setIsApproved={setIsApproved}
        feeTier={feeTier}
        getProvider={getProvider}
        ensurePermit2Ready={ensurePermit2Ready}
        sorMethodParams={sorMethodParams}
      />

      <TokenModal
        isLiquidSwapEnable={isLiquidSwapEnable}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTokenSelect={handleTokenSelect}
        excludeIds={excludeIdsForModal}
      />
    </div>
  );
};
