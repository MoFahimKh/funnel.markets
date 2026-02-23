'use client';

import { ArrowDown, ChevronDown, Minus, Plus, ZoomIn, ZoomOut } from 'lucide-react';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

import { useWhatsHappeningStore } from '@/app/stores/whatsHappeningStore';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import {
  ERC20_ABI,
  MAX_TICK,
  MIN_TICK,
  NPM_ABI,
  POOL_ABI,
  POSITION_MANAGER as positionManager,
  POSITION_MANAGER_NEW as positionManagerNew,
  prettyUnits,
} from '@/constants/addLp';
import { funnelClient } from '@/lib/apolloClient';
import { getBadgesForPool } from '@/utils/betBadges';
import { formatPriceWithSubscript, formatPriceWithSubscriptBridge } from '@/utils/formatNumbers';
import { resolveVerticalTooltipPlacement } from '@/utils/tooltipPlacement';
import { gql, useQuery } from '@apollo/client';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { FeeTier } from '../common/feeTier.component';
import SliderOptionSelector from '../common/slider.component';
import { TagsComponent } from '../common/tags.component';
import PriceRangeChart from './customRangeSelector.component';
import LiquidityRailTooltip, { LiquidityTooltipRow } from './liquidityRailTooltip.component';

type Props = {
  tokenA: {
    id?: string;
    symbol?: string;
    image?: string | null;
    decimals?: number;
  };
  tokenB: {
    id?: string;
    symbol?: string;
    image?: string | null;
    decimals?: number;
  };
  feeTier: { fee: number };
  onBack?: () => void;
  onRangeWarningChange?: (v: boolean) => void;
};

type TF = '1D' | '1W' | '1M' | '1Y';

const GET_POOL_SERIES = gql`
  query PoolSeries($poolId: String!, $limit: Int! = 400) {
    Pool_by_pk(id: $poolId) {
      id
      sqrtPrice
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      # Note: Envio relationships usually match the table name (PoolDayData)
      poolDayData(limit: $limit, order_by: { date: asc }) {
        date
        token0Price
        token1Price
        liquidity
        tvlUSD
      }
    }
  }
`;

const cleanAddress = (addr: string) => (addr.includes('-') ? addr.split('-')[1] : addr);

const WHYPE_ADDRESS = '0x5555555555555555555555555555555555555555';
const WNATIVE_ABI = ['function deposit() payable', 'function withdraw(uint256)'] as const;

function normalizeAmount(input: string, decimals: number): string {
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
}
function safeParseUnitsLabeled(label: string, input: string, decimals: number): bigint {
  const n = normalizeAmount(input, decimals);
  if (!n || Number(n) <= 0) return BigInt(0);
  return ethers.parseUnits(n, decimals);
}

function price01ToTick(p01Human: number, dec0: number, dec1: number) {
  // p01Human = token1 per 1 token0 (human units)
  // raw price = p01Human * 10^(dec1 - dec0) = 1.0001^tick
  const pRaw = p01Human * Math.pow(10, dec1 - dec0);
  return Math.log(pRaw) / Math.log(1.0001);
}
function tickToPrice01(tick: number, dec0: number, dec1: number) {
  // human price = (1.0001^tick) * 10^(dec0 - dec1)
  const pRaw = Math.pow(1.0001, tick);
  return pRaw * Math.pow(10, dec0 - dec1);
}
function alignTick(t: number, spacing: number, mode: 'floor' | 'ceil') {
  const s = spacing || 1;
  const r = t / s;
  return (mode === 'floor' ? Math.floor(r) : Math.ceil(r)) * s;
}

const FULL_CHART_MARGIN = { top: 18, right: 40, bottom: 8, left: 18 };

type TooltipTokenInfo = { symbol?: string; image?: string | null };
type ChartPriceHover = {
  xValue: number | string;
  yValue: number;
  plotX: number;
  plotY: number;
};
type LiquidityBar = { key: number; top: number; width: number; height: number };
type SeriesPoint = { t: number; y: number; l?: number; usd?: number };
type HoverChartState = {
  chartX?: number;
  chartY?: number;
  isTooltipActive?: boolean;
  activePayload?: Array<{ value?: unknown; payload?: unknown }>;
};

function formatTooltipNumber(value: number, unit?: string) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const frac = abs >= 1000 ? 2 : abs >= 100 ? 3 : abs >= 1 ? 4 : abs >= 0.01 ? 6 : 8;
  const base = value.toLocaleString('en-US', {
    maximumFractionDigits: frac,
    minimumFractionDigits: Math.min(2, frac),
  });
  return unit ? `${base} ${unit}` : base;
}

function formatTooltipCompact(value: number) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  if (abs < 1000) return formatTooltipNumber(value);
  const units = [
    { value: 1e12, symbol: 'T' },
    { value: 1e9, symbol: 'B' },
    { value: 1e6, symbol: 'M' },
    { value: 1e3, symbol: 'K' },
  ];
  for (const u of units) {
    if (abs >= u.value) {
      const converted = value / u.value;
      const digits = converted >= 100 ? 0 : converted >= 10 ? 0 : 2;
      return `${converted.toFixed(digits)}${u.symbol}`;
    }
  }
  return formatTooltipNumber(value);
}

function formatTooltipCurrency(value: number) {
  const formatted = formatTooltipCompact(value);
  if (formatted === '—') return formatted;
  return `${formatted}`;
}

function formatTooltipPercent(value: number) {
  if (!Number.isFinite(value)) return '—';
  const clamped = Math.max(0, Math.min(100, value));
  const digits = clamped >= 100 || clamped <= 0 ? 0 : clamped >= 10 ? 1 : 2;
  return `${clamped.toFixed(digits)}%`;
}

function formatLiquidityValue(value: number, preferUsd: boolean) {
  if (!Number.isFinite(value)) return '—';
  if (preferUsd) {
    const formatted = formatTooltipCompact(value);
    return formatted.replace(/^\$/, '');
  }
  return formatTooltipCompact(value);
}

