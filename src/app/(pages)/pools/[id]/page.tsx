'use client';

import { Modal } from '@/components/common/modal.component';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { PoolsMobileTabs, type MobileTabId } from '@/components/pools/poolsMobileTabs.component';
import { POSITION_MANAGER as position_manager, POSITION_MANAGER_NEW as position_manager_new } from '@/constants/addLp';
import { amountsFromLiquidity, usdPerTokenFromPool } from '@/helper/v3MathHelper';
import { funnelClient } from '@/lib/apolloClient';
import { gql, useQuery } from '@apollo/client';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, ChevronDown, ChevronLeft, Dot } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import React, { useCallback, useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';

const cleanAddress = (addr: string) => (addr.includes('-') ? addr.split('-')[1] : addr);

const GET_POSITION = gql`
  query PositionDetail($id: String!) {
    Bundle_by_pk(id: "999") {
      ethPriceUSD
    }
    Position(where: { id: { _eq: $id } }) {
      id
      owner
      liquidity
      amountCollectedUSD
      depositedToken0
      depositedToken1
      withdrawnToken0
      withdrawnToken1
      tickLower # Envio returns this as an Integer
      tickUpper # Envio returns this as an Integer
      pool {
        id
        feeTier
        tick
        totalValueLockedUSD
        token0 {
          id
          symbol
          decimals
          derivedETH
        }
        token1 {
          id
          symbol
          decimals
          derivedETH
        }
      }
    }
  }
`;

const GET_POOL_CHART = gql`
  query PoolSeries($pool: String!, $d: Int!, $h: Int!, $m5: Int!, $m1: Int!) {
    # Using lowercase relationship names as per your requirement
    day: PoolDayData(where: { pool_id: { _eq: $pool } }, limit: $d, order_by: { date: desc }) {
      date
      tick
    }
    hour: PoolHourData(where: { pool_id: { _eq: $pool } }, limit: $h, order_by: { periodStartUnix: desc }) {
      date: periodStartUnix
      tick
    }
    m5: PoolFiveMinuteData(where: { pool_id: { _eq: $pool } }, limit: $m5, order_by: { periodStartUnix: desc }) {
      date: periodStartUnix
      tick
    }
    m1: PoolOneMinuteData(where: { pool_id: { _eq: $pool } }, limit: $m1, order_by: { periodStartUnix: desc }) {
      date: periodStartUnix
      tick
    }
  }
`;

const POSITION_MANAGER_ABI = [
  // positions, remove, collect, add
  'function positions(uint256 tokenId) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)',
  'function decreaseLiquidity((uint256 tokenId,uint128 liquidity,uint256 amount0Min,uint256 amount1Min,uint256 deadline)) returns (uint256,uint256)',
  'function collect((uint256 tokenId,address recipient,uint128 amount0Max,uint128 amount1Max)) returns (uint256,uint256)',
  'function increaseLiquidity((uint256 tokenId,uint256 amount0Desired,uint256 amount1Desired,uint256 amount0Min,uint256 amount1Min,uint256 deadline)) returns (uint128,uint256,uint256)',
];

const ERC20_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

const MAX_UINT = ethers.MaxUint256;
//@ts-expect-error : ignore
const MAX_UINT128 = (1n << 128n) - 1n;

const MIN_TICK_ALL = -887272;
const MAX_TICK_ALL = 887272;

// replaces your old feeToSpacing
function feeToSpacing(bips: number) {
  if (!Number.isFinite(bips) || bips <= 0) return 1;
  // Uniswap v3 rule: tickSpacing = fee / 50. Keep known exacts too.
  const known: Record<number, number> = {
    100: 1,
    250: 5,
    500: 10,
    750: 15,
    1000: 20,
    2500: 50,
    3000: 60,
    4000: 80,
    5000: 100,
    10000: 200,
  };
  return known[bips] ?? Math.max(1, Math.round(bips / 50));
}

const readTickIdx = (val: any): number | null => {
  if (val == null) return null;
  if (typeof val === 'object' && 'tickIdx' in val) return Number(val.tickIdx);
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
};

const fmtUSD = (n: number) => {
  if (!Number.isFinite(n)) return '$0.00';
  if (n > 0 && n < 0.01) return '<$0.01';
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
};
const fmtSmall = (n: number) =>
  !isFinite(n) ? '—' : n === 0 ? '0' : n >= 1e9 || n <= 1e-6 ? n.toExponential(2) : n.toFixed(6).replace(/\.?0+$/, '');
const feeBipsToPct = (b: number) => `${(b / 10_000).toFixed(2)}%`;

function FeesEarnedCard({
  positionManager,
  positionId,
  position,
  ethUsd,
  getProvider,
  activeAddress,
}: {
  positionManager: string;
  positionId: bigint;
  position: any;
  ethUsd: number;
  getProvider: () => Promise<ethers.BrowserProvider>;
  activeAddress?: string | null;
}) {
  const [claimable, setClaimable] = React.useState({
    a0: 0,
    a1: 0,
    usd0: 0,
    usd1: 0,
    usd: 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!position?.pool) return;
        const provider = await getProvider();
        const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, provider);

        const recipient = (activeAddress as `0x${string}`) ?? ethers.ZeroAddress;
        const [fee0Wei, fee1Wei] = await pm.collect.staticCall({
          tokenId: positionId,
          recipient,
          amount0Max: MAX_UINT128,
          amount1Max: MAX_UINT128,
        });

        const dec0 = Number(position.pool.token0.decimals ?? 18);
        const dec1 = Number(position.pool.token1.decimals ?? 18);
        const a0 = Number(ethers.formatUnits(fee0Wei, dec0));
        const a1 = Number(ethers.formatUnits(fee1Wei, dec1));

        // price backfill via pool tick
        let usd0 = Number(position.pool.token0.derivedETH ?? 0) * ethUsd;
        let usd1 = Number(position.pool.token1.derivedETH ?? 0) * ethUsd;
        const tick = Number(position.pool.tick ?? 0);
        const p = Math.pow(1.0001, tick) * Math.pow(10, dec0 - dec1); // token1 per token0
        if ((!usd0 || usd0 === 0) && usd1 && Number.isFinite(p)) usd0 = usd1 * p;
        if ((!usd1 || usd1 === 0) && usd0 && Number.isFinite(p) && p !== 0) usd1 = usd0 / p;

        const usd0Val = a0 * (usd0 || 0);
        const usd1Val = a1 * (usd1 || 0);

        if (!cancelled) {
          setClaimable({
            a0,
            a1,
            usd0: usd0Val,
            usd1: usd1Val,
            usd: usd0Val + usd1Val,
          });
        }
      } catch {
        if (!cancelled) setClaimable({ a0: 0, a1: 0, usd0: 0, usd1: 0, usd: 0 });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [positionId, position?.pool, ethUsd, getProvider, activeAddress]);

  const sym0 = position?.pool?.token0?.symbol ?? '—';
  const sym1 = position?.pool?.token1?.symbol ?? '—';
  const tightUSD = (n: number) => (n > 0 && n < 0.01 ? '<$0.01' : fmtUSD(n));
  const tightTok = (n: number) =>
    n === 0 ? '0' : n < 1e-6 ? '<0.000001' : n.toLocaleString(undefined, { maximumFractionDigits: 6 });

  const leftPct = (() => {
    const t = claimable.usd0 + claimable.usd1 || 1;
    return (claimable.usd0 / t) * 100;
  })();
  const rightPct = 100 - leftPct;

  return (
    <div className="border-default mb-4 rounded-2xl border px-4 py-3 sm:px-5 sm:py-4">
      <div className="text-sm font-bold text-white md:font-medium">Fees Earned</div>
      <div className="mt-2 text-4xl font-semibold tracking-tight">{tightUSD(claimable.usd)}</div>

      <div className="mt-4">
        <div className="flex h-1 w-full items-center gap-1 overflow-hidden rounded-full">
          <div
            className="h-full rounded-full"
            style={{ width: `${leftPct}%`, backgroundColor: '#22c55e' }}
          />
          <div
            className="h-full rounded-full"
            style={{ width: `${rightPct}%`, backgroundColor: '#60a5fa' }}
          />
        </div>
      </div>

      <div className="mt-6 space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <TokenIcon
              src={null}
              symbol={sym0}
              size={7}
            />
            <span className="font-bold text-white md:font-medium">{tightUSD(claimable.usd0)}</span>
          </div>
          <div className="text-muted font-bold md:font-medium">
            ≈ {tightTok(claimable.a0)} {sym0}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <TokenIcon
              src={null}
              symbol={sym1}
              size={7}
            />
            <span className="text-right font-bold text-white md:font-medium">{tightUSD(claimable.usd1)}</span>
          </div>
          <div className="text-muted text-right font-bold md:font-medium">
            ≈ {tightTok(claimable.a1)} {sym1}
          </div>
        </div>
      </div>
    </div>
  );
}

type RangeKey = '5M' | '1H' | '1D' | '1M';