function symbolsEqual(a?: string | null, b?: string | null) {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function buildLiquidityTooltipRows(
  liquidity: number,
  liquidityUsd: number | null | undefined,
  plotY: number,
  barHeight: number,
  fullPlotHeight: number,
  tokenA?: TooltipTokenInfo,
  tokenB?: TooltipTokenInfo,
): LiquidityTooltipRow[] | null {
  if (!Number.isFinite(liquidity) || liquidity <= 0) return null;
  if (!Number.isFinite(plotY) || fullPlotHeight <= 0) return null;

  const center = fullPlotHeight / 2;
  const tolerance = Math.max(6, barHeight * 1.5);

  let weightA = 0;
  let weightB = 0;

  if (Math.abs(plotY - center) <= tolerance) {
    weightA = 0.5;
    weightB = 0.5;
  } else if (plotY < center) {
    weightA = 1;
  } else {
    weightB = 1;
  }

  const rows: LiquidityTooltipRow[] = [];

  const clampWeight = (weight: number) => Math.max(0, Math.min(1, Number.isFinite(weight) ? weight : 0));
  const weightANorm = clampWeight(weightA);
  const weightBNorm = clampWeight(weightB);
  const preferUsd = liquidityUsd != null && Number.isFinite(liquidityUsd) && liquidityUsd > 0;
  const scalar = preferUsd ? Number(liquidityUsd) : liquidity;

  if (weightANorm > 0 && (tokenA?.symbol || tokenA?.image)) {
    rows.push({
      id: 'token-a',
      symbol: tokenA?.symbol ?? '',
      image: tokenA?.image ?? null,
      value: formatLiquidityValue(scalar * weightANorm, preferUsd),
      percent: formatTooltipPercent(weightANorm * 100),
    });
  }

  if (weightBNorm > 0 && (tokenB?.symbol || tokenB?.image)) {
    rows.push({
      id: 'token-b',
      symbol: tokenB?.symbol ?? '',
      image: tokenB?.image ?? null,
      value: formatLiquidityValue(scalar * weightBNorm, preferUsd),
      percent: formatTooltipPercent(weightBNorm * 100),
    });
  }

  return rows.length ? rows : null;
}

function viewRangeToP01(viewToken: 'T0' | 'T1', minView: number, maxView: number) {
  const p01L = viewToken === 'T0' ? minView : 1 / maxView;
  const p01U = viewToken === 'T0' ? maxView : 1 / minView;
  return { p01L, p01U };
}

function useOpenWhatsHappeningOnBadges(tokenASymbol?: string, tokenBSymbol?: string) {
  const openOnly = useWhatsHappeningStore((s) => s.openOnly);
  const norm = (s?: string | null) => (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const storeKey = `${norm(tokenASymbol)}/${norm(tokenBSymbol)}`;

  const search = useSearchParams();
  const src = (search?.get('src') ?? '').toLowerCase();

  const badgeSrc = useMemo(() => (src === 'funnel-hip' ? 'new' : 'main'), [src]);

  useEffect(() => {
    if (!tokenASymbol || !tokenBSymbol) return;
    const badges = getBadgesForPool(
      {
        token0Symbol: tokenASymbol,
        token1Symbol: tokenBSymbol,
      },
      badgeSrc,
    );

    if (badges.includes('LISTING')) {
      openOnly(storeKey, 'LISTING');
      return;
    }
    if (badges.includes('BURN')) {
      openOnly(storeKey, 'BURN-FLYWHEEL');
      return;
    }
    if (badges.includes('SUPPORT')) {
      openOnly(storeKey, 'SUPPORT-POOLS');
      return;
    }
    if (badges.includes('CREATOR')) {
      openOnly(storeKey, 'CREATOR-FLYWHEEL');
      return;
    }
  }, [tokenASymbol, tokenBSymbol, openOnly, storeKey]);
}

function startOfUtcDay(tsSec: number) {
  return Math.floor(tsSec / 86400) * 86400;
}
function daysBackStart(days: number) {
  const now = Math.floor(Date.now() / 1000);
  const today0 = startOfUtcDay(now);
  return today0 - (days - 1) * 86400;
}

function parsePositiveOrNull(s: string): number | null {
  if (!s || s.trim() === '') return null;
  if (s === '∞' || s.toLowerCase() === 'inf' || s.toLowerCase() === 'infinity') return Number.POSITIVE_INFINITY;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function to5(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return '—';
  if (Object.is(v, 0)) return '0';
  return Number(v).toFixed(5);
}

function fmt5OrEmpty(n: number | null) {
  return n == null ? '' : to5(n);
}

const TF_DAYS: Record<TF, number> = {
  '1D': 1,
  '1W': 7,
  '1M': 30,
  '1Y': 365,
};

const SetPriceRange: React.FC<Props> = ({ tokenA, tokenB, feeTier, onRangeWarningChange }) => {
  const search = useSearchParams();
  const poolAddress = (search?.get('poolId') ?? '').toLowerCase();
  const src = (search?.get('src') ?? '').toLowerCase();
  const router = useRouter();

  const [period, setPeriod] = useState<TF>('1W');
  const [viewToken, setViewToken] = useState<'T0' | 'T1'>('T0');
  const [zoomIdx, setZoomIdx] = useState(0);

  const [selectedRange, setSelectedRange] = useState<'full' | 'custom'>('full');

  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [lastEdited, setLastEdited] = useState<'A' | 'B' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [minInput, setMinInput] = useState('');
  const [maxInput, setMaxInput] = useState('');

  useOpenWhatsHappeningOnBadges(tokenA?.symbol, tokenB?.symbol);

  const [phase, setPhase] = useState<'idle' | 'approving' | 'minting' | 'wrapping'>('idle');

  const [minPrice, setMinPrice] = useState<number | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<'100' | '50' | '25' | '5' | '1' | null>(null);
  const [tickSpacing, setTickSpacing] = useState<number | null>(null);
  const [fullLiquidityTooltip, setFullLiquidityTooltip] = useState<{
    anchorY: number;
    rows: LiquidityTooltipRow[];
  } | null>(null);
  const [fullPriceHover, setFullPriceHover] = useState<ChartPriceHover | null>(null);
  const [fullCenterTooltip, setFullCenterTooltip] = useState<{
    x: number;
    y: number;
    top: LiquidityTooltipRow | null;
    bottom: LiquidityTooltipRow | null;
  } | null>(null);
  const fullChartContainerRef = useRef<HTMLDivElement | null>(null);
  const fullRailAreaRef = useRef<HTMLDivElement | null>(null);
  const [fullPlotHeight, setFullPlotHeight] = useState(0);
  const [fullChartWidth, setFullChartWidth] = useState(0);
  const [fullPlotWidth, setFullPlotWidth] = useState(0);
  const effectiveFullPlotWidth = useMemo(
    () => fullPlotWidth || Math.max(0, fullChartWidth - (FULL_CHART_MARGIN.left + FULL_CHART_MARGIN.right)),
    [fullPlotWidth, fullChartWidth],
  );

  useLayoutEffect(() => {
    const el = fullChartContainerRef.current;
    if (!el) return;
    const update = () => {
      const h = el.clientHeight - (FULL_CHART_MARGIN.top + FULL_CHART_MARGIN.bottom);
      const w = el.clientWidth;
      const innerW = w - (FULL_CHART_MARGIN.left + FULL_CHART_MARGIN.right);
      setFullPlotHeight(Math.max(0, h));
      setFullChartWidth(w);
      setFullPlotWidth(Math.max(0, innerW));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [selectedRange]);

  const isTokenAWhype =
    (tokenA?.symbol || '').toUpperCase() === 'WHYPE' ||
    (tokenA?.id || '').toLowerCase() === WHYPE_ADDRESS.toLowerCase();

  const isTokenBWhype =
    (tokenB?.symbol || '').toUpperCase() === 'WHYPE' ||
    (tokenB?.id || '').toLowerCase() === WHYPE_ADDRESS.toLowerCase();
  const [useNativeForA, setUseNativeForA] = useState(false);
  const [useNativeForB, setUseNativeForB] = useState(false);

  const [balA, setBalA] = useState<{ raw: bigint; dec: number } | null>(null);
  const [balB, setBalB] = useState<{ raw: bigint; dec: number } | null>(null);
  const [balLoadingA, setBalLoadingA] = useState(false);
  const [balLoadingB, setBalLoadingB] = useState(false);

  const [sourceModalOpenA, setSourceModalOpenA] = useState(false);
  const [sourceModalOpenB, setSourceModalOpenB] = useState(false);

  const setMaxRangeCustom = () => {
    setSelectedRange('custom');
    setSelectedPreset('100');
    setMinPrice(0);
    setMaxPrice(Number.POSITIVE_INFINITY);
  };

  const isFullLikeRange = useMemo(
    () =>
      selectedRange === 'full' ||
      (selectedRange === 'custom' && minPrice === 0 && (maxPrice == null || !Number.isFinite(maxPrice))),
    [selectedRange, minPrice, maxPrice],
  );

  useEffect(() => {
    if (selectedRange === 'full' || isFullLikeRange) {
      setMinInput('0');
      setMaxInput('∞');
      return;
    }

    const formattedMin = minPrice == null ? '' : Number.isFinite(minPrice) ? fmt5OrEmpty(minPrice) : '';

    const formattedMax =
      maxPrice == null
        ? ''
        : maxPrice === Number.POSITIVE_INFINITY
          ? '∞'
          : Number.isFinite(maxPrice)
            ? fmt5OrEmpty(maxPrice)
            : '';

    setMinInput(formattedMin);
    setMaxInput(formattedMax);
  }, [selectedRange, isFullLikeRange, minPrice, maxPrice]);

  const [modalWhypeA, setModalWhypeA] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalHypeA, setModalHypeA] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalWhypeB, setModalWhypeB] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);
  const [modalHypeB, setModalHypeB] = useState<{
    raw: bigint;
    dec: number;
  } | null>(null);

  const { wallets } = useWallets();
  const activeWallet = wallets[0];

  const { data: seriesData } = useQuery(GET_POOL_SERIES, {
    client: funnelClient,
    variables: {
      poolId: poolAddress?.toLowerCase(),
      limit: 400,
    },
    skip: !poolAddress,
    fetchPolicy: 'cache-first',
  });

  const POSITION_MANAGER = useMemo(() => {
    return src === 'funnel-hip' ? positionManagerNew : positionManager;
  }, [src]);

  async function logPoolTickInfo(poolAddr: string, provider: ethers.Provider) {
    try {
      const pool = new ethers.Contract(
        poolAddr,
        [
          'function tickSpacing() view returns (int24)',
          'function slot0() view returns (uint160 sqrtPriceX96,int24 tick,uint16,uint16,uint16,uint8,bool)',
        ],
        provider,
      );

      const [spacingRaw, slot0] = await Promise.all([pool.tickSpacing(), pool.slot0()]);

      const spacing = Number(spacingRaw);
      const tick = Number(slot0.tick);

      console.log(`[POOL ${poolAddr}] tickSpacing=${spacing}, currentTick=${tick}`);

      return { spacing, tick };
    } catch (e) {
      console.error('Failed to read tick info:', e);
      return null;
    }
  }

  function applyPreset(pct: number, key: '100' | '50' | '25' | '5' | '1') {
    setSelectedPreset(key);

    const base = viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0));
    if (!base || base <= 0) return;

    const minView = base / (1 + pct);
    const maxView = base * (1 + pct);
    setMinPrice(minView);
    setMaxPrice(maxView);

    if (tickSpacing) setRangeAround(base, pct);
  }

  const token0IsA = (tokenA?.id ?? '').toLowerCase() < (tokenB?.id ?? '').toLowerCase();
  const t0Symbol = token0IsA ? tokenA?.symbol : tokenB?.symbol;
  const t1Symbol = token0IsA ? tokenB?.symbol : tokenA?.symbol;
  const t0Img = token0IsA ? (tokenA?.image ?? null) : (tokenB?.image ?? null);
  const t1Img = token0IsA ? (tokenB?.image ?? null) : (tokenA?.image ?? null);

  const baseTokenInfo = useMemo<TooltipTokenInfo>(
    () => ({
      symbol: viewToken === 'T0' ? t0Symbol : t1Symbol,
      image: (viewToken === 'T0' ? t0Img : t1Img) ?? null,
    }),
    [viewToken, t0Symbol, t1Symbol, t0Img, t1Img],
  );

  const quoteTokenInfo = useMemo<TooltipTokenInfo>(
    () => ({
      symbol: viewToken === 'T0' ? t1Symbol : t0Symbol,
      image: (viewToken === 'T0' ? t1Img : t0Img) ?? null,
    }),
    [viewToken, t0Symbol, t1Symbol, t0Img, t1Img],
  );

  const dec0 = useMemo(
    () => (token0IsA ? (tokenA?.decimals ?? 18) : (tokenB?.decimals ?? 18)),
    [token0IsA, tokenA?.decimals, tokenB?.decimals],
  );
  const dec1 = useMemo(
    () => (token0IsA ? (tokenB?.decimals ?? 18) : (tokenA?.decimals ?? 18)),
    [token0IsA, tokenA?.decimals, tokenB?.decimals],
  );

  const DEFAULT_CUSTOM_PCT = 0.5;

  function presetKeyForPct(pct: number): '100' | '50' | '25' | '5' | '1' {
    if (pct >= 1) return '100';
    if (pct >= 0.5) return '50';
    if (pct >= 0.25) return '25';
    if (pct >= 0.05) return '5';
    return '1';
  }

  function seedCustomRange(pct = DEFAULT_CUSTOM_PCT) {
    const base = viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0));

    if (!base || base <= 0) return;

    const minView = base / (1 + pct);
    const maxView = base * (1 + pct);
    setMinPrice(minView);
    setMaxPrice(maxView);
    setSelectedPreset(presetKeyForPct(pct));
  }

  const price0in1_fromSqrt = useMemo(() => {
    const sp = seriesData?.Pool_by_pk?.sqrtPrice;
    if (!sp) return null;
    try {
      const sqrtQ96 = BigInt(sp);
      const sqrt = Number(sqrtQ96) / 2 ** 96;
      const p = sqrt * sqrt * Math.pow(10, dec0 - dec1);
      return Number.isFinite(p) && p > 0 ? p : null;
    } catch {
      return null;
    }
  }, [seriesData?.Pool_by_pk?.sqrtPrice, dec0, dec1]);

  const seriesLatest = useMemo(() => {
    const p = seriesData?.Pool_by_pk;
    if (!p) return { t0in1: null as number | null, t1in0: null as number | null };
    if (p.sqrtPrice) {
      try {
        const sqrtQ96 = BigInt(p.sqrtPrice);
        const sqrt = Number(sqrtQ96) / 2 ** 96;
        const t0in1 = sqrt * sqrt * Math.pow(10, dec0 - dec1);
        const t1in0 = t0in1 > 0 ? 1 / t0in1 : null;
        return {
          t0in1: Number.isFinite(t0in1) && t0in1 > 0 ? t0in1 : null,
          t1in0: t1in0 && Number.isFinite(t1in0) ? t1in0 : null,
        };
      } catch {}
    }
    const dayData = p.poolDayData ?? [];
    const last = dayData[dayData.length - 1];
    const p0 = Number((last?.token0Price ?? 0) || 0);
    const p1 = Number((last?.token1Price ?? 0) || 0);
    return { t0in1: p0 > 0 ? p0 : null, t1in0: p1 > 0 ? p1 : null };
  }, [seriesData, dec0, dec1]);

  const dailySeries = useMemo<SeriesPoint[]>(() => {
    const p = seriesData?.Pool_by_pk;
    if (!p?.poolDayData?.length) return [];
    const keyY = viewToken === 'T0' ? 'token1Price' : 'token0Price';
    return (p.poolDayData as any[])
      .map((d: any, i: number) => {
        const t = Number(d?.date ?? i);
        const y = Number(d?.[keyY] ?? 0);
        if (!Number.isFinite(t) || !Number.isFinite(y) || y <= 0) return null;
        const l = Number(d?.liquidity ?? 0);
        const usd = Number(d?.tvlUSD ?? 0);
        return {
          t,
          y,
          l: Number.isFinite(l) && l > 0 ? l : undefined,
          usd: Number.isFinite(usd) && usd > 0 ? usd : undefined,
        };
      })
      .filter(Boolean) as SeriesPoint[];
  }, [seriesData, viewToken]);

  const chartSeries = useMemo<SeriesPoint[]>(() => {
    if (!dailySeries.length) return [];
    const days = TF_DAYS[period];
    const cutoff = daysBackStart(days);
    const firstIdx = Math.max(0, dailySeries.findIndex((pt) => pt.t >= cutoff) - 1);
    return dailySeries.slice(firstIdx >= 0 ? firstIdx : 0);
  }, [dailySeries, period]);

  const hasData = chartSeries.length >= 2;
  const lastY = hasData ? chartSeries[chartSeries.length - 1].y : undefined;
  const avg = hasData ? chartSeries.reduce((a, b) => a + b.y, 0) / chartSeries.length : undefined;

  const maxZoom = useMemo(() => {
    let z = 0;
    let len = Math.max(chartSeries.length, 10);
    while (len > 10) {
      len = Math.round(len / 1.5);
      z++;
    }
    return z;
  }, [chartSeries.length]);

  const windowLen = useMemo(() => {
    const baseLen = chartSeries.length || 10;
    return Math.max(10, Math.round(baseLen / Math.pow(1.5, zoomIdx)));
  }, [chartSeries.length, zoomIdx]);

  const visibleSeries = useMemo<SeriesPoint[]>(() => {
    if (!chartSeries.length) return [];
    return chartSeries.slice(-windowLen);
  }, [chartSeries, windowLen]);

  const fullPriceDomain = useMemo<[number, number]>(() => {
    if (!visibleSeries.length) return [0, 1];
    const ys = visibleSeries.map((pt) => Number(pt.y)).filter((v) => Number.isFinite(v));
    if (!ys.length) return [0, 1];
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
    const span = hi - lo;
    const pad = span > 0 ? span * 0.02 : Math.abs(hi || lo) * 0.01 || 0.01;
    return [lo - pad, hi + pad];
  }, [visibleSeries]);

  const fullValueToY = useCallback(
    (v: number) => {
      if (!fullPlotHeight) return 0;
      const [d0, d1] = fullPriceDomain;
      const span = d1 - d0;
      if (!Number.isFinite(span) || span === 0) return fullPlotHeight / 2;
      const pct = (v - d0) / span;
      const y = fullPlotHeight * (1 - pct);
      return Math.max(0, Math.min(fullPlotHeight, y));
    },
    [fullPlotHeight, fullPriceDomain],
  );

  const fullLiquidityBars = useMemo<LiquidityBar[]>(() => {
    if (!fullPlotHeight || !visibleSeries.length) return [];
    const liquidityValues = visibleSeries.map((pt) => Number(pt.l ?? 0)).filter((v) => Number.isFinite(v) && v > 0);
    if (!liquidityValues.length) return [];
    const maxLiquidity = Math.max(...liquidityValues);
    if (!Number.isFinite(maxLiquidity) || maxLiquidity <= 0) return [];
    const maxWidth = Math.max(8, FULL_CHART_MARGIN.right - 10);
    const minWidth = Math.min(6, maxWidth);
    const step = Math.max(1, Math.floor(visibleSeries.length / 140));
    const thickness = Math.max(2, Math.min(6, fullPlotHeight / Math.max(24, visibleSeries.length)));
    const bars: LiquidityBar[] = [];
    for (let idx = 0; idx < visibleSeries.length; idx += step) {
      const entry = visibleSeries[idx];
      const liquidity = Number(entry.l ?? 0);
      if (!Number.isFinite(liquidity) || liquidity <= 0) continue;
      const rawY = fullValueToY(entry.y);
      if (!Number.isFinite(rawY)) continue;
      const y = Math.max(thickness / 2, Math.min(fullPlotHeight - thickness / 2, rawY));
      const width = Math.max(minWidth, Math.min(maxWidth, (liquidity / maxLiquidity) * maxWidth));
      bars.push({
        key: idx,
        top: y,
        width,
        height: thickness,
      });
    }
    return bars;
  }, [fullPlotHeight, fullValueToY, visibleSeries]);

  const handleFullChartMouseMove = useCallback(
    (state: HoverChartState) => {
      if (!state || !state.isTooltipActive || !state.activePayload?.length) {
        setFullLiquidityTooltip(null);
        setFullCenterTooltip(null);
        setFullPriceHover(null);
        return;
      }
      const payloadEntry = state.activePayload[0];
      const rawValue = Number(payloadEntry?.value ?? (payloadEntry?.payload as any)?.y ?? null);
      if (!Number.isFinite(rawValue)) {
        setFullLiquidityTooltip(null);
        setFullCenterTooltip(null);
        setFullPriceHover(null);
        return;
      }
      const xValue =
        payloadEntry?.payload && 't' in (payloadEntry.payload as any)
          ? (payloadEntry.payload as any).t
          : ((payloadEntry?.payload as any)?.x ?? payloadEntry?.payload);
      const chartX = state.chartX ?? 0;
      const plotY = fullValueToY(rawValue);
      const clampedPlotX = Math.max(0, Math.min(effectiveFullPlotWidth, chartX ?? 0));
      setFullPriceHover({
        xValue,
        yValue: rawValue,
        plotX: clampedPlotX,
        plotY,
      });

      setFullLiquidityTooltip(null);
      setFullCenterTooltip(null);
    },
    [effectiveFullPlotWidth, fullValueToY],
  );

  const handleFullChartMouseLeave = useCallback(() => {
    setFullLiquidityTooltip(null);
    setFullCenterTooltip(null);
    setFullPriceHover(null);
  }, []);

  const handleFullRailMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const area = fullRailAreaRef.current;
      if (!area || !fullLiquidityBars.length) return;
      const rect = area.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;

      const relativeY = event.clientY - rect.top;
      const clampedY = Math.max(0, Math.min(rect.height, relativeY));

      let closest = fullLiquidityBars[0];
      let minDelta = Math.abs(closest.top - clampedY);

      for (let i = 1; i < fullLiquidityBars.length; i += 1) {
        const bar = fullLiquidityBars[i];
        const delta = Math.abs(bar.top - clampedY);
        if (delta < minDelta) {
          closest = bar;
          minDelta = delta;
        }
      }

      const point = visibleSeries[closest.key];
      const liquidity = Number(point?.l ?? 0);
      const liquidityUsd = Number(point?.usd ?? 0);

      if (!Number.isFinite(liquidity) || liquidity <= 0) {
        setFullLiquidityTooltip(null);
        setFullPriceHover(null);
        return;
      }

      const rowsRaw = buildLiquidityTooltipRows(
        liquidity,
        Number.isFinite(liquidityUsd) ? liquidityUsd : null,
        closest.top,
        closest.height,
        fullPlotHeight,
        tokenA,
        tokenB,
      );
      let rows = rowsRaw;
      if (rowsRaw?.length) {
        if (quoteTokenInfo.symbol) {
          const filtered = rowsRaw.filter((row) => symbolsEqual(row.symbol, quoteTokenInfo.symbol));
          if (filtered.length) {
            rows = filtered.map((row) => ({
              ...row,
              symbol: quoteTokenInfo.symbol ?? row.symbol,
              image: quoteTokenInfo.image ?? row.image,
            }));
          }
        }
      }
      if (!rows || !rows.length) {
        setFullLiquidityTooltip(null);
        setFullPriceHover(null);
        return;
      }

      console.log('[SetPriceRange][FullRangeRail] tooltip rows', {
        anchorY: closest.top,
        liquidity,
        liquidityUsd,
        rows,
      });

      setFullCenterTooltip(null);
      setFullPriceHover(null);
      setFullLiquidityTooltip({
        anchorY: FULL_CHART_MARGIN.top + Math.max(0, Math.min(fullPlotHeight, closest.top)),
        rows,
      });
    },
    [
      fullLiquidityBars,
      fullPlotHeight,
      tokenA?.image,
      tokenA?.symbol,
      tokenB?.image,
      tokenB?.symbol,
      quoteTokenInfo.image,
      quoteTokenInfo.symbol,
      visibleSeries,
    ],
  );

  const handleFullRailMouseLeave = useCallback(() => {
    setFullLiquidityTooltip(null);
    setFullCenterTooltip(null);
    setFullPriceHover(null);
  }, []);
  useEffect(() => {
    if (!fullLiquidityBars.length) {
      setFullLiquidityTooltip(null);
      setFullCenterTooltip(null);
      setFullPriceHover(null);
    }
  }, [fullLiquidityBars.length]);

  async function getProviderAndSigner() {
    if (!activeWallet) throw new Error('Connect wallet');
    const eip1193 = await activeWallet.getEthereumProvider();
    const provider = new ethers.BrowserProvider(eip1193);
    const signer = await provider.getSigner();
    return { provider, signer };
  }

  async function readDecimals(addr: string, provider: ethers.Provider) {
    const erc = new ethers.Contract(cleanAddress(addr), ERC20_ABI, provider);
    try {
      const d: number = await erc.decimals();
      return Number(d) || 18;
    } catch {
      return 18;
    }
  }

  const { wallets: _w } = useWallets();
  // Load Balance for Token A
  useEffect(() => {
    const loadA = async () => {
      if (!activeWallet?.address || !tokenA?.id) {
        setBalA(null);
        return;
      }
      try {
        setBalLoadingA(true);
        const eip1193 = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193);
        const owner = activeWallet.address as `0x${string}`;

        if (isTokenAWhype && useNativeForA) {
          const raw = await provider.getBalance(owner);
          setBalA({ raw, dec: 18 });
          return;
        }

        // FIX: Clean the address here
        const erc = new ethers.Contract(cleanAddress(tokenA.id), ERC20_ABI, provider);
        const [raw, dec] = await Promise.all([
          erc.balanceOf(owner) as Promise<bigint>,
          (async () => {
            if (typeof tokenA.decimals === 'number') return tokenA.decimals;
            try {
              const dd: number = await erc.decimals();
              return Number(dd) || 18;
            } catch {
              return 18;
            }
          })(),
        ]);
        setBalA({ raw, dec });
      } catch (e) {
        console.error('Token A balance error:', e);
        setBalA(null);
      } finally {
        setBalLoadingA(false);
      }
    };
    loadA();
  }, [activeWallet?.address, tokenA?.id, tokenA?.decimals, isTokenAWhype, useNativeForA]);

  // Load Balance for Token B
  useEffect(() => {
    const loadB = async () => {
      if (!activeWallet?.address || !tokenB?.id) {
        setBalB(null);
        return;
      }
      try {
        setBalLoadingB(true);
        const eip1193 = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193);
        const owner = activeWallet.address as `0x${string}`;

        if (isTokenBWhype && useNativeForB) {
          const raw = await provider.getBalance(owner);
          setBalB({ raw, dec: 18 });
          return;
        }

        // FIX: Clean the address here
        const erc = new ethers.Contract(cleanAddress(tokenB.id), ERC20_ABI, provider);
        const [raw, dec] = await Promise.all([
          erc.balanceOf(owner) as Promise<bigint>,
          (async () => {
            if (typeof tokenB.decimals === 'number') return tokenB.decimals;
            try {
              const dd: number = await erc.decimals();
              return Number(dd) || 18;
            } catch {
              return 18;
            }
          })(),
        ]);
        setBalB({ raw, dec });
      } catch (e) {
        console.error('Token B balance error:', e);
        setBalB(null);
      } finally {
        setBalLoadingB(false);
      }
    };
    loadB();
  }, [activeWallet?.address, tokenB?.id, tokenB?.decimals, isTokenBWhype, useNativeForB]);

  const balanceADisplay = useMemo(() => {
    const sym = isTokenAWhype && useNativeForA ? 'HYPE' : (tokenA?.symbol ?? '');
    if (!balA) return `0 ${sym}`;
    const asNumber = parseFloat(ethers.formatUnits(balA.raw, balA.dec));

    return `${formatPriceWithSubscript(asNumber, '0')} ${sym}`;
  }, [balA, tokenA?.symbol, isTokenAWhype, useNativeForA]);

  const balanceBDisplay = useMemo(() => {
    const sym = isTokenBWhype && useNativeForB ? 'HYPE' : (tokenB?.symbol ?? '');
    if (!balB) return `0 ${sym}`;
    const asNumber = parseFloat(ethers.formatUnits(balB.raw, balB.dec));
    return `${formatPriceWithSubscript(asNumber, '0')} ${sym}`;
  }, [balB, tokenB?.symbol, isTokenBWhype, useNativeForB]);

  // Modal Source A
  useEffect(() => {
    (async () => {
      try {
        if (!activeWallet?.address || !isTokenAWhype || !tokenA?.id) {
          setModalWhypeA(null);
          setModalHypeA(null);
          return;
        }
        const eip1193 = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193);
        const owner = activeWallet.address as `0x${string}`;

        const nativeRaw = await provider.getBalance(owner);
        setModalHypeA({ raw: nativeRaw, dec: 18 });

        const erc = new ethers.Contract(cleanAddress(tokenA.id), ERC20_ABI, provider);
        const [raw, dec] = await Promise.all([erc.balanceOf(owner) as Promise<bigint>, erc.decimals().catch(() => 18)]);
        setModalWhypeA({ raw, dec: Number(dec) || 18 });
      } catch {
        setModalWhypeA(null);
        setModalHypeA(null);
      }
    })();
  }, [activeWallet?.address, tokenA?.id, isTokenAWhype, sourceModalOpenA]);

  useEffect(() => {
    (async () => {
      try {
        if (!activeWallet?.address || !isTokenBWhype || !tokenB?.id) {
          setModalWhypeB(null);
          setModalHypeB(null);
          return;
        }
        const eip1193 = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193);
        const owner = activeWallet.address as `0x${string}`;

        const nativeRaw = await provider.getBalance(owner);
        setModalHypeB({ raw: nativeRaw, dec: 18 });

        const erc = new ethers.Contract(cleanAddress(tokenB.id), ERC20_ABI, provider);
        const [raw, dec] = await Promise.all([erc.balanceOf(owner) as Promise<bigint>, erc.decimals().catch(() => 18)]);

        setModalWhypeB({ raw, dec: Number(dec) || 18 });
      } catch (e) {
        console.error('Modal B source load failed:', e);
        setModalWhypeB(null);
        setModalHypeB(null);
      }
    })();
  }, [activeWallet?.address, tokenB?.id, isTokenBWhype, sourceModalOpenB]);

  const exceedsA = useMemo(() => {
    if (!balA) return false;
    const n = normalizeAmount(amountA, balA.dec);
    if (!n) return false;
    try {
      const v = ethers.parseUnits(n, balA.dec);
      return v > balA.raw;
    } catch {
      return true;
    }
  }, [amountA, balA]);

  const exceedsB = useMemo(() => {
    if (!balB) return false;
    const n = normalizeAmount(amountB, balB.dec);
    if (!n) return false;
    try {
      const v = ethers.parseUnits(n, balB.dec);
      return v > balB.raw;
    } catch {
      return true;
    }
  }, [amountB, balB]);

  function formatUnitsPlain(raw: bigint, dec: number) {
    return ethers.formatUnits(raw, dec);
  }

  const price0in1 = useMemo(() => {
    const p = seriesData?.Pool_by_pk;
    if (!p) return null;

    let p01_from_sqrt: number | null = null;
    if (p.sqrtPrice) {
      try {
        const sqrtQ96 = BigInt(p.sqrtPrice);
        const sqrt = Number(sqrtQ96) / 2 ** 96;
        const pp = sqrt * sqrt * Math.pow(10, dec0 - dec1);
        if (Number.isFinite(pp) && pp > 0) p01_from_sqrt = pp;
      } catch {}
    }

    if (p01_from_sqrt) return p01_from_sqrt;

    const dayData = p.poolDayData ?? [];
    const last = dayData[dayData.length - 1];
    const t0p = Number(last?.token0Price ?? 0);
    const t1p = Number(last?.token1Price ?? 0);

    if (t1p > 0 && Number.isFinite(t1p)) return t1p;
    if (t0p > 0 && Number.isFinite(t0p)) return 1 / t0p;

    return null;
  }, [seriesData?.Pool_by_pk, dec0, dec1]);

  const price1in0 = price0in1 ? 1 / price0in1 : null;

  const fillMaxA = () => {
    if (!balA) return;
    const v = normalizeAmount(formatUnitsPlain(balA.raw, balA.dec), balA.dec);
    setLastEdited('A');
    setAmountA(v);
  };

  const fillMaxB = () => {
    if (!balB) return;
    const v = normalizeAmount(formatUnitsPlain(balB.raw, balB.dec), balB.dec);
    setLastEdited('B');
    setAmountB(v);
  };

  function setRangeAround(pView: number, pct: number) {
    if (!pView || pView <= 0) return;

    if (!tickSpacing) {
      const minView = pView / (1 + pct);
      const maxView = pView * (1 + pct);
      setMinPrice(minView);
      setMaxPrice(maxView);
      return;
    }

    const minView = pView / (1 + pct);
    const maxView = pView * (1 + pct);
    const { p01L, p01U } = viewRangeToP01(viewToken, minView, maxView);
    let tL = price01ToTick(p01L, dec0, dec1);
    let tU = price01ToTick(p01U, dec0, dec1);
    if (tL > tU) [tL, tU] = [tU, tL];
    tL = Math.max(MIN_TICK, alignTick(tL, tickSpacing, 'floor'));
    tU = Math.min(MAX_TICK, alignTick(tU, tickSpacing, 'ceil'));
    const p01LSnapped = tickToPrice01(tL, dec0, dec1);
    const p01USnapped = tickToPrice01(tU, dec0, dec1);
    const viewL = viewToken === 'T0' ? p01LSnapped : 1 / p01USnapped;
    const viewU = viewToken === 'T0' ? p01USnapped : 1 / p01LSnapped;
    setMinPrice(viewL);
    setMaxPrice(viewU);
  }

  // function getReadonlyProvider(): ethers.Provider {
  //   // Prefer injected provider if present (no signature needed for reads)
  //   if (typeof window !== 'undefined' && (window as any).ethereum) {
  //     try {
  //       return new ethers.BrowserProvider((window as any).ethereum);
  //     } catch {}
  //   }
  //   // Public RPC fallback (set this in your env)
  //   const rpc = process.env.NEXT_PUBLIC_RPC_URL || '';
  //   if (rpc) return new ethers.JsonRpcProvider(rpc);

  //   // Last resort (mainnet default; replace if not mainnet)
  //   return ethers.getDefaultProvider();
  // }

  // useEffect(() => {
  //   if (!poolAddress) {
  //     console.log('[SetPriceRange] waiting for poolId from URL…');
  //     return;
  //   }
  //   (async () => {
  //     try {
  //       const provider = getReadonlyProvider();
  //       console.log('[SetPriceRange] calling logPoolTickInfo for', poolAddress);
  //       await logPoolTickInfo(poolAddress, provider);
  //     } catch (e) {
  //       console.error('[SetPriceRange] logPoolTickInfo failed:', e);
  //     }
  //   })();
  // }, [poolAddress]);

  // function priceToTickFromHuman(
  //   token0PriceHuman: number, // token1 per 1 token0 (subgraph)
  //   dec0: number,
  //   dec1: number,
  // ) {
  //   const raw = token0PriceHuman * Math.pow(10, dec1 - dec0); // human -> raw
  //   return Math.floor(Math.log(raw) / Math.log(1.0001));
  // }

  // useEffect(() => {
  //   if (!seriesData?.pool?.id) return;
  //   (async () => {
  //     try {
  //       const { provider } = await getReadonlyProvider();
  //       const lastPriceFromSubgraph = Number(
  //         seriesData.pool.poolDayData?.[seriesData.pool.poolDayData.length - 1]
  //           ?.token0Price ?? 0,
  //       );
  //       await logPoolReconciliation(
  //         seriesData.pool.id,
  //         seriesData.pool.token0.id,
  //         seriesData.pool.token1.id,
  //         lastPriceFromSubgraph,
  //         provider,
  //       );
  //     } catch (e) {
  //       console.error('[RECONCILE] error', e);
  //     }
  //   })();
  // }, [seriesData?.pool?.id]);

  useEffect(() => {
    // FIX: Access .Pool_by_pk instead of .pool
    if (!seriesData?.Pool_by_pk?.id) return;

    const init = async () => {
      try {
        const { provider } = await getProviderAndSigner();

        const poolC = new ethers.Contract(cleanAddress(seriesData.Pool_by_pk.id), POOL_ABI, provider);
        const spacingRaw = await poolC.tickSpacing();
        const spacing = Number(spacingRaw);
        setTickSpacing(spacing);

        const basePriceView = viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0));

        if (basePriceView && basePriceView > 0) {
          setSelectedPreset('50');
          setRangeAround(basePriceView, 0.5);
        } else {
          setMinPrice(null);
          setMaxPrice(null);
        }
      } catch (e) {
        console.error('Tick spacing init failed:', e);
      }
    };

    init();
  }, [seriesData?.Pool_by_pk?.id, price0in1, price1in0, lastY, viewToken]);

  useEffect(() => {
    if (minPrice == null || maxPrice == null) return;
    if (minPrice > maxPrice) {
      setMinPrice(maxPrice);
      setMaxPrice(minPrice);
    }
  }, [minPrice, maxPrice]);

  const sqrtBounds = useMemo(() => {
    if (selectedRange === 'full') return null;
    if (minPrice == null || maxPrice == null) return null;
    const { p01L, p01U } = viewRangeToP01(viewToken, minPrice, maxPrice);
    if (!(p01L > 0) || !(p01U > 0)) return null;
    const sqrtL = Math.sqrt(p01L);
    const sqrtU = Math.sqrt(p01U);
    const p01 = price0in1 ?? null;
    if (!p01 || !(p01 > 0)) return null;
    const sqrtP = Math.sqrt(p01);
    return { sqrtL, sqrtU, sqrtP };
  }, [selectedRange, minPrice, maxPrice, viewToken, price0in1]);

  useEffect(() => {
    if (lastEdited !== 'A') return;

    const a = Number(amountA || '0');
    if (!(a > 0)) {
      setAmountB('');
      return;
    }

    if (selectedRange === 'full') {
      const p01 = price0in1 ?? null;
      if (!p01 || !(p01 > 0)) {
        setAmountB('');
        return;
      }
      const A_is_token0 = token0IsA;
      const suggested = A_is_token0 ? a * p01 : a / p01;
      setAmountB(normalizeAmount(String(suggested), balB?.dec ?? tokenB?.decimals ?? 18));
      return;
    }

    if (!sqrtBounds) {
      setAmountB('');
      return;
    }
    const { sqrtL, sqrtU, sqrtP } = sqrtBounds;
    const A_is_token0 = token0IsA;

    if (sqrtP <= sqrtL) {
      setAmountB(A_is_token0 ? '0' : '');
      return;
    }
    if (sqrtP >= sqrtU) {
      setAmountB(A_is_token0 ? '' : '0');
      return;
    }

    if (A_is_token0) {
      const L = (a * (sqrtP * sqrtU)) / (sqrtU - sqrtP);
      const b1 = L * (sqrtP - sqrtL);
      setAmountB(normalizeAmount(String(b1), balB?.dec ?? tokenB?.decimals ?? 18));
    } else {
      const L = a / (sqrtP - sqrtL);
      const b0 = (L * (sqrtU - sqrtP)) / (sqrtP * sqrtU);
      setAmountB(normalizeAmount(String(b0), balB?.dec ?? tokenB?.decimals ?? 18));
    }
  }, [lastEdited, amountA, selectedRange, sqrtBounds, token0IsA, price0in1, balB?.dec, tokenB?.decimals]);

  useEffect(() => {
    if (lastEdited !== 'B') return;

    const b = Number(amountB || '0');
    if (!(b > 0)) {
      setAmountA('');
      return;
    }

    if (selectedRange === 'full') {
      const p01 = price0in1 ?? null;
      if (!p01 || !(p01 > 0)) {
        setAmountA('');
        return;
      }
      const B_is_token1 = token0IsA;
      const suggested = B_is_token1 ? b / p01 : b * p01;
      setAmountA(normalizeAmount(String(suggested), balA?.dec ?? tokenA?.decimals ?? 18));
      return;
    }

    if (!sqrtBounds) {
      setAmountA('');
      return;
    }
    const { sqrtL, sqrtU, sqrtP } = sqrtBounds;
    const B_is_token1 = token0IsA;

    if (sqrtP <= sqrtL) {
      setAmountA(B_is_token1 ? '' : '0');
      return;
    }
    if (sqrtP >= sqrtU) {
      setAmountA(B_is_token1 ? '0' : '');
      return;
    }

    if (B_is_token1) {
      const L = b / (sqrtP - sqrtL);
      const a0 = (L * (sqrtU - sqrtP)) / (sqrtP * sqrtU);
      setAmountA(normalizeAmount(String(a0), balA?.dec ?? tokenA?.decimals ?? 18));
    } else {
      const L = (b * (sqrtP * sqrtU)) / (sqrtU - sqrtP);
      const a1 = L * (sqrtP - sqrtL);
      setAmountA(normalizeAmount(String(a1), balA?.dec ?? tokenA?.decimals ?? 18));
    }
  }, [lastEdited, amountB, selectedRange, sqrtBounds, token0IsA, price0in1, balA?.dec, tokenA?.decimals]);

  async function allowanceNeeded(
    token: string,
    owner: string,
    spender: string,
    amount: bigint,
    provider: ethers.Provider,
  ): Promise<boolean> {
    // FIX: Clean the token address for the contract call
    const erc = new ethers.Contract(cleanAddress(token), ERC20_ABI, provider);
    const current: bigint = await erc.allowance(owner, spender);
    return current < amount;
  }

  async function approveIfNeeded(
    token: string,
    owner: string,
    spender: string,
    amount: bigint,
    signer: ethers.Signer,
    provider: ethers.Provider,
  ): Promise<boolean> {
    // FIX: Clean the token address for the contract call
    const erc = new ethers.Contract(cleanAddress(token), ERC20_ABI, provider);
    const current: bigint = await erc.allowance(owner, spender);
    if (current >= amount) return false;
    // @ts-expect-error
    const tx = await erc.connect(signer).approve(spender, ethers.MaxUint256);
    await tx.wait();
    return true;
  }

  async function handleContinue() {
    try {
      if (!tokenA?.id || !tokenB?.id) {
        alert('Missing token addresses.');
        return;
      }
      if (!amountA && !amountB) {
        alert('Enter at least one deposit amount.');
        return;
      }

      setSubmitting(true);

      const { provider, signer } = await getProviderAndSigner();
      const user = await signer.getAddress();

      // FIX: Access Envio root key 'Pool_by_pk' instead of 'pool'
      const poolId = seriesData?.Pool_by_pk?.id;
      if (!poolId) {
        toast.error('Pool not loaded.');
        setSubmitting(false);
        return;
      }

      // FIX: Clean addresses for sorting and contract interactions
      const [t0, t1] =
        tokenA.id!.toLowerCase() < tokenB.id!.toLowerCase()
          ? [cleanAddress(tokenA.id!), cleanAddress(tokenB.id!)]
          : [cleanAddress(tokenB.id!), cleanAddress(tokenA.id!)];

      const token0IsA = (tokenA?.id ?? '').toLowerCase() < (tokenB?.id ?? '').toLowerCase();

      // Fee: convert % to Uniswap fee (e.g., 0.3 -> 3000)
      const fee = Number(feeTier?.fee) * 10000;

      // Chain decimals (consider native for HYPE)
      const decAChain =
        isTokenAWhype && useNativeForA
          ? 18
          : typeof tokenA.decimals === 'number'
            ? tokenA.decimals
            : await readDecimals(tokenA.id!, provider);

      const decBChain =
        isTokenBWhype && useNativeForB
          ? 18
          : typeof tokenB.decimals === 'number'
            ? tokenB.decimals
            : await readDecimals(tokenB.id!, provider);

      // Parse user amounts
      const amtA = safeParseUnitsLabeled('A', amountA, decAChain);
      const amtB = safeParseUnitsLabeled('B', amountB, decBChain);

      // Wrap HYPE -> WHYPE if needed
      if (isTokenAWhype && useNativeForA && amtA > BigInt(0)) {
        setPhase('wrapping');
        // FIX: Clean WHYPE address
        const w = new ethers.Contract(cleanAddress(WHYPE_ADDRESS), WNATIVE_ABI, signer);
        const txWrapA = await w.deposit({ value: amtA });
        toast.message('Wrapping HYPE → WHYPE', { description: txWrapA.hash });
        await txWrapA.wait();
        toast.success('Wrapped to WHYPE');
      }
      if (isTokenBWhype && useNativeForB && amtB > BigInt(0)) {
        setPhase('wrapping');
        // FIX: Clean WHYPE address
        const w = new ethers.Contract(cleanAddress(WHYPE_ADDRESS), WNATIVE_ABI, signer);
        const txWrapB = await w.deposit({ value: amtB });
        toast.message('Wrapping HYPE → WHYPE', { description: txWrapB.hash });
        await txWrapB.wait();
        toast.success('Wrapped to WHYPE');
      }

      // Map A/B to desired amounts for token0/token1
      const amount0Desired = token0IsA ? amtA : amtB;
      const amount1Desired = token0IsA ? amtB : amtA;

      if (amount0Desired === BigInt(0) && amount1Desired === BigInt(0)) {
        toast.error('Both desired amounts are zero.');
        setSubmitting(false);
        return;
      }

      // Resolve spacing
      const spacing =
        tickSpacing ?? Number(await new ethers.Contract(cleanAddress(poolId), POOL_ABI, provider).tickSpacing());

      if (!Number.isFinite(spacing) || spacing <= 0) {
        toast.error('Could not read pool tick spacing.');
        setSubmitting(false);
        return;
      }

      let tickLower: number;
      let tickUpper: number;

      if (selectedRange === 'full') {
        const snappedLower = alignTick(MIN_TICK, spacing, 'ceil');
        const snappedUpper = alignTick(MAX_TICK, spacing, 'floor');

        if (snappedUpper - snappedLower < spacing) {
          toast.error('Full range not possible for this pool tick spacing.');
          setSubmitting(false);
          return;
        }

        tickLower = snappedLower;
        tickUpper = snappedUpper;

        if (amount0Desired === BigInt(0) || amount1Desired === BigInt(0)) {
          toast.error('Full range requires both tokens. Add both sides or switch to Custom.');
          setSubmitting(false);
          return;
        }

        setMinPrice(null);
        setMaxPrice(null);
      } else {
        if (minPrice == null || maxPrice == null) {
          toast.error('Please set a valid min/max for Custom range.');
          setSubmitting(false);
          return;
        }

        const { p01L, p01U } = viewRangeToP01(viewToken, minPrice, maxPrice);
        let tL = price01ToTick(p01L, dec0, dec1);
        let tU = price01ToTick(p01U, dec0, dec1);
        if (tL > tU) [tL, tU] = [tU, tL];

        tickLower = Math.max(MIN_TICK, alignTick(tL, spacing, 'floor'));
        tickUpper = Math.min(MAX_TICK, alignTick(tU, spacing, 'ceil'));

        if (tickUpper - tickLower < spacing) {
          toast.error('Range too narrow for this pool.');
          setSubmitting(false);
          return;
        }
      }

      // === APPROVALS ===
      // Use clean IDs for approval check
      const need0 =
        amount0Desired > BigInt(0) &&
        (await allowanceNeeded(tokenA.id!, user, POSITION_MANAGER, amount0Desired, provider));
      const need1 =
        amount1Desired > BigInt(0) &&
        (await allowanceNeeded(tokenB.id!, user, POSITION_MANAGER, amount1Desired, provider));

      if (need0 || need1) {
        setPhase('approving');
        if (need0) await approveIfNeeded(tokenA.id!, user, POSITION_MANAGER, amount0Desired, signer, provider);
        if (need1) await approveIfNeeded(tokenB.id!, user, POSITION_MANAGER, amount1Desired, signer, provider);
        toast.success('Approval completed');
      }

      // === MINT ===
      setPhase('minting');
      const npm = new ethers.Contract(POSITION_MANAGER, NPM_ABI, signer);
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20;

      const params = {
        token0: t0,
        token1: t1,
        fee,
        tickLower: Math.trunc(tickLower),
        tickUpper: Math.trunc(tickUpper),
        amount0Desired,
        amount1Desired,
        amount0Min: BigInt(0),
        amount1Min: BigInt(0),
        recipient: user,
        deadline,
      };

      const tx = await npm.mint(params);
      toast.message('Mint submitted', { description: tx.hash });
      await tx.wait();
      toast.success('Position created!');

      setAmountA('');
      setAmountB('');
      setPhase('idle');
      setSubmitting(false);

      setTimeout(() => {
        router.push('/pools');
      }, 3000);
    } catch (err: any) {
      const msg = err?.reason || err?.shortMessage || err?.message || 'Mint failed.';
      toast.error(msg);
      setPhase('idle');
      setSubmitting(false);
    }
  }

  const displayPrice = useMemo(() => {
    const p = viewToken === 'T0' ? (price0in1 ?? null) : (price1in0 ?? null);
    return p;
  }, [viewToken, price0in1, price1in0]);

  const customActive = selectedRange === 'custom' && minPrice != null && maxPrice != null && displayPrice != null;

  const isAbove = !!customActive && (minPrice as number) > (displayPrice as number);
  const isBelow = !!customActive && (maxPrice as number) < (displayPrice as number);

  const activeViewIsA = (viewToken === 'T0' && token0IsA) || (viewToken === 'T1' && !token0IsA);

  let showA = true;
  let showB = true;

  if (customActive) {
    if (isAbove) {
      showA = activeViewIsA;
      showB = !activeViewIsA;
    } else if (isBelow) {
      showA = !activeViewIsA;
      showB = activeViewIsA;
    }
  }

  useEffect(() => {
    if (showA && !showB) {
      setAmountB('0');
      setLastEdited('A');
    } else if (showB && !showA) {
      setAmountA('0');
      setLastEdited('B');
    }
  }, [showA, showB]);

  useEffect(() => {
    const price = displayPrice;
    const hasBounds = minPrice != null && maxPrice != null && Number.isFinite(minPrice) && Number.isFinite(maxPrice);

    const outOfRange =
      selectedRange === 'custom' &&
      !isFullLikeRange &&
      hasBounds &&
      price != null &&
      Number.isFinite(price) &&
      (price < (minPrice as number) || price > (maxPrice as number));

    onRangeWarningChange?.(!!outOfRange);
  }, [selectedRange, isFullLikeRange, minPrice, maxPrice, displayPrice, onRangeWarningChange]);

  const displayMinText = isFullLikeRange ? '0' : minPrice != null && Number.isFinite(minPrice) ? to5(minPrice) : '—';

  const displayMaxText = isFullLikeRange ? '∞' : maxPrice != null && Number.isFinite(maxPrice) ? to5(maxPrice) : '—';

  const chartDomain = useMemo<[number, number] | null>(() => {
    if (!visibleSeries.length) return null;

    let lo = +Infinity,
      hi = -Infinity;
    for (const p of visibleSeries) {
      if (Number.isFinite(p.y)) {
        lo = Math.min(lo, p.y);
        hi = Math.max(hi, p.y);
      }
    }
    if (minPrice != null && Number.isFinite(minPrice)) lo = Math.min(lo, minPrice);
    if (maxPrice != null && Number.isFinite(maxPrice)) hi = Math.max(hi, maxPrice);

    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0 || hi <= 0) return null;

    const pad = Math.max((hi - lo) * 0.05, lo * 0.01);
    return [Math.max(1e-18, lo - pad), hi + pad];
  }, [visibleSeries, minPrice, maxPrice]);

  const continueDisabled =
    submitting ||
    !activeWallet ||
    exceedsA ||
    exceedsB ||
    (!amountA && !amountB) ||
    (showA && (!balA || balA.raw === BigInt(0))) ||
    (showB && (!balB || balB.raw === BigInt(0)));

  const insufficientLabel = exceedsA
    ? `Insufficient ${isTokenAWhype && useNativeForA ? 'HYPE' : (tokenA?.symbol ?? 'TokenA')} balance`
    : exceedsB
      ? `Insufficient ${isTokenBWhype && useNativeForB ? 'HYPE' : (tokenB?.symbol ?? 'TokenB')} balance`
      : null;

  const buttonText =
    phase === 'wrapping'
      ? 'WRAPPING…'
      : phase === 'approving'
        ? 'APPROVING…'
        : phase === 'minting'
          ? 'ADDING LIQUIDITY…'
          : (insufficientLabel ?? 'CONTINUE');

  const badgeSrc = useMemo(() => (src === 'funnel-hip' ? 'new' : 'main'), [src]);

  return (
    <div className="">
      <div className="main-bg border-default mb-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="border-default overflow-hidden rounded-full border">
            <TokenIcon
              src={tokenA?.image ?? null}
              symbol={isTokenAWhype && useNativeForA ? 'HYPE' : tokenA?.symbol}
              size={10}
            />
          </div>
          <div className="border-default -ml-6 overflow-hidden rounded-full border">
            <TokenIcon
              src={tokenB?.image ?? null}
              symbol={tokenB?.symbol}
              size={10}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:gap-3">
            <span className="text-sm font-semibold">
              {tokenA?.symbol}/{tokenB?.symbol}
            </span>
            <div className="flex gap-3">
              <FeeTier fee={feeTier.fee} />
              <div className="flex flex-wrap gap-2">
                {getBadgesForPool({
                  token0Symbol: tokenA?.symbol ?? '',
                  token1Symbol: tokenB?.symbol ?? '',
                }).map((tag) => (
                  <TagsComponent
                    key={tag}
                    tag={tag}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-2 space-y-2">
        <p className="ml-1 text-start text-[16px] font-semibold text-white sm:text-xs">Set price range</p>
        <SliderOptionSelector
          options={['Full Range', 'Custom Range']}
          selectedColor="bg-black"
          optionsClassName="!py-1.5"
          selectedIndex={selectedRange === 'full' ? 0 : 1}
          onSelectionChange={(idx) => {
            if (idx === 0) {
              setSelectedRange('full');
              setSelectedPreset(null);
              setMinPrice(null);
              setMaxPrice(null);
            } else {
              setSelectedRange('custom');
              applyPreset(0.5, '50');
            }
          }}
        />
      </div>

      <p className="mb-6 text-[15px] font-normal tracking-wider text-[#727272] sm:text-xs sm:font-medium">
        Providing full range liquidity ensures continuous market participation across all possible prices, offering
        simplicity but with potential for higher impermanent loss.
      </p>

      <div className="border-default main-bg mb-4 rounded-lg border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
          <p className="flex items-center gap-2 font-bold text-[#727272] sm:font-normal">
            Market price:{' '}
            <span className="hidden font-semibold! text-white sm:block">
              {displayPrice ? formatPriceWithSubscriptBridge(displayPrice, '0.00') : '—'}{' '}
              {viewToken === 'T0' ? t1Symbol : t0Symbol} = 1 {viewToken === 'T0' ? t0Symbol : t1Symbol}
            </span>
          </p>

          <div className="flex items-center gap-2 rounded-full bg-[#1B1B1B] px-0.5 sm:px-1 sm:py-0.5">
            <button
              onClick={() => {
                if (viewToken === 'T1' && minPrice != null && maxPrice != null) {
                  const newMin = 1 / maxPrice;
                  const newMax = 1 / minPrice;
                  setMinPrice(newMin);
                  setMaxPrice(newMax);
                }
                setViewToken('T0');
              }}
              className={twMerge(
                'flex items-center justify-center gap-1 rounded-full p-1 py-0.5 outline-none sm:pr-2 sm:pl-1',
                viewToken === 'T0' ? 'bg-[#2B2B2B]' : 'border border-transparent',
              )}>
              <TokenIcon
                src={t0Img}
                symbol={t0Symbol}
                size={5}
                className="size-3 sm:size-5"
              />
              <span className="text-[10px] font-medium text-white sm:px-1 sm:text-xs">{t0Symbol}</span>
            </button>
            <button
              onClick={() => {
                if (viewToken === 'T0' && minPrice != null && maxPrice != null) {
                  const newMin = 1 / maxPrice;
                  const newMax = 1 / minPrice;
                  setMinPrice(newMin);
                  setMaxPrice(newMax);
                }
                setViewToken('T1');
              }}
              className={twMerge(
                'flex items-center justify-center gap-1 rounded-full p-1 py-0.5 outline-none sm:pr-2 sm:pl-1',
                viewToken === 'T1' ? 'bg-[#2B2B2B]' : 'border border-transparent',
              )}>
              <TokenIcon
                src={t1Img}
                symbol={t1Symbol}
                size={5}
                className="size-3 sm:size-5"
              />
              <span className="text-[10px] font-medium text-white sm:px-1 sm:text-xs">{t1Symbol}</span>
            </button>
          </div>
        </div>
        <span className="text-[12px] font-bold text-white sm:hidden">
          {displayPrice ? formatPriceWithSubscriptBridge(displayPrice, '0.00') : '—'}{' '}
          {viewToken === 'T0' ? t1Symbol : t0Symbol} = 1 {viewToken === 'T0' ? t0Symbol : t1Symbol}
        </span>
        {selectedRange !== 'full' && (
          <div className="my-4 flex w-full flex-wrap items-center gap-2 sm:justify-between">
            {[
              { k: '100', pct: 1.0, label: 'Max Range (+100%)' },
              { k: '50', pct: 0.5, label: 'Passive (+50%)' },
              { k: '25', pct: 0.25, label: 'Wide (+25%)' },
              { k: '5', pct: 0.05, label: 'Narrow (+5%)' },
              { k: '1', pct: 0.01, label: 'Aggressive (+1%)' },
            ].map((p) => (
              <button
                key={p.k}
                onClick={() => {
                  if (selectedRange !== 'custom') setSelectedRange('custom');

                  const base = viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0));
                  if (!base || base <= 0) return;

                  setSelectedPreset(p.k as any);

                  seedCustomRange(p.pct);

                  if (tickSpacing) setRangeAround(base, p.pct);
                }}
                className={twMerge(
                  'rounded-default border-default border px-2 py-1 text-[8px] font-semibold text-white sm:text-xs',
                  selectedPreset === (p.k as any) ? 'border-white/20 bg-white/20' : 'card-bg',
                )}>
                {p.label}
              </button>
            ))}
          </div>
        )}

        {selectedRange === 'full' ? (
          <div
            ref={fullChartContainerRef}
            className="relative my-3 h-44 w-full overflow-hidden rounded-md sm:my-4">
            <div
              className="absolute inset-0"
              style={{ background: '#082A5B' }}
            />
            {hasData ? (
              <ResponsiveContainer
                width="100%"
                height="100%">
                <LineChart
                  data={visibleSeries}
                  margin={FULL_CHART_MARGIN}
                  onMouseMove={handleFullChartMouseMove}
                  onMouseLeave={handleFullChartMouseLeave}>
                  <XAxis
                    dataKey="t"
                    hide
                  />
                  <YAxis
                    hide
                    domain={['auto', 'auto']}
                  />
                  {typeof avg === 'number' && (
                    <ReferenceLine
                      y={avg}
                      stroke="#727272"
                      strokeDasharray="6 6"
                    />
                  )}
                  {fullPriceHover && (
                    <>
                      <ReferenceLine
                        x={fullPriceHover.xValue as any}
                        stroke="#FFFFFF"
                        strokeWidth={1}
                        strokeOpacity={0.45}
                      />
                      <ReferenceLine
                        y={fullPriceHover.yValue}
                        stroke="#FFFFFF"
                        strokeOpacity={0.3}
                      />
                    </>
                  )}
                  <Tooltip
                    cursor={{
                      stroke: 'rgba(255,255,255,0.6)',
                      strokeWidth: 1,
                    }}
                    content={<div />}
                    wrapperStyle={{ display: 'none' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="y"
                    stroke="#727272"
                    strokeWidth={1}
                    dot={{
                      r: 3,
                      stroke: '#ffffff',
                      strokeWidth: 1,
                      fill: '#727272',
                    }}
                    activeDot={{
                      r: 6,
                      stroke: '#ffffff',
                      strokeWidth: 2,
                      fill: '#082A5B',
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-white/40">
                No data for selected timeframe
              </div>
            )}
            {fullCenterTooltip?.top && (
              <div
                className="pointer-events-none absolute z-30"
                style={{
                  top: fullCenterTooltip.y,
                  left: fullCenterTooltip.x,
                  transform: 'translate(-50%, -100%) translateY(-8px)',
                }}>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#111118]/95 px-3 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
                  <span className="flex items-center gap-2">
                    <TokenIcon
                      src={fullCenterTooltip.top.image ?? null}
                      symbol={fullCenterTooltip.top.symbol ?? ''}
                      size={4}
                      className="size-5 rounded-full"
                    />
                    <span>{fullCenterTooltip.top.symbol ?? '—'}</span>
                  </span>
                  <span className="ml-auto flex items-center gap-2 text-[12px] font-semibold">
                    <span>{fullCenterTooltip.top.value}</span>
                    <span className="rounded-full bg-white/12 px-2 py-[2px] text-[10px] font-semibold text-white/80">
                      {fullCenterTooltip.top.percent}
                    </span>
                  </span>
                </div>
              </div>
            )}
            {fullCenterTooltip?.bottom && (
              <div
                className="pointer-events-none absolute z-30"
                style={{
                  top: fullCenterTooltip.y,
                  left: fullCenterTooltip.x,
                  transform: 'translate(-50%, 8px)',
                }}>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#111118]/95 px-3 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
                  <span className="flex items-center gap-2">
                    <TokenIcon
                      src={fullCenterTooltip.bottom.image ?? null}
                      symbol={fullCenterTooltip.bottom.symbol ?? ''}
                      size={4}
                      className="size-5 rounded-full"
                    />
                    <span>{fullCenterTooltip.bottom.symbol ?? '—'}</span>
                  </span>
                  <span className="ml-auto flex items-center gap-2 text-[12px] font-semibold">
                    <span>{fullCenterTooltip.bottom.value}</span>
                    <span className="rounded-full bg-white/12 px-2 py-[2px] text-[10px] font-semibold text-white/80">
                      {fullCenterTooltip.bottom.percent}
                    </span>
                  </span>
                </div>
              </div>
            )}
            {fullPriceHover &&
              !fullCenterTooltip &&
              (() => {
                const clampedPlotY = Math.max(0, Math.min(fullPlotHeight, fullPriceHover.plotY));
                const anchorY = FULL_CHART_MARGIN.top + clampedPlotY;
                const chartHeight = FULL_CHART_MARGIN.top + fullPlotHeight + FULL_CHART_MARGIN.bottom;
                const { top, transform } = resolveVerticalTooltipPlacement(
                  anchorY,
                  chartHeight > 0 ? chartHeight : anchorY + FULL_CHART_MARGIN.bottom,
                  { gap: 12, approxHeight: 72 },
                );
                const clampedPlotX = Math.max(0, Math.min(effectiveFullPlotWidth, fullPriceHover.plotX));
                return (
                  <div
                    className="pointer-events-none absolute z-30"
                    style={{
                      top,
                      left: FULL_CHART_MARGIN.left + clampedPlotX,
                      transform,
                    }}>
                    <div className="rounded-lg border border-white/10 bg-[#111118]/95 px-3 py-2 text-white shadow-xl backdrop-blur">
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-semibold">
                          {formatTooltipNumber(fullPriceHover.yValue)}
                          {quoteTokenInfo.symbol ? ` ${quoteTokenInfo.symbol}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            {fullLiquidityBars.length > 0 && (
              <div
                ref={fullRailAreaRef}
                className="pointer-events-auto absolute right-0 z-0"
                style={{
                  top: FULL_CHART_MARGIN.top,
                  bottom: FULL_CHART_MARGIN.bottom,
                  width: FULL_CHART_MARGIN.right,
                }}
                onMouseMove={handleFullRailMouseMove}
                onMouseLeave={handleFullRailMouseLeave}>
                {fullLiquidityBars.map((bar) => (
                  <div
                    key={`full-liq-${bar.key}`}
                    className="pointer-events-none absolute right-0"
                    style={{
                      top: bar.top,
                      width: `${bar.width}px`,
                      height: `${bar.height}px`,
                      transform: 'translateY(-50%)',
                      background: 'rgba(195, 203, 255, 0.65)',
                    }}
                  />
                ))}
              </div>
            )}
            {fullLiquidityTooltip && (
              <LiquidityRailTooltip
                anchorY={fullLiquidityTooltip.anchorY}
                rightOffset={FULL_CHART_MARGIN.right + 12}
                rows={fullLiquidityTooltip.rows}
                variant="custom-range"
              />
            )}
          </div>
        ) : (
          <PriceRangeChart
            data={visibleSeries}
            chartDomain={chartDomain}
            minPrice={
              minPrice ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)))
            }
            maxPrice={
              maxPrice ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)))
            }
            onChangeMin={(v) => {
              setSelectedPreset(null);
              setMinPrice(v);
            }}
            onChangeMax={(v) => {
              setSelectedPreset(null);
              setMaxPrice(v);
            }}
            unit={viewToken === 'T0' ? (t1Symbol ?? '') : (t0Symbol ?? '')}
            baseToken={baseTokenInfo}
            quoteToken={quoteTokenInfo}
          />
        )}

        <div className="mt-2 flex items-center gap-2">
          <div className="border-default rounded-default flex items-center overflow-hidden border">
            {(['1D', '1W', '1M', '1Y'] as TF[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setPeriod(t);
                  setZoomIdx(0);
                }}
                className={twMerge(
                  'px-3 py-1 text-[10px] font-semibold outline-none',
                  t === period ? 'bg-[#3B3B3B] text-white' : 'card-bg text-white',
                )}>
                {t}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setZoomIdx((z) => Math.min(z + 1, maxZoom))}
              className="rounded-default border-default card-bg border px-2 py-1 text-[10px]">
              <ZoomIn size={14} />
            </button>
            <button
              onClick={() => setZoomIdx((z) => Math.max(z - 1, 0))}
              className="rounded-default border-default card-bg border px-2 py-1 text-[10px]">
              <ZoomOut size={14} />
            </button>
            <button
              onClick={() => setZoomIdx(0)}
              className="rounded-default border-default card-bg border px-2 py-1 text-[10px] font-medium">
              RESET
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="border-default flex items-center justify-between rounded-lg border bg-[var(--color-card-secondary)] p-4">
          <div>
            <p className="text-[14px] font-semibold text-white sm:text-xs">Min price</p>
            {selectedRange === 'custom' ? (
              <input
                type="text"
                inputMode="decimal"
                placeholder="0"
                className="my-1.5 w-full border-none bg-transparent text-3xl font-semibold outline-none"
                value={minInput}
                onChange={(e) => {
                  setSelectedPreset(null);
                  const v = e.target.value.replace(/,/g, '');
                  setMinInput(v);
                  const parsed = parsePositiveOrNull(v);
                  if (parsed !== null) setMinPrice(parsed);
                }}
                onBlur={() => {
                  const parsed = parsePositiveOrNull(minInput);
                  setMinInput(parsed === null ? '' : fmt5OrEmpty(parsed));
                }}
              />
            ) : (
              <p className="my-1.5 text-3xl font-semibold">{displayMinText}</p>
            )}

            <p className="text-muted mt-3 text-xs font-semibold">
              {viewToken === 'T0' ? `${t1Symbol} = 1 ${t0Symbol}` : `${t0Symbol} = 1 ${t1Symbol}`}
            </p>
          </div>
          {selectedRange === 'custom' && (
            <div className="flex h-full flex-col items-center justify-between">
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-between rounded-full bg-[#727272] p-0.5"
                title="Min up (shrink area)"
                onClick={() => {
                  setSelectedPreset(null);
                  setMinPrice((prev) => {
                    const base =
                      prev ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)));
                    return base + base * 0.01;
                  });
                }}>
                <Plus
                  strokeWidth={3}
                  color="#1B1B1B"
                />
              </button>
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-between rounded-full bg-[#727272] p-0.5"
                title="Min down (expand area)"
                onClick={() => {
                  setSelectedPreset(null);
                  setMinPrice((prev) => {
                    const base =
                      prev ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)));
                    return base - base * 0.01;
                  });
                }}>
                <Minus
                  strokeWidth={3}
                  color="#1B1B1B"
                />
              </button>
            </div>
          )}
        </div>
        <div className="border-default flex items-center justify-between rounded-lg border bg-[var(--color-card-secondary)] p-4">
          <div>
            <p className="text-[14px] font-semibold text-white sm:text-xs">Max price</p>
            {selectedRange === 'custom' ? (
              <input
                type="text"
                inputMode="decimal"
                placeholder="∞"
                className="my-1.5 w-full border-none bg-transparent text-3xl font-semibold outline-none"
                value={maxInput}
                onChange={(e) => {
                  setSelectedPreset(null);
                  const raw = e.target.value.trim();
                  const v =
                    raw === '∞' || raw.toLowerCase() === 'inf' || raw.toLowerCase() === 'infinity'
                      ? '∞'
                      : raw.replace(/,/g, '');

                  setMaxInput(v);

                  const parsed = v === '∞' ? Number.POSITIVE_INFINITY : parsePositiveOrNull(v);
                  if (parsed !== null) setMaxPrice(parsed);
                }}
                onBlur={() => {
                  const parsed = maxInput === '∞' ? Number.POSITIVE_INFINITY : parsePositiveOrNull(maxInput);
                  if (parsed === Number.POSITIVE_INFINITY) {
                    setMaxInput('∞');
                  } else {
                    setMaxInput(parsed === null ? '' : fmt5OrEmpty(parsed));
                  }
                }}
              />
            ) : (
              <p className="my-1.5 text-3xl font-semibold">{displayMaxText}</p>
            )}

            <p className="text-muted mt-3 text-xs font-semibold">
              {viewToken === 'T0' ? `${t1Symbol} = 1 ${t0Symbol}` : `${t0Symbol} = 1 ${t1Symbol}`}
            </p>
          </div>
          {selectedRange === 'custom' && (
            <div className="flex h-full flex-col items-center justify-between">
              <button
                className="flex h-6 w-6 items-center justify-between rounded-full bg-[#727272] p-0.5"
                title="Max up (expand area)"
                type="button"
                onClick={() => {
                  setSelectedPreset(null);
                  setMaxPrice((prev) => {
                    const base =
                      prev ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)));
                    return base + base * 0.01;
                  });
                }}>
                <Plus
                  strokeWidth={3}
                  color="#1B1B1B"
                />
              </button>
              <button
                className="flex h-6 w-6 items-center justify-between rounded-full bg-[#727272] p-0.5"
                title="Max down (shrink area)"
                type="button"
                onClick={() => {
                  setSelectedPreset(null);
                  setMaxPrice((prev) => {
                    const base =
                      prev ?? (viewToken === 'T0' ? (price0in1 ?? lastY ?? 0) : (price1in0 ?? (lastY ? 1 / lastY : 0)));
                    return base - base * 0.01;
                  });
                }}>
                <Minus
                  strokeWidth={3}
                  color="#1B1B1B"
                />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mb-6">
        <p className="mb-1 text-sm font-semibold tracking-wide">Deposit tokens</p>
        <p className="text-muted mb-4 text-xs font-medium tracking-wide">
          Specify the token amounts for your liquidity contribution.
        </p>

        {showA && (
          <div className="border-default rounded-lg border bg-[var(--color-card-secondary)] px-4 py-2">
            <div className="flex items-end gap-3">
              <div className="flex items-center gap-1.5">
                <div
                  onClick={() => {
                    isTokenAWhype ? setSourceModalOpenA(true) : null;
                  }}
                  className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2B2B2B] p-1">
                  <TokenIcon
                    src={tokenA?.image ?? null}
                    symbol={isTokenAWhype && useNativeForA ? 'HYPE' : tokenA?.symbol}
                    size={7}
                  />
                  <span className="pr-2 text-sm font-semibold text-white">
                    {isTokenAWhype && useNativeForA ? 'HYPE' : (tokenA?.symbol ?? '-')}
                  </span>
                  {isTokenAWhype && (
                    <ChevronDown
                      fill="#ffffffbd"
                      color="ffffffbd"
                      size={14}
                    />
                  )}
                </div>
              </div>

              <input
                type="number"
                placeholder="0.0"
                className={twMerge(
                  'w-full border-none bg-transparent text-right text-4xl font-medium outline-none',
                  exceedsA && amountA ? 'text-red-500' : '',
                )}
                value={amountA}
                onChange={(e) => {
                  setLastEdited('A');
                  setAmountA(e.target.value);
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between pl-2">
              <button
                type="button"
                disabled={balLoadingA}
                onClick={fillMaxA}
                className="text-muted text-[10px] font-medium disabled:opacity-50 sm:text-sm"
                title="Click to use max">
                {balLoadingA ? '…' : balanceADisplay}
              </button>
              <div className="flex items-center justify-end gap-2 sm:mt-2">
                {[25, 50, 75, 100].map((p) => (
                  <button
                    key={p}
                    className="border-default sm:card-bg rounded-full bg-[#2B2B2B] px-2 py-1 text-[10px] font-bold sm:rounded-[4px] sm:border sm:font-semibold"
                    onClick={() => {
                      if (!balA) return;
                      setLastEdited('A');

                      if (p === 100) {
                        const v = normalizeAmount(formatUnitsPlain(balA.raw, balA.dec), balA.dec);

                        setAmountA(v);
                        return;
                      }

                      const portion = (balA.raw * BigInt(p)) / BigInt(100);
                      const v = normalizeAmount(formatUnitsPlain(portion, balA.dec), balA.dec);
                      setAmountA(v);
                    }}
                    aria-label={p === 100 ? 'Max' : `${p}%`}
                    title={p === 100 ? 'Use full balance' : `${p}% of balance`}>
                    {p === 100 ? 'MAX' : `${p}%`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {showA && showB && (
          <div className="my-3 flex w-full items-center justify-between px-10">
            <span className="border-default mx-auto w-full border-b"></span>
            <span className="mx-3 flex h-5 w-5 items-center justify-center rounded-full bg-white/50 p-1">
              <ArrowDown
                color="black"
                size={13}
                strokeWidth={3}
              />
            </span>
            <span className="border-default mx-auto w-full border-b"></span>
          </div>
        )}

        {showB && (
          <div className="border-default rounded-lg border bg-[var(--color-card-secondary)] px-4 py-2">
            <div className="flex items-end gap-3">
              <div
                onClick={() => {
                  isTokenBWhype ? setSourceModalOpenB(true) : null;
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2B2B2B] p-1">
                <TokenIcon
                  src={tokenB?.image ?? null}
                  symbol={isTokenBWhype && useNativeForB ? 'HYPE' : tokenB?.symbol}
                  size={7}
                />
                <span className="pr-2 text-sm font-semibold text-white">
                  {isTokenBWhype && useNativeForB ? 'HYPE' : (tokenB?.symbol ?? '-')}
                </span>
                {isTokenBWhype && (
                  <ChevronDown
                    fill="#ffffffbd"
                    color="ffffffbd"
                    size={14}
                  />
                )}
              </div>

              <input
                type="number"
                placeholder="0.0"
                className={twMerge(
                  'w-full border-none bg-transparent text-right text-4xl font-medium outline-none',
                  exceedsB && amountB ? 'text-red-500' : '',
                )}
                value={amountB}
                onChange={(e) => {
                  setLastEdited('B');
                  setAmountB(e.target.value);
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between pl-2">
              <button
                type="button"
                disabled={balLoadingB}
                onClick={fillMaxB}
                className="text-muted text-[10px] font-medium disabled:opacity-50 sm:text-sm"
                title="Click to use max">
                {balLoadingB ? '…' : balanceBDisplay}
              </button>
              <div className="flex items-center justify-end gap-2 sm:mt-2">
                {[25, 50, 75, 100].map((p) => (
                  <button
                    key={p}
                    className="border-default sm:card-bg rounded-full bg-[#2B2B2B] px-2 py-1 text-[10px] font-bold sm:rounded-[4px] sm:border sm:font-semibold"
                    onClick={() => {
                      if (!balB) return;
                      setLastEdited('B');

                      if (p === 100) {
                        // exact max (no rounding)
                        const v = normalizeAmount(formatUnitsPlain(balB.raw, balB.dec), balB.dec);
                        setAmountB(v);
                        // or: fillMaxB();
                        return;
                      }

                      const portion = (balB.raw * BigInt(p)) / BigInt(100);
                      const v = normalizeAmount(formatUnitsPlain(portion, balB.dec), balB.dec);
                      setAmountB(v);
                    }}
                    aria-label={p === 100 ? 'Max' : `${p}%`}
                    title={p === 100 ? 'Use full balance' : `${p}% of balance`}>
                    {p === 100 ? 'MAX' : `${p}%`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {isTokenAWhype && (
        <AnimatePresence>
          {sourceModalOpenA && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 grid place-items-center bg-black/50 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSourceModalOpenA(false);
              }}>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-default w-[28rem] max-w-[92vw] overflow-hidden rounded-md border bg-[#0D0D0F]">
                <div className="border-default border-b px-6 py-3">
                  <h2 className="text-sm font-bold text-white uppercase">Select source</h2>
                </div>
                <div className="space-y-2 px-6 py-4">
                  <button
                    onClick={() => {
                      setUseNativeForA(false);
                      setSourceModalOpenA(false);
                    }}
                    className="flex w-full items-center justify-between rounded-md bg-[#1B1B1B] px-3 py-2 transition-colors hover:bg-[#2B2B2B]">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full">
                        <TokenIcon
                          src={null}
                          symbol={tokenA?.symbol ?? 'WHYPE'}
                        />
                      </div>
                      <p className="text-sm font-semibold text-white">{tokenA?.symbol ?? 'WHYPE'}</p>
                    </div>
                    <span className="text-xs text-white/70">
                      {modalWhypeA
                        ? `${prettyUnits(modalWhypeA.raw, modalWhypeA.dec)} ${tokenA?.symbol ?? 'WHYPE'}`
                        : '…'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setUseNativeForA(true);
                      setSourceModalOpenA(false);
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
                    <span className="text-xs text-white/70">
                      {modalHypeA ? `${prettyUnits(modalHypeA.raw, 18)} HYPE` : '…'}
                    </span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {isTokenBWhype && (
        <AnimatePresence>
          {sourceModalOpenB && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 grid place-items-center bg-black/50 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSourceModalOpenB(false);
              }}>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-default w-[28rem] max-w-[92vw] overflow-hidden rounded-md border bg-[#0D0D0F]">
                <div className="border-default border-b px-6 py-3">
                  <h2 className="text-sm font-bold text-white uppercase">Select source</h2>
                </div>
                <div className="space-y-2 px-6 py-4">
                  <button
                    onClick={() => {
                      setUseNativeForB(false);
                      setSourceModalOpenB(false);
                    }}
                    className="flex w-full items-center justify-between rounded-md bg-[#1B1B1B] px-3 py-2 transition-colors hover:bg-[#2B2B2B]">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full">
                        <TokenIcon
                          src={null}
                          symbol={tokenB?.symbol ?? 'WHYPE'}
                        />
                      </div>
                      <p className="text-sm font-semibold text-white">{tokenB?.symbol ?? 'WHYPE'}</p>
                    </div>
                    <span className="text-xs text-white/70">
                      {modalWhypeB
                        ? `${prettyUnits(modalWhypeB.raw, modalWhypeB.dec)} ${tokenB?.symbol ?? 'WHYPE'}`
                        : '…'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setUseNativeForB(true);
                      setSourceModalOpenB(false);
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
                    <span className="text-xs text-white/70">
                      {modalHypeB ? `${prettyUnits(modalHypeB.raw, 18)} HYPE` : '…'}
                    </span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <button
        onClick={handleContinue}
        disabled={continueDisabled}
        className="w-full rounded-lg bg-[#F5F5F5] py-2.5 text-sm font-semibold text-black transition-colors disabled:opacity-60 md:rounded-[4px]">
        {buttonText}
      </button>
    </div>
  );
};

export default SetPriceRange;