export default function PositionPanel() {
  const [showAdd, setShowAdd] = useState(false);
  const [showRemove, setShowRemove] = useState(false);
  const [showCollect, setShowCollect] = useState(false);
  const [range, setRange] = useState<RangeKey>('5M');
  const [inverted, setInverted] = useState(false);
  const CHART_H = 300;
  const CHART_MARGINS = { top: 10, right: 24, bottom: 70, left: 24 };
  const searchParams = useSearchParams();

  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0] ?? null;
  const router = useRouter();
  const handleMobileTabSelect = useCallback(
    (tab: MobileTabId) => {
      if (tab === 'explore') {
        router.push('/pools/explore');
      } else {
        router.push('/pools');
      }
    },
    [router],
  );

  const params = useParams<{ id: string }>();
  const src = searchParams.get('src')?.toLowerCase();
  const id = params?.id as string;
  const positionIdBn = id ? BigInt(id) : null;

  const POSITION_MANAGER = useMemo(() => {
    if (src === 'funnel') return position_manager_new;
    return position_manager;
  }, [src]);

  const { data: posRes, refetch: refetchPosition } = useQuery(GET_POSITION, {
    client: funnelClient,
    variables: { id: `funnelV3-999-${id}` },
    skip: !id,
    fetchPolicy: 'cache-first',
  });
  const position = posRes?.Position?.[0];
  const ethUsd = Number(posRes?.Bundle_by_pk?.ethPriceUSD ?? 0);

  const { data: seriesRes, refetch: refetchSeries } = useQuery(GET_POOL_CHART, {
    client: funnelClient,
    variables: {
      pool: position?.pool?.id ?? '',
      d: 30,
      h: 24,
      m5: 12,
      m1: 6,
    },
    skip: !position?.pool?.id,
    fetchPolicy: 'cache-first',
  });

  const refreshAll = useCallback(async () => {
    await refetchPosition();
    if (position?.pool?.id) {
      await refetchSeries({
        pool: position.pool.id,
        d: 30,
        h: 24,
        m5: 12,
        m1: 6,
      });
    }
  }, [refetchPosition, refetchSeries, position?.pool?.id]);

  const getProvider = useCallback(async () => {
    if (!activeWallet) throw new Error('Connect wallet');
    const eip1193 = await activeWallet.getEthereumProvider();
    return new ethers.BrowserProvider(eip1193);
  }, [activeWallet]);

  const priceInfo = useMemo(() => {
    const pool = position?.pool;
    if (!pool) return null;

    const dec0 = Number(pool.token0?.decimals ?? 18);
    const dec1 = Number(pool.token1?.decimals ?? 18);
    const toPrice = (t: number) => Math.pow(1.0001, t) * Math.pow(10, dec0 - dec1);

    const spacing = feeToSpacing(Number(pool.feeTier ?? 0));
    const MIN_TICK = Math.ceil(MIN_TICK_ALL / spacing) * spacing; // aligned to pool
    const MAX_TICK = Math.floor(MAX_TICK_ALL / spacing) * spacing;

    const lowerIdx = readTickIdx((position as any)?.tickLower) ?? MIN_TICK;
    const upperIdx = readTickIdx((position as any)?.tickUpper) ?? MAX_TICK;

    const isFullLower = lowerIdx <= MIN_TICK;
    const isFullUpper = upperIdx >= MAX_TICK;

    const minP = isFullLower ? 0 : toPrice(lowerIdx);
    const maxP = isFullUpper ? Number.POSITIVE_INFINITY : toPrice(upperIdx);
    const mkt = toPrice(Number(pool.tick ?? 0));
    const inRange = Number(pool.tick ?? 0) >= lowerIdx && Number(pool.tick ?? 0) <= upperIdx;

    return { minP, maxP, mkt, inRange };
  }, [position]);

  const [liveVals, setLiveVals] = React.useState<{
    a0: number;
    a1: number;
    v0: number;
    v1: number;
    positionUSD: number;
    usd0: number;
    usd1: number;
    poolPrice: number;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!position?.pool || !positionIdBn) {
          setLiveVals(null);
          return;
        }

        const provider = await getProvider();
        const pm = new ethers.Contract(POSITION_MANAGER, POSITION_MANAGER_ABI, provider);

        // get freshest liquidity from chain; fall back to subgraph if needed
        let liq: bigint;
        try {
          const posOnchain = await pm.positions(positionIdBn);
          liq = BigInt(posOnchain[7]);
        } catch {
          liq = BigInt(String(position.liquidity ?? '0'));
        }
        if (liq <= BigInt(0)) {
          // setLiveVals({
          //   a0: 0,
          //   a1: 0,
          //   v0: 0,
          //   v1: 0,
          //   positionUSD: 0,
          //   usd0: 0,
          //   usd1: 0,
          //   poolPrice: 0,
          // });
          return;
        }

        const dec0 = Number(position.pool?.token0?.decimals ?? 18);
        const dec1 = Number(position.pool?.token1?.decimals ?? 18);

        // simulate removing 100% liquidity
        const [o0, o1]: [bigint, bigint] = await pm.decreaseLiquidity.staticCall({
          tokenId: positionIdBn,
          liquidity: liq,
          amount0Min: BigInt(0),
          amount1Min: BigInt(0),
          deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
        });

        const a0 = Number(ethers.formatUnits(o0, dec0));
        const a1 = Number(ethers.formatUnits(o1, dec1));

        // figure out USD prices (same backfill logic as elsewhere)
        let usd0 = Number(position.pool?.token0?.derivedETH ?? 0) * ethUsd;
        let usd1 = Number(position.pool?.token1?.derivedETH ?? 0) * ethUsd;

        const tick = Number(position.pool?.tick ?? 0);
        const poolPrice =
          Math.pow(1.0001, tick) *
          Math.pow(10, Number(position.pool?.token0?.decimals ?? 18) - Number(position.pool?.token1?.decimals ?? 18));

        if ((!usd0 || usd0 === 0) && usd1 > 0 && isFinite(poolPrice)) usd0 = poolPrice * usd1;
        if ((!usd1 || usd1 === 0) && usd0 > 0 && isFinite(poolPrice) && poolPrice !== 0) usd1 = usd0 / poolPrice;

        const v0 = a0 * (usd0 || 0);
        const v1 = a1 * (usd1 || 0);

        if (!cancelled) {
          // setLiveVals({
          //   a0,
          //   a1,
          //   v0,
          //   v1,
          //   positionUSD: v0 + v1,
          //   usd0,
          //   usd1,
          //   poolPrice,
          // });
        }
      } catch {
        if (!cancelled) setLiveVals(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [positionIdBn, position, ethUsd, getProvider]);

  const computedValues = useMemo(() => {
    const pool = position?.pool;
    if (!pool) {
      return {
        positionUSD: 0,
        a0: 0,
        a1: 0,
        usd0: 0,
        usd1: 0,
        v0: 0,
        v1: 0,
        poolPrice: 0,
      };
    }

    const tickCurrent = Number(pool.tick ?? 0);
    const tickLowerIdx = readTickIdx((position as any)?.tickLower) ?? 0;
    const tickUpperIdx = readTickIdx((position as any)?.tickUpper) ?? 0;

    const dec0 = Number(pool.token0.decimals ?? 18);
    const dec1 = Number(pool.token1.decimals ?? 18);

    const { amt0, amt1 } = amountsFromLiquidity({
      L: BigInt(String(position?.liquidity ?? '0')),
      tickLower: tickLowerIdx,
      tickUpper: tickUpperIdx,
      tickCurrent,
      dec0,
      dec1,
    });

    const { usd0, usd1 } = usdPerTokenFromPool(pool, ethUsd);

    const v0 = amt0 * usd0;
    const v1 = amt1 * usd1;

    const poolPrice = Math.pow(1.0001, tickCurrent) * Math.pow(10, dec0 - dec1);

    return {
      positionUSD: Math.max(0, v0 + v1),
      a0: amt0,
      a1: amt1,
      usd0,
      usd1,
      v0,
      v1,
      poolPrice,
    };
  }, [position, ethUsd]);

  const values = computedValues;

  const token0 = position?.pool?.token0?.symbol ?? '—';
  const token1 = position?.pool?.token1?.symbol ?? '—';
  const token0Addr = position?.pool?.token0?.id ?? '';
  const token1Addr = position?.pool?.token1?.id ?? '';
  const feeTier = feeBipsToPct(Number(position?.pool?.feeTier ?? 0));
  const feeBips = Number(position?.pool?.feeTier ?? 0);
  const dec0 = Number(position?.pool?.token0?.decimals ?? 18);
  const dec1 = Number(position?.pool?.token1?.decimals ?? 18);
  const tickLowerIdx = readTickIdx((position as any)?.tickLower) ?? 0;
  const tickUpperIdx = readTickIdx((position as any)?.tickUpper) ?? 0;

  const mktPrice = Number(priceInfo?.mkt ?? 0);
  const baseSym = inverted ? (position?.pool?.token1?.symbol ?? token1) : (position?.pool?.token0?.symbol ?? token0);
  const quoteSym = inverted ? (position?.pool?.token0?.symbol ?? token0) : (position?.pool?.token1?.symbol ?? token1);
  const displayPrice = inverted ? (mktPrice ? 1 / mktPrice : 0) : mktPrice;

  const chartData = useMemo(() => {
    if (!seriesRes || !position?.pool) return [];
    const toPrice = (tick: number) =>
      Math.pow(1.0001, tick) *
      Math.pow(10, Number(position.pool.token0.decimals ?? 18) - Number(position.pool.token1.decimals ?? 18));

    // Matches the aliases 'day', 'hour', etc. used in the GET_POOL_CHART query
    const src =
      range === '5M' ? seriesRes.m1 : range === '1H' ? seriesRes.m5 : range === '1D' ? seriesRes.hour : seriesRes.day;

    const points = [...(src ?? [])].reverse();
    return points.map((p: any, i: number) => {
      const px = toPrice(Number(p.tick ?? 0));
      const y = inverted ? (px ? 1 / px : 0) : px;
      return { x: i, y, ts: Number(p.date ?? 0) * 1000 };
    });
  }, [seriesRes, position?.pool, range, inverted]);

  const [yMin, yMax] = useMemo(() => {
    if (!chartData.length) return [0, 0];
    let min = Number.POSITIVE_INFINITY,
      max = Number.NEGATIVE_INFINITY;
    for (const p of chartData) {
      if (p.y < min) min = p.y;
      if (p.y > max) max = p.y;
    }
    return [min, max];
  }, [chartData]);

  const xTickLabels = useMemo(() => {
    if (!chartData.length) return [];
    const fmt = (d: Date) =>
      range === '1M' || range === '1D'
        ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : d.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
          });
    const N = 7;
    const step = Math.max(1, Math.floor(chartData.length / (N - 1)));
    const out: string[] = [];
    for (let i = 0; i < chartData.length; i += step) out.push(fmt(new Date(chartData[i].ts)));
    if (out.length < N && chartData.length) out.push(fmt(new Date(chartData[chartData.length - 1].ts)));
    return out.slice(0, N);
  }, [chartData, range]);

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const pctFromTop = (y: number, lo: number, hi: number) => ((hi - y) / (hi - lo)) * 100;

  const overlayBox = useMemo(() => {
    if (!priceInfo || !chartData.length) return null;

    const domainLo = Math.min(...chartData.map((p) => p.y));
    const domainHi = Math.max(...chartData.map((p) => p.y));
    const span = domainHi - domainLo;
    if (!isFinite(span) || span <= 0) return null;

    let loY = inverted
      ? priceInfo.maxP === Number.POSITIVE_INFINITY
        ? Number.NEGATIVE_INFINITY
        : 1 / priceInfo.maxP
      : priceInfo.minP;

    let hiY = inverted ? (priceInfo.minP === 0 ? Number.POSITIVE_INFINITY : 1 / priceInfo.minP) : priceInfo.maxP;

    if (!isFinite(loY)) loY = domainLo;
    if (!isFinite(hiY)) hiY = domainHi;

    if (loY > hiY) [loY, hiY] = [hiY, loY];

    const loC = clamp(loY, domainLo, domainHi);
    const hiC = clamp(hiY, domainLo, domainHi);
    if (hiC <= loC) return null;

    const topPct = pctFromTop(hiC, domainLo, domainHi);
    const bottomPct = pctFromTop(loC, domainLo, domainHi);
    const heightPct = Math.max(0, Math.min(100, bottomPct - topPct)) - 20;

    return { topPct, heightPct };
  }, [priceInfo?.minP, priceInfo?.maxP, chartData, inverted]);

  return (
    <div className="min-h-screen w-full text-white">
      <div className="mb-3 lg:hidden">
        <PoolsMobileTabs
          activeTab="positions"
          onSelect={handleMobileTabSelect}
        />
      </div>
      <div className="mx-auto max-w-6xl px-6 md:py-8">
        <div className="border-default main-bg rounded-[10px] border px-3 py-3 md:rounded-2xl md:px-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="flex -space-x-2">
                <TokenIcon
                  src={null}
                  symbol={token0}
                />
                <TokenIcon
                  src={null}
                  symbol={token1}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <div className="text-[20px] font-semibold tracking-tight md:text-lg">
                    {token0}/{token1}
                  </div>
                  {/* {position?.pool?.feeTier != null && (
                    <span className="text-[11px] font-semibold uppercase tracking-wide bg-[#2B2B2B] text-white px-3 py-0.5 rounded-full">
                      {position.}
                    </span>
                  )} */}
                  <span className="border-default inline-flex items-center gap-2 rounded-full bg-[#2B2B2B] px-1 text-[14px] font-bold md:border md:px-2 md:py-0.5 md:text-xs md:font-medium">
                    {feeTier}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-1 text-xs font-medium"
                    style={{
                      color: priceInfo?.inRange ? '#00FF26' : '#FF0004',
                    }}>
                    <Dot
                      fill={priceInfo?.inRange ? '#00FF26' : '#FF0004'}
                      color={(priceInfo?.inRange ? '#00FF26' : '#FF0004') + '57'}
                      size={16}
                      strokeWidth={9}
                    />
                    {priceInfo?.inRange ? 'IN RANGE' : 'OUT OF RANGE'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex w-full items-center justify-between gap-2 md:w-auto md:flex-row md:gap-3">
              <GhostButton
                className="w-full md:w-auto"
                onClick={() => setShowAdd(true)}>
                <span className="flex h-3 w-3 items-center justify-center rounded-full bg-white text-black">＋</span>
                <p className="hidden md:block">Add Liquidity</p>
                <p className="block md:hidden">Add</p>
              </GhostButton>

              <GhostButton
                className="w-full md:w-auto"
                onClick={() => setShowRemove(true)}>
                <p className="hidden items-center gap-1 md:flex">
                  <span className="flex h-3 w-3 items-center justify-center rounded-full bg-white text-black">−</span>
                  Remove Liquidity
                </p>
                <p className="flex items-center gap-1 md:hidden">
                  <span className="flex h-3 w-3 items-center justify-center rounded-full bg-white text-black">−</span>
                  Remove
                </p>
              </GhostButton>

              <GhostButtonWhite
                className="w-full bg-white text-black md:w-auto"
                onClick={() => setShowCollect(true)}>
                Collect Fees
              </GhostButtonWhite>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column */}
          <div className="lg:col-span-8">
            <div>
              <div className="border-default rounded-2xl border p-4">
                <div className="flex items-center gap-2 text-[12px] font-semibold tracking-tight md:text-2xl">
                  <span>
                    {fmtSmall(displayPrice)} {quoteSym} = 1 {baseSym}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInverted((v) => !v)}
                    title="Switch price direction"
                    className="ml-1 inline-flex items-center rounded-md p-1 transition hover:bg-white/10">
                    <ArrowLeftRight
                      size={16}
                      className="text-zinc-400"
                    />
                  </button>
                </div>

                <div className="mt-2">
                  <div className="relative h-[200px] overflow-hidden md:h-[300px]">
                    <ResponsiveContainer
                      width="100%"
                      height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 10, right: 34, bottom: 70, left: 34 }}>
                        <XAxis
                          dataKey="x"
                          hide
                        />
                        <YAxis
                          hide
                          domain={['dataMin', 'dataMax']}
                        />

                        <Line
                          type="monotone"
                          dataKey="y"
                          strokeWidth={3}
                          dot={false}
                          isAnimationActive
                          style={{
                            filter: 'drop-shadow(0 0 6px rgba(56,189,248,0.45))',
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>

                    {overlayBox && (
                      <div
                        className="pointer-events-none absolute right-7 left-7 rounded border-t border-white/10 bg-white/10"
                        style={{
                          top: `${overlayBox.topPct}%`,
                          height: `${overlayBox.heightPct}%`,
                        }}
                      />
                    )}
                    <div className="pointer-events-none absolute top-6 right-4 text-sm font-medium text-zinc-400 select-none">
                      {yMax ? yMax.toFixed(2) : '—'}
                    </div>
                    <div className="pointer-events-none absolute top-[60%] right-4 text-sm font-medium text-zinc-400 select-none">
                      {yMin ? yMin.toFixed(2) : '—'}
                    </div>

                    <div className="pointer-events-none absolute right-7 bottom-10 left-7 flex items-center justify-between text-sm font-medium text-zinc-400 md:hidden">
                      {(xTickLabels.length ? xTickLabels.slice(0, 4) : Array(3).fill('')).map((d, i) => (
                        <span key={i}>{d}</span>
                      ))}
                    </div>
                    <div className="pointer-events-none absolute right-7 bottom-10 left-7 hidden items-center justify-between text-sm font-medium text-zinc-400 md:flex">
                      {(xTickLabels.length ? xTickLabels : Array(7).fill('')).map((d, i) => (
                        <span key={i}>{d}</span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-0 flex items-center justify-between sm:mt-4">
                    <div className="grid grid-cols-4 overflow-hidden rounded-md border border-[#454545]">
                      {(['5M', '1H', '1D', '1M'] as RangeKey[]).map((k, i) => {
                        const active = range === k;
                        return (
                          <button
                            key={k}
                            onClick={() => setRange(k)}
                            className={
                              'px-2 py-1 text-[10px] font-medium sm:px-4 sm:py-2 sm:text-sm md:border-y md:font-normal ' +
                              (i !== 0 ? 'border-l ' : '') +
                              (active
                                ? ' border-[#454545] bg-[#454545] md:border-sky-400/30 md:bg-sky-400/10 md:text-sky-300'
                                : ' border-[#454545] bg-[#1B1B1B] text-white hover:bg-white/10 md:bg-white/5 md:text-zinc-300')
                            }>
                            {k}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-default mt-8 rounded-xl border px-3 py-2 md:border-none md:p-0">
                <p className="px-1 text-[16px] font-bold md:text-xl md:font-medium">Price Range</p>
                <div className="mt-2 flex items-center justify-center sm:grid sm:grid-cols-3 md:items-start md:justify-between">
                  <div className="rounded-xl px-2 text-center md:text-left">
                    <div className="text-[10px] font-bold text-zinc-400 md:text-sm md:font-medium">Min Price</div>
                    <div className="mt-1 text-sm font-bold md:text-2xl md:font-semibold">
                      {fmtSmall(Number(priceInfo?.minP ?? 0))}
                    </div>
                    <div className="text-[10px] font-bold text-zinc-500 md:text-xs md:font-medium">
                      {token1} = 1 {token0}
                    </div>
                  </div>

                  <div className="rounded-xl px-2 text-center md:text-left">
                    <div className="text-[10px] font-bold text-zinc-400 md:text-sm md:font-medium">Max Price</div>
                    <div className="mt-1 text-sm font-bold md:text-2xl md:font-semibold">
                      {priceInfo?.maxP === Number.POSITIVE_INFINITY ? '∞' : fmtSmall(Number(priceInfo?.maxP ?? 0))}
                    </div>
                    <div className="text-[10px] font-bold text-zinc-500 md:text-xs md:font-medium">
                      {token1} = 1 {token0}
                    </div>
                  </div>

                  <div className="rounded-xl px-2 text-center md:text-left">
                    <div className="text-[10px] font-bold text-zinc-400 md:text-sm md:font-medium">Market Price</div>
                    <div className="mt-1 text-sm font-bold md:text-2xl md:font-semibold">
                      {fmtSmall(Number(priceInfo?.mkt ?? 0))}
                    </div>
                    <div className="text-[10px] font-bold text-zinc-500 md:text-xs md:font-medium">
                      {token1} = 1 {token0}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <div className="border-default rounded-[10px] border px-4 py-3 sm:px-5 sm:py-4 md:rounded-2xl">
              <div className="text-sm font-bold text-white md:font-medium">Position</div>
              <div className="mt-1 text-4xl font-semibold tracking-tight">
                {fmtUSD(Number(values?.positionUSD ?? 0))}
              </div>
              <div className="mt-5">
                <ProgressBar
                  leftPct={(() => {
                    const v0 = Math.max(0, Number(values?.v0 ?? 0));
                    const v1 = Math.max(0, Number(values?.v1 ?? 0));
                    const total = v0 + v1 || 1;
                    return (v0 / total) * 100;
                  })()}
                  rightPct={(() => {
                    const v0 = Math.max(0, Number(values?.v0 ?? 0));
                    const v1 = Math.max(0, Number(values?.v1 ?? 0));
                    const total = v0 + v1 || 1;
                    return (v1 / total) * 100;
                  })()}
                />
              </div>
              <div className="mt-2 flex items-center gap-3 text-xs font-medium text-white">
                <span className="inline-flex items-center gap-1">
                  <TokenIcon
                    src={null}
                    symbol={token0}
                    size={5}
                  />{' '}
                  {(() => {
                    const v0 = Math.max(0, Number(values?.v0 ?? 0));
                    const v1 = Math.max(0, Number(values?.v1 ?? 0));
                    const total = v0 + v1;
                    // If position is empty, don't show 0.00%, show market ratio or placeholder
                    if (total === 0) return '—';
                    return ((v0 / total) * 100).toFixed(2);
                  })()}
                  %
                </span>
                <span className="inline-flex items-center gap-1">
                  <TokenIcon
                    src={null}
                    symbol={token1}
                    size={5}
                  />{' '}
                  {(() => {
                    const v0 = Math.max(0, Number(values?.v0 ?? 0));
                    const v1 = Math.max(0, Number(values?.v1 ?? 0));
                    const total = v0 + v1;
                    if (total === 0) return '—';
                    return ((v1 / total) * 100).toFixed(2);
                  })()}
                  %
                </span>
              </div>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <TokenIcon
                      src={null}
                      symbol={token0}
                      size={6}
                    />
                    <span className="text-[16px] font-bold text-white sm:text-[14px] sm:font-medium">
                      {fmtSmall(Math.max(0, Number(values?.a0 ?? 0)))}
                    </span>
                  </div>
                  <div className="text-muted text-[16px] font-bold sm:text-[14px] sm:font-medium">{token0}</div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <TokenIcon
                      src={null}
                      symbol={token1}
                      size={6}
                    />
                    <span className="text-[16px] font-bold text-white sm:text-[14px] sm:font-medium">
                      {fmtSmall(Math.max(0, Number(values?.a1 ?? 0)))}
                    </span>
                  </div>
                  <div className="text-muted text-[16px] font-bold sm:text-[14px] sm:font-medium">{token1}</div>
                </div>
              </div>
            </div>

            {/* Live Claimable Fees */}
            {positionIdBn && (
              <FeesEarnedCard
                positionManager={POSITION_MANAGER}
                positionId={positionIdBn}
                position={position}
                ethUsd={ethUsd}
                getProvider={getProvider}
                activeAddress={activeWallet?.address ?? null}
              />
            )}
          </div>
        </div>
      </div>

      {showRemove && positionIdBn && (
        <RemoveLiquidity
          onClose={() => setShowRemove(false)}
          onSuccess={refreshAll}
          positionId={positionIdBn}
          positionManager={POSITION_MANAGER}
          token0Symbol={token0}
          token1Symbol={token1}
          token0Addr={token0Addr}
          token1Addr={token1Addr}
          feeBips={feeBips}
          tickLower={tickLowerIdx}
          tickUpper={tickUpperIdx}
          dec0={dec0}
          dec1={dec1}
          positionA0={Number(values?.a0 ?? 0)}
          positionA1={Number(values?.a1 ?? 0)}
          getProvider={getProvider}
          authenticated={authenticated}
          login={login}
        />
      )}

      {showAdd && positionIdBn && (
        <AddLiquidity
          onClose={() => setShowAdd(false)}
          onSuccess={refreshAll}
          positionId={positionIdBn}
          positionManager={POSITION_MANAGER}
          token0Symbol={token0}
          token1Symbol={token1}
          token0Addr={token0Addr}
          token1Addr={token1Addr}
          feeBips={feeBips}
          tickLower={tickLowerIdx}
          tickUpper={tickUpperIdx}
          dec0={dec0}
          dec1={dec1}
          poolPrice={Number(values?.poolPrice ?? 0)}
          getProvider={getProvider}
          authenticated={authenticated}
          login={login}
        />
      )}

      {showCollect && positionIdBn && (
        <CollectFees
          onClose={() => setShowCollect(false)}
          onSuccess={async () => {
            await refreshAll();
          }}
          positionId={positionIdBn}
          positionManager={POSITION_MANAGER}
          position={position}
          ethUsd={ethUsd}
          getProvider={getProvider}
          activeAddress={activeWallet?.address ?? null}
        />
      )}
    </div>
  );
}

/* ======================== Small UI helpers & modals ======================== */

function GhostButton({
  children,
  onClick,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`border-default flex items-center justify-center gap-2 rounded-md bg-[#2B2B2B] px-3 py-2 text-xs font-bold text-zinc-200 transition hover:bg-white/10 md:border ${className}`}>
      {children}
    </button>
  );
}

function GhostButtonWhite({
  children,
  onClick,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`border-default flex items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-xs font-bold text-black transition hover:bg-white/80 md:border ${className}`}>
      {children}
    </button>
  );
}

function ProgressBar({
  leftPct,
  rightPct,
  leftColor = '#22c55e',
  rightColor = '#60a5fa',
}: {
  leftPct: number;
  rightPct: number;
  leftColor?: string;
  rightColor?: string;
}) {
  return (
    <div className="flex h-1 w-full items-center gap-1 overflow-hidden rounded-full">
      <div
        className="h-full rounded-full"
        style={{ width: `${leftPct}%`, backgroundColor: leftColor }}
      />
      <div
        className="h-full rounded-full"
        style={{ width: `${rightPct}%`, backgroundColor: rightColor }}
      />
    </div>
  );
}

function RemoveLiquidity({
  onClose,
  positionId,
  positionManager,
  onSuccess,
  token0Symbol,
  token1Symbol,
  token0Addr,
  token1Addr,
  feeBips,
  tickLower,
  tickUpper,
  dec0,
  dec1,
  positionA0, // kept as fallback
  positionA1, // kept as fallback
  getProvider,
  authenticated,
  login,
}: {
  onClose: () => void;
  onSuccess?: () => Promise<void> | void;
  positionId: bigint;
  positionManager: string;
  token0Symbol: string;
  token1Symbol: string;
  token0Addr: string;
  token1Addr: string;
  feeBips: number;
  tickLower: number;
  tickUpper: number;
  dec0: number;
  dec1: number;
  positionA0: number;
  positionA1: number;
  getProvider: () => Promise<ethers.BrowserProvider>;
  authenticated: boolean;
  login: () => any;
}) {
  const [pct, setPct] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [liquidity, setLiquidity] = useState<bigint | null>(null);
  const [est0, setEst0] = useState<string>('0');
  const [est1, setEst1] = useState<string>('0');
  const [cur0, setCur0] = useState<string>(String(Math.max(0, Number(positionA0 ?? 0))));
  const [cur1, setCur1] = useState<string>(String(Math.max(0, Number(positionA1 ?? 0))));

  const [phase, setPhase] = useState<'idle' | 'removing' | 'collecting'>('idle');
  const LIVE_PREVIEW = false as const;

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const provider = await getProvider();
        const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, provider);
        const pos = await pm.positions(positionId);
        const liq: bigint = BigInt(pos[7]);
        if (!cancelled) setLiquidity(liq);

        if (!LIVE_PREVIEW) {
          if (!cancelled) {
            setCur0(String(positionA0 ?? 0));
            setCur1(String(positionA1 ?? 0));
          }
          return;
        }

        if (liq > BigInt(0)) {
          const params = {
            tokenId: positionId,
            liquidity: liq,
            amount0Min: BigInt(0),
            amount1Min: BigInt(0),
            deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
          };
          try {
            const [a0, a1] = await pm.decreaseLiquidity.staticCall(params);
            if (!cancelled) {
              setCur0(ethers.formatUnits(a0, dec0));
              setCur1(ethers.formatUnits(a1, dec1));
            }
          } catch {}
        } else {
          if (!cancelled) {
            setCur0('0');
            setCur1('0');
          }
        }
      } catch (e: any) {
        if (!cancelled) setErr(e?.shortMessage || e?.message || 'Failed to load position');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [positionId, getProvider, dec0, dec1, positionA0, positionA1]);

  async function preview(nextPct: number) {
    setPct(nextPct);
    setEst0('0');
    setEst1('0');
    setErr(null);

    if (!LIVE_PREVIEW) {
      const p = Math.max(0, Math.min(100, nextPct));
      const est0Num = (Math.max(0, Number(positionA0 ?? 0)) * p) / 100;
      const est1Num = (Math.max(0, Number(positionA1 ?? 0)) * p) / 100;
      setEst0(est0Num.toString());
      setEst1(est1Num.toString());
      return;
    }

    try {
      if (!liquidity || nextPct <= 0) return;
      const provider = await getProvider();
      const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, provider);
      const liqToRemove = (liquidity * BigInt(Math.floor(nextPct))) / BigInt(100);
      if (liqToRemove <= BigInt(0)) return;

      const params = {
        tokenId: positionId,
        liquidity: liqToRemove,
        amount0Min: BigInt(0),
        amount1Min: BigInt(0),
        deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
      };

      const [a0, a1] = await pm.decreaseLiquidity.staticCall(params);
      setEst0(ethers.formatUnits(a0, dec0));
      setEst1(ethers.formatUnits(a1, dec1));
    } catch (e: any) {
      setErr(e?.shortMessage || e?.message || 'Preview failed');
    }
  }

  async function onRemove() {
    try {
      if (!authenticated) {
        await login();
        return;
      }
      if (!liquidity || pct <= 0) return;

      setLoading(true);
      setPhase('removing');
      setErr(null);

      const provider = await getProvider();
      const signer = await provider.getSigner();
      const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, signer);

      const liqToRemove = (liquidity * BigInt(Math.floor(pct))) / BigInt(100);
      if (liqToRemove <= BigInt(0)) throw new Error('Nothing to remove');

      // 1) Burn liquidity
      const params = {
        tokenId: positionId,
        liquidity: liqToRemove,
        amount0Min: BigInt(0),
        amount1Min: BigInt(0),
        deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
      };
      const tx1 = await pm.decreaseLiquidity(params);
      await tx1.wait();

      // 2) Collect everything owed to the position
      setPhase('collecting');
      const me = (await signer.getAddress()) as `0x${string}`;
      const tx2 = await pm.collect({
        tokenId: positionId,
        recipient: me,
        amount0Max: MAX_UINT128,
        amount1Max: MAX_UINT128,
      });
      await tx2.wait();

      toast.success('Remove & collect successful');
      await onSuccess?.();
      onClose();
    } catch (e: any) {
      const msg = e?.shortMessage || e?.message || 'Remove failed';
      setErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setPhase('idle');
    }
  }

  const [pctInput, setPctInput] = useState<string>('0');

  return (
    <Modal
      onClose={onClose}
      title="Remove Liquidity">
      <div
        onClick={onClose}
        className="mb-6 flex w-full items-center justify-between">
        <ChevronLeft size={18} />
        <h2 className="text-lg font-semibold tracking-tight">REMOVE LIQUIDITY</h2>
        <div />
      </div>

      <div className="mb-4 flex items-center gap-4 px-2">
        <div className="flex -space-x-2">
          <TokenIcon
            src={null}
            symbol={token0Symbol}
            size={10}
          />
          <TokenIcon
            src={null}
            symbol={token1Symbol}
            size={10}
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="text-lg font-semibold tracking-tight">
              {token0Symbol}/{token1Symbol}
            </div>
          </div>
        </div>
      </div>

      <div className="border-default rounded-xl border bg-[#2B2B2B] p-4">
        <div className="text-center text-sm text-white">Withdrawal Amount</div>

        <div className="inline-flex w-full items-baseline justify-center gap-1 py-6">
          <input
            type="number"
            min={0}
            max={100}
            step="1"
            value={pctInput}
            onFocus={() => {
              if (pctInput === '0') setPctInput('');
            }}
            onBlur={() => {
              if (pctInput === '') {
                setPctInput('0');
                preview(0);
              }
            }}
            onChange={(e) => {
              let v = e.target.value.replace(/[^\d]/g, '');
              v = v.replace(/^0+(?=\d)/, '');

              if (pctInput === '99' && v.length > 2) {
                return;
              }

              if (v === '100') {
                setPctInput('100');
                preview(100);
                return;
              }

              if (v !== '' && Number(v) > 100) {
                return;
              }

              const clampedStr = v === '' ? '' : String(Math.min(100, Math.max(0, Number(v))));
              setPctInput(clampedStr);
              preview(clampedStr === '' ? 0 : Number(clampedStr));
            }}
            className={`appearance-none bg-transparent p-0 text-center text-6xl leading-none font-semibold tracking-tight tabular-nums outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${Number(pctInput || '0') > 0 ? 'text-white' : 'text-zinc-500'}`}
            style={{ width: `${Math.max(1, (pctInput || '0').length)}ch` }}
            inputMode="numeric"
          />
          <span
            className={`text-6xl leading-none font-semibold ${
              Number(pctInput || '0') > 0 ? 'text-white' : 'text-zinc-500'
            }`}>
            %
          </span>
        </div>

        <div className="flex items-center justify-center gap-3">
          {[20, 30, 40, 50, 100].map((p) => (
            <button
              key={p}
              onClick={() => {
                setPctInput(String(p));
                preview(p);
              }}
              className="main-bg rounded-full border border-white/10 px-3 py-1 text-xs text-white hover:bg-white/10">
              {p}%
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-4 text-sm">
        <div className="text-muted px-0.5 text-xs font-medium tracking-wide uppercase">Current Position</div>
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <TokenIcon
              src={null}
              symbol={token0Symbol}
              size={6}
            />
            <span className="font-medium text-white">{fmtSmall(Number(cur0))}</span>
          </div>
          <div className="text-muted font-medium">{token0Symbol}</div>
        </div>
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <TokenIcon
              src={null}
              symbol={token1Symbol}
              size={6}
            />
            <span className="font-medium text-white">{fmtSmall(Number(cur1))}</span>
          </div>
          <div className="text-muted font-medium">{token1Symbol}</div>
        </div>
      </div>

      <AnimatePresence
        initial={false}
        mode="wait">
        {pct > 0 && (
          <motion.div
            key="receive-est"
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="mt-6 space-y-3 overflow-hidden text-sm">
            <div className="text-muted px-0.5 text-xs font-medium tracking-wide uppercase">You’ll receive (est.)</div>
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <TokenIcon
                  src={null}
                  symbol={token0Symbol}
                  size={6}
                />
                <span className="font-medium text-white">{Number(est0) > 0 ? est0 : '0'}</span>
              </div>
              <div className="text-muted font-medium">{token0Symbol}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <TokenIcon
                  src={null}
                  symbol={token1Symbol}
                  size={6}
                />
                <span className="font-medium text-white">{Number(est1) > 0 ? est1 : '0'}</span>
              </div>
              <div className="text-muted font-medium">{token1Symbol}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6">
        <button
          onClick={onRemove}
          disabled={loading || !liquidity || pct <= 0}
          className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? (phase === 'collecting' ? 'Collecting…' : 'Removing…') : 'Remove'}
        </button>
      </div>
    </Modal>
  );
}

// --- Simple WHYPE/HYPE modal (no framer) ---
const SourceAssetModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onPick: (choice: 'WHYPE' | 'HYPE') => void;
  whypeSymbol?: string | null;
  whypeBalance?: string;
  hypeBalance?: string;
}> = ({ isOpen, onClose, onPick, whypeSymbol = 'WHYPE', whypeBalance, hypeBalance }) => {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}>
      <div className="border-default w-[28rem] max-w-[92vw] overflow-hidden rounded-md border bg-[#0D0D0F]">
        <div className="border-default border-b px-6 py-3">
          <h2 className="text-sm font-bold text-white uppercase">Select source</h2>
        </div>
        <div className="space-y-2 px-6 py-4">
          <button
            onClick={() => {
              onPick('WHYPE');
              onClose();
            }}
            className="flex w-full items-center justify-between rounded-md bg-[#1B1B1B] px-3 py-2 transition-colors hover:bg-[#2B2B2B]">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full">
                <TokenIcon
                  src={null}
                  symbol={whypeSymbol ?? 'WHYPE'}
                />
              </div>
              <p className="text-sm font-semibold text-white">{whypeSymbol ?? 'WHYPE'}</p>
            </div>
            <span className="text-xs text-white/70">{whypeBalance ?? '-'}</span>
          </button>

          <button
            onClick={() => {
              onPick('HYPE');
              onClose();
            }}
            className="flex w-full items-center justify-between rounded-md bg-[#1B1B1B] px-3 py-2 transition-colors hover:bg-[#2B2B2B]">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full">
                <TokenIcon
                  src={null}
                  symbol="HYPE"
                />
              </div>
              <p className="text-sm font-semibold text-white">HYPE</p>
            </div>
            <span className="text-xs text-white/70">{hypeBalance ?? '-'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

function AddLiquidity({
  onClose,
  onSuccess,
  positionId,
  positionManager,
  token0Symbol,
  token1Symbol,
  token0Addr,
  token1Addr,
  feeBips,
  tickLower,
  tickUpper,
  dec0,
  dec1,
  poolPrice,
  getProvider,
  authenticated,
  login,
}: {
  onClose: () => void;
  onSuccess?: () => Promise<void> | void;
  positionId: bigint;
  positionManager: `0x${string}`;
  token0Symbol: string;
  token1Symbol: string;
  token0Addr: string;
  token1Addr: string;
  feeBips: number;
  tickLower: number;
  tickUpper: number;
  dec0: number;
  dec1: number;
  poolPrice: number;
  getProvider: () => Promise<ethers.BrowserProvider>;
  authenticated: boolean;
  login: () => any;
}) {
  const [amt0, setAmt0] = useState<string>('');
  const [amt1, setAmt1] = useState<string>('');
  const [lastEdited, setLastEdited] = useState<'0' | '1' | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Wrapper ABI (same contract at the WHYPE token address)
  const WNATIVE_ABI = ['function deposit() payable', 'function withdraw(uint256)'] as const;

  // -------- Balances / state (A & B) --------
  const [bal0, setBal0] = useState<{ raw: bigint; dec: number } | null>(null);
  const [bal1, setBal1] = useState<{ raw: bigint; dec: number } | null>(null);
  const [balLoading0, setBalLoading0] = useState(false);
  const [balLoading1, setBalLoading1] = useState(false);

  const [estUse0, setEstUse0] = useState<string>('0');
  const [estUse1, setEstUse1] = useState<string>('0');
  const [estLiq, setEstLiq] = useState<string>('0');

  // Detect WHYPE by symbol or by pool token address name (your pool feeds correct WHYPE addresses)
  const isToken0Whype = (token0Symbol || '').toUpperCase() === 'WHYPE';
  const isToken1Whype = (token1Symbol || '').toUpperCase() === 'WHYPE';

  // Source selectors & balances for modals
  const [useNativeFor0, setUseNativeFor0] = useState(false);
  const [useNativeFor1, setUseNativeFor1] = useState(false);
  const [sourceModalOpen0, setSourceModalOpen0] = useState(false);
  const [sourceModalOpen1, setSourceModalOpen1] = useState(false);
  const [modalWhype0, setModalWhype0] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalHype0, setModalHype0] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalWhype1, setModalWhype1] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalHype1, setModalHype1] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [wrapping, setWrapping] = useState(false);

  const fmtBal = (b: { raw: bigint; dec: number } | null) => {
    if (!b) return '…';
    const v = Number(ethers.formatUnits(b.raw, b.dec));
    if (!isFinite(v)) return '…';
    if (v === 0) return '0';
    if (v < 0.0001) return '<0.0001';
    return v.toLocaleString(undefined, { maximumFractionDigits: 6 });
  };

  // Replace the balance loading effect inside AddLiquidity
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const provider = await getProvider();
        const signer = await provider.getSigner();
        const user = await signer.getAddress();

        // IMPORTANT: Clean the addresses for ethers
        const cAddr0 = cleanAddress(token0Addr);
        const cAddr1 = cleanAddress(token1Addr);

        // token0 side
        setBalLoading0(true);
        try {
          if (isToken0Whype && useNativeFor0) {
            const nativeRaw = await provider.getBalance(user);
            if (!cancelled) setBal0({ raw: BigInt(nativeRaw), dec: 18 });
          } else {
            const t0 = new ethers.Contract(cAddr0, ERC20_ABI, provider);
            const [raw0, d0] = await Promise.all([t0.balanceOf(user), t0.decimals()]);
            if (!cancelled) setBal0({ raw: BigInt(raw0), dec: Number(d0) });
          }
        } finally {
          if (!cancelled) setBalLoading0(false);
        }

        // token1 side
        setBalLoading1(true);
        try {
          if (isToken1Whype && useNativeFor1) {
            const nativeRaw = await provider.getBalance(user);
            if (!cancelled) setBal1({ raw: BigInt(nativeRaw), dec: 18 });
          } else {
            const t1 = new ethers.Contract(cAddr1, ERC20_ABI, provider);
            const [raw1, d1] = await Promise.all([t1.balanceOf(user), t1.decimals()]);
            if (!cancelled) setBal1({ raw: BigInt(raw1), dec: Number(d1) });
          }
        } finally {
          if (!cancelled) setBalLoading1(false);
        }
      } catch (e) {
        console.error('Balance fetch error:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token0Addr, token1Addr, getProvider, isToken0Whype, isToken1Whype, useNativeFor0, useNativeFor1]);

  // -------- Balances for the Token 0 selector (modal) --------
  React.useEffect(() => {
    (async () => {
      try {
        if (!isToken0Whype) {
          setModalWhype0(null);
          setModalHype0(null);
        } else {
          const provider = await getProvider();
          const signer = await provider.getSigner();
          const user = await signer.getAddress();

          // Load Native HYPE balance
          const nativeRaw = await provider.getBalance(user);
          setModalHype0({ raw: BigInt(nativeRaw), dec: 18 });

          // FIX: Clean the address for the WHYPE ERC20 contract
          const cleanedAddr0 = cleanAddress(token0Addr);
          const erc = new ethers.Contract(cleanedAddr0, ERC20_ABI, provider);

          const [raw, decRead] = await Promise.all([
            erc.balanceOf(user) as Promise<bigint>,
            (async () => {
              try {
                const d: number = await erc.decimals();
                return Number(d) || 18;
              } catch {
                return 18;
              }
            })(),
          ]);
          setModalWhype0({ raw: BigInt(raw), dec: decRead });
        }
      } catch (e) {
        console.error('Modal 0 balance load failed:', e);
        setModalWhype0(null);
        setModalHype0(null);
      }
    })();
  }, [getProvider, isToken0Whype, token0Addr]);

  // -------- Balances for the Token 1 selector (modal) --------
  React.useEffect(() => {
    (async () => {
      try {
        if (!isToken1Whype) {
          setModalWhype1(null);
          setModalHype1(null);
        } else {
          const provider = await getProvider();
          const signer = await provider.getSigner();
          const user = await signer.getAddress();

          // Load Native HYPE balance
          const nativeRaw = await provider.getBalance(user);
          setModalHype1({ raw: BigInt(nativeRaw), dec: 18 });

          // FIX: Clean the address for the WHYPE ERC20 contract
          const cleanedAddr1 = cleanAddress(token1Addr);
          const erc = new ethers.Contract(cleanedAddr1, ERC20_ABI, provider);

          const [raw, decRead] = await Promise.all([
            erc.balanceOf(user) as Promise<bigint>,
            (async () => {
              try {
                const d: number = await erc.decimals();
                return Number(d) || 18;
              } catch {
                return 18;
              }
            })(),
          ]);
          setModalWhype1({ raw: BigInt(raw), dec: decRead });
        }
      } catch (e) {
        console.error('Modal 1 balance load failed:', e);
        setModalWhype1(null);
        setModalHype1(null);
      }
    })();
  }, [getProvider, isToken1Whype, token1Addr]);

  // -------- Input helpers --------
  const normalizeAmount = (input: string, decimals: number): string => {
    if (!input) return '';
    const ints = Math.max(0, Math.floor(decimals));
    let s = String(input).trim().replace(/,/g, '');
    if (!s) return '';
    if (/e/i.test(s)) {
      const num = Number(s);
      if (!Number.isFinite(num) || num <= 0) return '';
      const fixed = num.toFixed(ints);
      const [i2, f2 = ''] = fixed.split('.');
      const f2trim = f2.replace(/0+$/, '');
      return f2trim ? `${i2}.${f2trim.slice(0, ints)}` : i2;
    }
    const [i, f = ''] = s.split('.');
    if (!f) return i || '0';
    const frac = f.slice(0, ints);
    return `${i || '0'}${frac ? `.${frac}` : ''}`;
  };

  // Keep token ratio suggestion in sync both ways
  React.useEffect(() => {
    if (!poolPrice || !isFinite(poolPrice) || poolPrice <= 0) return;
    if (lastEdited === '0') {
      if (!amt0) {
        setAmt1('');
        return;
      }
      const a = Number(amt0);
      if (!Number.isFinite(a) || a <= 0) return;
      const suggested = a * poolPrice;
      setAmt1(normalizeAmount(String(suggested), isToken1Whype && useNativeFor1 ? 18 : dec1));
    } else if (lastEdited === '1') {
      if (!amt1) {
        setAmt0('');
        return;
      }
      const b = Number(amt1);
      if (!Number.isFinite(b) || b <= 0) return;
      const suggested = poolPrice ? b / poolPrice : 0;
      setAmt0(normalizeAmount(String(suggested), isToken0Whype && useNativeFor0 ? 18 : dec0));
    }
  }, [amt0, amt1, lastEdited, poolPrice, dec0, dec1, isToken0Whype, isToken1Whype, useNativeFor0, useNativeFor1]);

  const exceeds0 = React.useMemo(() => {
    if (!bal0) return false;
    const n = normalizeAmount(amt0, bal0.dec);
    if (!n) return false;
    try {
      return ethers.parseUnits(n, bal0.dec) > bal0.raw;
    } catch {
      return true;
    }
  }, [amt0, bal0]);

  const exceeds1 = React.useMemo(() => {
    if (!bal1) return false;
    const n = normalizeAmount(amt1, bal1.dec);
    if (!n) return false;
    try {
      return ethers.parseUnits(n, bal1.dec) > bal1.raw;
    } catch {
      return true;
    }
  }, [amt1, bal1]);

  // Live preview using staticCall
  React.useEffect(() => {
    const has0 = Number(amt0) > 0;
    const has1 = Number(amt1) > 0;
    if (!has0 || !has1) {
      setEstUse0('0');
      setEstUse1('0');
      setEstLiq('0');
      return;
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setErr(null);
        const provider = await getProvider();
        const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, provider);
        const d0 = ethers.parseUnits(amt0 || '0', isToken0Whype && useNativeFor0 ? 18 : dec0);
        const d1 = ethers.parseUnits(amt1 || '0', isToken1Whype && useNativeFor1 ? 18 : dec1);
        const params = {
          tokenId: positionId,
          amount0Desired: d0,
          amount1Desired: d1,
          amount0Min: BigInt(0),
          amount1Min: BigInt(0),
          deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
        };
        const [liqAdded, used0, used1] = await pm.increaseLiquidity.staticCall(params);
        if (!cancelled) {
          setEstUse0(ethers.formatUnits(used0, isToken0Whype && useNativeFor0 ? 18 : dec0));
          setEstUse1(ethers.formatUnits(used1, isToken1Whype && useNativeFor1 ? 18 : dec1));
          setEstLiq(ethers.formatUnits(liqAdded, 0));
        }
      } catch (e: any) {
        if (!cancelled) {
          setErr(e?.shortMessage || e?.message || 'Preview failed');
          setEstUse0('0');
          setEstUse1('0');
          setEstLiq('0');
        }
      }
    }, 250);
    return () => {
      clearTimeout(t);
      cancelled = true;
    };
  }, [amt0, amt1, dec0, dec1, positionId, getProvider, isToken0Whype, isToken1Whype, useNativeFor0, useNativeFor1]);

  async function ensureApprovals(signer: ethers.Signer, owner: string, spender: string, need0: bigint, need1: bigint) {
    // FIX: Clean the addresses here
    const erc0 = new ethers.Contract(cleanAddress(token0Addr), ERC20_ABI, signer);
    const erc1 = new ethers.Contract(cleanAddress(token1Addr), ERC20_ABI, signer);

    if (need0 > BigInt(0)) {
      const cur0: bigint = await erc0.allowance(owner, spender);
      if (cur0 < need0) {
        const tx0 = await erc0.approve(spender, MAX_UINT);
        await tx0.wait();
      }
    }
    if (need1 > BigInt(0)) {
      const cur1: bigint = await erc1.allowance(owner, spender);
      if (cur1 < need1) {
        const tx1 = await erc1.approve(spender, MAX_UINT);
        await tx1.wait();
      }
    }
  }

  async function onAdd() {
    try {
      setErr(null);
      if (!authenticated) {
        await login();
        return;
      }

      const d0 = ethers.parseUnits(amt0 || '0', isToken0Whype && useNativeFor0 ? 18 : dec0);
      const d1 = ethers.parseUnits(amt1 || '0', isToken1Whype && useNativeFor1 ? 18 : dec1);

      if (d0 <= BigInt(0) && d1 <= BigInt(0)) {
        setErr('Enter an amount.');
        return;
      }
      if (exceeds0 || exceeds1) return;

      setLoading(true);
      const provider = await getProvider();
      const signer = await provider.getSigner();
      const me = await signer.getAddress();

      // FIX: Clean address for wrapping contracts
      if (isToken0Whype && useNativeFor0 && d0 > BigInt(0)) {
        setWrapping(true);
        const w0 = new ethers.Contract(cleanAddress(token0Addr), WNATIVE_ABI, signer);
        const txWrap0 = await w0.deposit({ value: d0 });
        toast.message('Wrapping HYPE → WHYPE', { description: txWrap0.hash });
        await txWrap0.wait();
        toast.success('Wrapped to WHYPE');
        setWrapping(false);
      }
      if (isToken1Whype && useNativeFor1 && d1 > BigInt(0)) {
        setWrapping(true);
        const w1 = new ethers.Contract(cleanAddress(token1Addr), WNATIVE_ABI, signer);
        const txWrap1 = await w1.deposit({ value: d1 });
        toast.message('Wrapping HYPE → WHYPE', { description: txWrap1.hash });
        await txWrap1.wait();
        toast.success('Wrapped to WHYPE');
        setWrapping(false);
      }

      await ensureApprovals(signer, me, positionManager, d0, d1);

      const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, signer);
      const params = {
        tokenId: positionId,
        amount0Desired: d0,
        amount1Desired: d1,
        amount0Min: BigInt(0),
        amount1Min: BigInt(0),
        deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
      };

      const tx = await pm.increaseLiquidity(params);
      await tx.wait();
      await onSuccess?.();
      toast.success('Liquidity added!');
      onClose();
    } catch (e: any) {
      console.error('Add Liquidity Error:', e);
      const msg = e?.shortMessage || e?.reason || e?.message || 'Add failed';
      setErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setWrapping(false);
    }
  }

  const fillMax0 = () => {
    if (!bal0) return;
    setAmt0(ethers.formatUnits(bal0.raw, bal0.dec));
    setLastEdited('0');
  };
  const fillMax1 = () => {
    if (!bal1) return;
    setAmt1(ethers.formatUnits(bal1.raw, bal1.dec));
    setLastEdited('1');
  };

  const insufficientLabel = exceeds0
    ? `Insufficient ${useNativeFor0 && isToken0Whype ? 'HYPE' : token0Symbol} balance`
    : exceeds1
      ? `Insufficient ${useNativeFor1 && isToken1Whype ? 'HYPE' : token1Symbol} balance`
      : null;

  const buttonText = loading ? (wrapping ? 'Wrapping…' : 'Adding…') : (insufficientLabel ?? 'Add Liquidity');

  // Selector modal display strings
  const whypeBalanceDisplay0 = modalWhype0
    ? `${fmtBal(modalWhype0)} ${token0Symbol ?? 'WHYPE'}`
    : `0 ${token0Symbol ?? 'WHYPE'}`;
  const hypeBalanceDisplay0 = modalHype0 ? `${fmtBal(modalHype0)} HYPE` : '0 HYPE';
  const whypeBalanceDisplay1 = modalWhype1
    ? `${fmtBal(modalWhype1)} ${token1Symbol ?? 'WHYPE'}`
    : `0 ${token1Symbol ?? 'WHYPE'}`;
  const hypeBalanceDisplay1 = modalHype1 ? `${fmtBal(modalHype1)} HYPE` : '0 HYPE';

  return (
    <Modal onClose={onClose}>
      <div
        onClick={onClose}
        className="mb-6 flex w-full items-center justify-between">
        <ChevronLeft size={18} />
        <h2 className="text-lg font-semibold tracking-tight">ADD LIQUIDITY</h2>
        <div />
      </div>

      <div className="mb-4 flex items-center gap-4 px-2">
        <div className="flex -space-x-2">
          <TokenIcon
            src={null}
            symbol={token0Symbol}
            size={10}
          />
          <TokenIcon
            src={null}
            symbol={token1Symbol}
            size={10}
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="text-lg font-semibold tracking-tight">
              {token0Symbol}/{token1Symbol}
            </div>
          </div>
        </div>
      </div>

      {/* Token 0 row (with HYPE/WHYPE selector) */}
      <div className="border-default rounded-lg border px-4 py-2">
        <div className="flex items-end gap-3">
          <div
            onClick={() => {
              isToken0Whype ? setSourceModalOpen0(true) : null;
            }}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#2B2B2B] p-1">
            <div className="h-9 w-9 overflow-hidden rounded-full">
              <TokenIcon
                src={null}
                symbol={useNativeFor0 && isToken0Whype ? 'HYPE' : token0Symbol}
              />
            </div>
            <span className="pr-1.5 font-semibold text-white">
              {useNativeFor0 && isToken0Whype ? 'HYPE' : (token0Symbol ?? '-')}
            </span>
            {isToken0Whype && (
              <ChevronDown
                size={14}
                className="text-white/70"
              />
            )}
          </div>

          <input
            type="number"
            placeholder="0.0"
            className={`min-w-0 flex-1 border-none bg-transparent text-right text-4xl font-medium outline-none ${
              exceeds0 && amt0 ? 'text-red-500' : ''
            }`}
            value={amt0}
            onChange={(e) => {
              setLastEdited('0');
              setAmt0(e.target.value);
            }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between pl-2">
          <button
            type="button"
            disabled={balLoading0}
            onClick={fillMax0}
            className="text-muted text-sm font-medium disabled:opacity-50"
            title="Click to use max">
            {balLoading0 ? '…' : `Balance: ${fmtBal(bal0)}`}
          </button>
          <div className="mt-2 flex items-center justify-end gap-2">
            {[20, 30, 40, 50].map((p) => (
              <button
                key={p}
                className="border-default rounded-default card-bg border px-2 py-1 text-[10px]"
                onClick={() => {
                  if (!bal0) return;
                  const portion = (bal0.raw * BigInt(p)) / BigInt(100);
                  setLastEdited('0');
                  setAmt0(ethers.formatUnits(portion, bal0.dec));
                }}>
                {p}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Token 1 row (now with HYPE/WHYPE selector too) */}
      <div className="border-default mt-3 rounded-lg border px-4 py-2">
        <div className="flex items-end gap-3">
          <div
            onClick={() => {
              isToken1Whype ? setSourceModalOpen1(true) : null;
            }}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#2B2B2B] p-1">
            <div className="h-9 w-9 overflow-hidden rounded-full">
              <TokenIcon
                src={null}
                symbol={useNativeFor1 && isToken1Whype ? 'HYPE' : token1Symbol}
              />
            </div>
            <span className="pr-2 font-semibold text-white">
              {useNativeFor1 && isToken1Whype ? 'HYPE' : (token1Symbol ?? '-')}
            </span>
            {isToken1Whype && (
              <ChevronDown
                size={14}
                className="text-white/70"
              />
            )}
          </div>

          <input
            type="number"
            placeholder="0.0"
            className={`min-w-0 flex-1 border-none bg-transparent text-right text-4xl font-medium outline-none ${
              exceeds1 && amt1 ? 'text-red-500' : ''
            }`}
            value={amt1}
            onChange={(e) => {
              setLastEdited('1');
              setAmt1(e.target.value);
            }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between pl-2">
          <button
            type="button"
            disabled={balLoading1}
            onClick={fillMax1}
            className="text-muted text-sm font-medium disabled:opacity-50"
            title="Click to use max">
            {balLoading1 ? '…' : `Balance: ${fmtBal(bal1)}`}
          </button>
          <div className="mt-2 flex items-center justify-end gap-2">
            {[20, 30, 40, 50].map((p) => (
              <button
                key={p}
                className="border-default rounded-default card-bg border px-2 py-1 text-[10px]"
                onClick={() => {
                  if (!bal1) return;
                  const portion = (bal1.raw * BigInt(p)) / BigInt(100);
                  setLastEdited('1');
                  setAmt1(ethers.formatUnits(portion, bal1.dec));
                }}>
                {p}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="mt-6">
        <button
          onClick={onAdd}
          disabled={loading || !(amt0 || amt1) || !!(exceeds0 || exceeds1)}
          className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
          {buttonText}
        </button>
      </div>

      {/* Source selectors */}
      {isToken0Whype && (
        <SourceAssetModal
          isOpen={sourceModalOpen0}
          onClose={() => setSourceModalOpen0(false)}
          onPick={(choice) => setUseNativeFor0(choice === 'HYPE')}
          whypeSymbol={token0Symbol ?? 'WHYPE'}
          whypeBalance={whypeBalanceDisplay0}
          hypeBalance={hypeBalanceDisplay0}
        />
      )}
      {isToken1Whype && (
        <SourceAssetModal
          isOpen={sourceModalOpen1}
          onClose={() => setSourceModalOpen1(false)}
          onPick={(choice) => setUseNativeFor1(choice === 'HYPE')}
          whypeSymbol={token1Symbol ?? 'WHYPE'}
          whypeBalance={whypeBalanceDisplay1}
          hypeBalance={hypeBalanceDisplay1}
        />
      )}
    </Modal>
  );
}

function CollectFees({
  onClose,
  onSuccess,
  positionId,
  positionManager,
  position,
  ethUsd,
  getProvider,
  activeAddress,
}: {
  onClose: () => void;
  onSuccess?: () => Promise<void> | void;
  positionId: bigint;
  positionManager: string;
  position: any;
  ethUsd: number;
  getProvider: () => Promise<ethers.BrowserProvider>;
  activeAddress?: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [est, setEst] = useState<{
    a0: number;
    a1: number;
    usd0: number;
    usd1: number;
  }>({
    a0: 0,
    a1: 0,
    usd0: 0,
    usd1: 0,
  });

  const sym0 = position?.pool?.token0?.symbol ?? '—';
  const sym1 = position?.pool?.token1?.symbol ?? '—';
  const dec0 = Number(position?.pool?.token0?.decimals ?? 18);
  const dec1 = Number(position?.pool?.token1?.decimals ?? 18);

  const fmtTokTight = (n: number) =>
    n === 0 ? '0' : n < 1e-6 ? '<0.000001' : n.toLocaleString(undefined, { maximumFractionDigits: 6 });
  const fmtUsdTight = (n: number) => (n > 0 && n < 0.01 ? '<$0.01' : fmtUSD(n));

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!position?.pool) return;
        const provider = await getProvider();
        const pm = new ethers.Contract(cleanAddress(positionManager), POSITION_MANAGER_ABI, provider);
        const recipient = (activeAddress as `0x${string}`) ?? ethers.ZeroAddress;

        const [o0, o1]: [bigint, bigint] = await pm.collect.staticCall({
          tokenId: positionId,
          recipient,
          amount0Max: MAX_UINT128,
          amount1Max: MAX_UINT128,
        });

        const a0 = Number(ethers.formatUnits(o0, dec0));
        const a1 = Number(ethers.formatUnits(o1, dec1));

        // USD conversion (same logic as fees card)
        let usd0 = Number(position.pool.token0.derivedETH ?? 0) * ethUsd;
        let usd1 = Number(position.pool.token1.derivedETH ?? 0) * ethUsd;

        const tick = Number(position.pool.tick ?? 0);
        const p = Math.pow(1.0001, tick) * Math.pow(10, dec0 - dec1); // token1 per token0
        if ((!usd0 || usd0 === 0) && usd1 && Number.isFinite(p)) usd0 = usd1 * p;
        if ((!usd1 || usd1 === 0) && usd0 && Number.isFinite(p) && p !== 0) usd1 = usd0 / p;

        if (!cancelled) setEst({ a0, a1, usd0: a0 * (usd0 || 0), usd1: a1 * (usd1 || 0) });
      } catch (e: any) {
        if (!cancelled) {
          setErr(e?.shortMessage || e?.message || 'Failed to load claimable');
          setEst({ a0: 0, a1: 0, usd0: 0, usd1: 0 });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [positionId, position?.pool, ethUsd, getProvider, activeAddress, dec0, dec1]);

  const totalUsd = est.usd0 + est.usd1;
  const disableCollect = loading || (est.a0 <= 0 && est.a1 <= 0);

  async function onCollect() {
    try {
      setErr(null);
      setLoading(true);
      const provider = await getProvider();
      const signer = await provider.getSigner();
      const me = (await signer.getAddress()) as `0x${string}`;
      const pm = new ethers.Contract(positionManager, POSITION_MANAGER_ABI, signer);

      const tx = await pm.collect({
        tokenId: positionId,
        recipient: me,
        amount0Max: MAX_UINT128,
        amount1Max: MAX_UINT128,
      });
      await tx.wait();

      toast.success('Fees collected');
      await onSuccess?.();
      onClose();
    } catch (e: any) {
      const msg = e?.shortMessage || e?.message || 'Collect failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal onClose={onClose}>
      <div
        onClick={onClose}
        className="mb-6 flex items-center justify-between">
        <ChevronLeft size={18} />
        <h2 className="text-lg font-semibold">Collect Fees</h2>
        <div />
      </div>

      <div className="border-default overflow-hidden rounded-xl border">
        <div className="grid grid-cols-[1fr_auto] bg-[#2B2B2B] p-4">
          <div className="flex items-center gap-3">
            <TokenIcon
              src={null}
              symbol={sym0}
              size={8}
            />
            <div className="font-semibold text-white">{sym0}</div>
          </div>
          <div className="text-right font-medium text-white">
            {fmtTokTight(est.a0)} <span className="text-muted text-sm font-semibold">({fmtUsdTight(est.usd0)})</span>
          </div>
        </div>
        <div className="border-default grid grid-cols-[1fr_auto] border-t bg-[#2B2B2B] p-4">
          <div className="flex items-center gap-3">
            <TokenIcon
              src={null}
              symbol={sym1}
              size={8}
            />
            <div className="font-semibold text-white">{sym1}</div>
          </div>
          <div className="text-right font-medium text-white">
            {fmtTokTight(est.a1)} <span className="text-muted text-sm font-semibold">({fmtUsdTight(est.usd1)})</span>
          </div>
        </div>
      </div>

      <div className="mt-3 text-right text-sm text-white/70">
        Total ≈ <span className="font-semibold text-white">{fmtUsdTight(totalUsd)}</span>
      </div>

      <div className="mt-6">
        <button
          onClick={onCollect}
          disabled={disableCollect}
          className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? 'Collecting…' : est.a0 > 0 || est.a1 > 0 ? 'Collect' : 'Nothing to collect'}
        </button>
      </div>
    </Modal>
  );
}
