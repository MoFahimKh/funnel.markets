'use client';

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  useLayoutEffect,
} from 'react';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Line,
  LineChart,
  ReferenceLine,
} from 'recharts';
import LiquidityRailTooltip, {
  LiquidityTooltipRow,
} from './liquidityRailTooltip.component';
import { resolveVerticalTooltipPlacement } from '@/utils/tooltipPlacement';

type Point = { t: number | string; y: number; l?: number; usd?: number };

type TokenBrief = { symbol?: string; image?: string | null };
type LiquidityBar = { key: number; top: number; width: number; height: number };
type HoverChartState = {
  chartX?: number;
  chartY?: number;
  isTooltipActive?: boolean;
  activePayload?: Array<{ value?: unknown; payload?: unknown }>;
};

type Props = {
  data: Point[];
  /** explicit domain from parent (use this!) */
  chartDomain?: [number, number] | null;
  minPrice: number;
  maxPrice: number;
  onChangeMin: (v: number) => void;
  onChangeMax: (v: number) => void;
  unit?: string;
  baseToken?: TokenBrief;
  quoteToken?: TokenBrief;
};

const M = { top: 18, right: 72, bottom: 26, left: 18 };

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function fmt(v: number, unit?: string) {
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  const frac =
    abs >= 1000 ? 2 : abs >= 100 ? 3 : abs >= 1 ? 4 : abs >= 0.01 ? 6 : 8;
  return `${v.toLocaleString('en-US', {
    maximumFractionDigits: frac,
    minimumFractionDigits: Math.min(2, frac),
  })}${unit ? ` ${unit}` : ''}`;
}

function fmtCompact(v: number) {
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs === 0) return '0';
  if (abs < 1000) return fmt(v);
  const units = [
    { value: 1e12, symbol: 'T' },
    { value: 1e9, symbol: 'B' },
    { value: 1e6, symbol: 'M' },
    { value: 1e3, symbol: 'K' },
  ];
  for (const u of units) {
    if (abs >= u.value) {
      const converted = v / u.value;
      return `${converted.toFixed(converted >= 100 ? 0 : converted >= 10 ? 0 : 2)}${
        u.symbol
      }`;
    }
  }
  return fmt(v);
}

function fmtPercent(pct: number) {
  if (!Number.isFinite(pct)) return '—';
  const clamped = Math.max(0, Math.min(100, pct));
  const digits = clamped >= 100 || clamped <= 0 ? 0 : clamped >= 10 ? 1 : 2;
  return `${clamped.toFixed(digits)}%`;
}

const symbolsEqual = (a?: string | null, b?: string | null) => {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
};

const PriceRangeChart: React.FC<Props> = ({
  data,
  chartDomain = null,
  minPrice,
  maxPrice,
  onChangeMin,
  onChangeMax,
  unit,
  baseToken,
  quoteToken,
}) => {
  const [dragging, setDragging] = useState<null | 'min' | 'max'>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const railAreaRef = useRef<HTMLDivElement | null>(null);

  // Measure the inner plotting area height/width so handles position correctly after mount/resizes
  const [plotH, setPlotH] = useState(0);
  const [plotW, setPlotW] = useState(0);
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const update = () => {
      setPlotH(area.clientHeight);
      setPlotW(area.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  const priceDomain = useMemo<[number, number]>(() => {
    if (chartDomain && chartDomain[0] > 0 && chartDomain[1] > chartDomain[0]) {
      return chartDomain;
    }
    if (!data?.length) return [0, 1];
    const ys = data.map((d) => Number(d.y)).filter(Number.isFinite);
    if (!ys.length) return [0, 1];
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    const pad = (hi - lo) * 0.02 || 0.01;
    return [lo - pad, hi + pad];
  }, [chartDomain, data]);

  const minP = clamp(minPrice, priceDomain[0], priceDomain[1]);
  const maxP = clamp(maxPrice, priceDomain[0], priceDomain[1]);

  const valueToY = useCallback(
    (v: number) => {
      const h = plotH;
      if (!h) return 0; // first paint; will re-render when plotH is set
      const [d0, d1] = priceDomain;
      const pct = (v - d0) / (d1 - d0);
      return h * (1 - pct); // top = max, bottom = min
    },
    [plotH, priceDomain],
  );

  const yToValue = useCallback(
    (y: number) => {
      const h = plotH || 1;
      const [d0, d1] = priceDomain;
      const pct = 1 - y / h;
      return clamp(d0 + pct * (d1 - d0), d0, d1);
    },
    [plotH, priceDomain],
  );

  const onDown = (which: 'min' | 'max') => (e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(which);
  };

  const onMove = useCallback(
    (e: MouseEvent) => {
      if (!dragging || !areaRef.current) return;
      const rect = areaRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const v = yToValue(y);
      if (dragging === 'min') onChangeMin(v);
      else onChangeMax(v);
    },
    [dragging, yToValue, onChangeMin, onChangeMax],
  );

  const onUp = useCallback(() => setDragging(null), []);

  useEffect(() => {
    if (dragging) {
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    } else {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, [dragging, onMove, onUp]);

  const liquidityBars = useMemo<LiquidityBar[]>(() => {
    if (!plotH || !data?.length) return [];
    const liquidityValues = data
      .map((d) => Number(d.l ?? 0))
      .filter((v) => Number.isFinite(v) && v > 0);
    if (!liquidityValues.length) return [];
    const maxLiquidity = Math.max(...liquidityValues);
    if (!Number.isFinite(maxLiquidity) || maxLiquidity <= 0) return [];
    const maxWidth = Math.max(8, M.right - 10);
    const minWidth = Math.min(6, maxWidth);
    const step = Math.max(1, Math.floor(data.length / 140));
    const thickness = Math.max(
      2,
      Math.min(6, plotH / Math.max(24, data.length)),
    );
    const bars: LiquidityBar[] = [];
    for (let idx = 0; idx < data.length; idx += step) {
      const entry = data[idx];
      const liquidity = Number(entry.l ?? 0);
      if (!Number.isFinite(liquidity) || liquidity <= 0) continue;
      const rawY = valueToY(Number(entry.y));
      if (!Number.isFinite(rawY)) continue;
      const y = Math.max(thickness / 2, Math.min(plotH - thickness / 2, rawY));
      const width = Math.max(
        minWidth,
        Math.min(maxWidth, (liquidity / maxLiquidity) * maxWidth),
      );
      bars.push({
        key: idx,
        top: y,
        width,
        height: thickness,
      });
    }
    return bars;
  }, [data, plotH, valueToY]);

  const buildTooltipRows = useCallback(
    (
      liquidity: number,
      liquidityUsd: number | null | undefined,
      plotY: number,
      barHeight = 4,
    ) => {
      if (!Number.isFinite(liquidity) || liquidity <= 0) return null;
      if (!Number.isFinite(plotY) || plotH <= 0) return null;

      const center = plotH / 2;
      const tolerance = Math.max(6, barHeight * 1.5);

      let weightBase = 0;
      let weightQuote = 0;

      if (Math.abs(plotY - center) <= tolerance) {
        weightBase = 0.5;
        weightQuote = 0.5;
      } else if (plotY < center) {
        weightBase = 1;
      } else {
        weightQuote = 1;
      }

      const rows: LiquidityTooltipRow[] = [];
      const clampWeight = (weight: number) =>
        Math.max(0, Math.min(1, Number.isFinite(weight) ? weight : 0));
      const baseWeight = clampWeight(weightBase);
      const quoteWeight = clampWeight(weightQuote);
      const preferUsd =
        liquidityUsd != null &&
        Number.isFinite(liquidityUsd) &&
        liquidityUsd > 0;
      const scalar = preferUsd ? Number(liquidityUsd) : liquidity;
      const formatValue = (weight: number) => {
        const amt = scalar * weight;
        if (!Number.isFinite(amt)) return '—';
        const compact = fmtCompact(amt);
        return compact.replace(/^\$/, '');
      };

      if (
        baseWeight > 0 &&
        (baseToken?.symbol || baseToken?.image)
      ) {
        rows.push({
          id: 'token-base',
          symbol: baseToken?.symbol ?? '',
          image: baseToken?.image ?? null,
          value: formatValue(baseWeight),
          percent: fmtPercent(baseWeight * 100),
        });
      }

      if (
        quoteWeight > 0 &&
        (quoteToken?.symbol || quoteToken?.image)
      ) {
        rows.push({
          id: 'token-quote',
          symbol: quoteToken?.symbol ?? '',
          image: quoteToken?.image ?? null,
          value: formatValue(quoteWeight),
          percent: fmtPercent(quoteWeight * 100),
        });
      }

      return rows.length ? rows : null;
    },
    [plotH, baseToken?.symbol, baseToken?.image, quoteToken?.symbol, quoteToken?.image],
  );

  useEffect(() => {
    if (!liquidityBars.length) {
      setLiquidityTooltip(null);
    }
  }, [liquidityBars.length]);

  const yMin = valueToY(minP);
  const yMax = valueToY(maxP);
  const top = Math.min(yMin, yMax);
  const height = Math.abs(yMin - yMax);

  const [liquidityTooltip, setLiquidityTooltip] = useState<{
    anchorY: number;
    rows: LiquidityTooltipRow[];
  } | null>(null);
  const [priceHover, setPriceHover] = useState<
    { xValue: number | string; yValue: number; chartX: number; plotY: number } | null
  >(null);
  const handleMouseMove = useCallback(
    (state: HoverChartState) => {
      if (!state || !state.isTooltipActive || !state.activePayload?.length) {
        setLiquidityTooltip(null);
        setPriceHover(null);
        return;
      }
      const payloadEntry = state.activePayload[0];
      let yValue: number | null = null;
      if (payloadEntry) {
        if (typeof payloadEntry.value === 'number') {
          yValue = payloadEntry.value;
        } else if (
          payloadEntry.payload &&
          typeof payloadEntry.payload === 'object' &&
          'y' in payloadEntry.payload &&
          typeof (payloadEntry.payload as any).y === 'number'
        ) {
          yValue = (payloadEntry.payload as any).y;
        }
      }
      if (!Number.isFinite(yValue)) {
        setLiquidityTooltip(null);
        setPriceHover(null);
        return;
      }
      const xValue =
        payloadEntry?.payload &&
        typeof payloadEntry.payload === 'object' &&
        't' in payloadEntry.payload
          ? (payloadEntry.payload as Point).t
          : (payloadEntry?.payload && typeof payloadEntry.payload === 'object' && 'x' in payloadEntry.payload
              ? (payloadEntry.payload as any).x
              : 0);
      const chartX = state.chartX ?? 0;
      const clampedX = Math.max(0, Math.min(plotW, chartX));
      const plotY = valueToY(yValue ?? 0);
      setPriceHover({
        xValue,
        yValue: Number(yValue ?? 0),
        chartX: clampedX,
        plotY,
      });

      setLiquidityTooltip(null);
    },
    [plotW, valueToY, plotH],
  );

  const handleMouseLeave = useCallback(() => {
    setLiquidityTooltip(null);
    setPriceHover(null);
  }, []);

  const handleRailMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const area = railAreaRef.current;
      if (!area || !liquidityBars.length) return;
      const rect = area.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;

      const relativeY = event.clientY - rect.top;
      const clampedY = Math.max(0, Math.min(rect.height, relativeY));

      let closest = liquidityBars[0];
      let minDelta = Math.abs(closest.top - clampedY);

      for (let i = 1; i < liquidityBars.length; i += 1) {
        const bar = liquidityBars[i];
        const delta = Math.abs(bar.top - clampedY);
        if (delta < minDelta) {
          closest = bar;
          minDelta = delta;
        }
      }

      const point = data[closest.key];
      const liquidity = Number(point?.l ?? 0);

      if (!Number.isFinite(liquidity) || liquidity <= 0) {
        setLiquidityTooltip(null);
        setPriceHover(null);
        return;
      }

      const liquidityUsd = Number(point?.usd ?? 0);
      const rowsRaw = buildTooltipRows(
        liquidity,
        Number.isFinite(liquidityUsd) ? liquidityUsd : null,
        closest.top,
        closest.height,
      );
      let rows = rowsRaw;
      if (rowsRaw?.length && quoteToken?.symbol) {
        const filtered = rowsRaw.filter((row) =>
          symbolsEqual(row.symbol, quoteToken.symbol),
        );
        if (filtered.length) {
          rows = filtered.map((row) => ({
            ...row,
            symbol: quoteToken.symbol ?? row.symbol,
            image: quoteToken.image ?? row.image ?? null,
          }));
        }
      }
      if (!rows || !rows.length) {
        setLiquidityTooltip(null);
        setPriceHover(null);
        return;
      }

      console.log('[PriceRangeChart][CustomRangeRail] tooltip rows', {
        anchorY: closest.top,
        liquidity,
        liquidityUsd,
        rows,
      });

      setPriceHover(null);
      setLiquidityTooltip({
        anchorY: M.top + Math.max(0, Math.min(plotH, closest.top)),
        rows,
      });
    },
    [
      buildTooltipRows,
      data,
      liquidityBars,
      plotH,
      quoteToken?.image,
      quoteToken?.symbol,
    ],
  );

  const handleRailMouseLeave = useCallback(() => {
    setLiquidityTooltip(null);
    setPriceHover(null);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-56 w-full rounded-md my-4 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{ background: '#0250d753' }}
      />
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={M}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <XAxis
            dataKey="t"
            tick={{ fill: '#9ca3af', fontSize: 12 }}
            stroke="#4b5563"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            hide
          />
          <YAxis
            orientation="right"
            width={M.right}
            domain={[priceDomain[0], priceDomain[1]] as any}
            tick={false}
            stroke="#4b5563"
            tickLine={false}
            axisLine={false}
          />
          {priceHover && (
            <>
              <ReferenceLine
                x={priceHover.xValue as any}
                stroke="#FFFFFF"
                strokeWidth={1}
                strokeOpacity={0.45}
              />
              <ReferenceLine
                y={priceHover.yValue}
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

      {plotH > 0 && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 5,
            top: M.top + plotH / 2,
            left: M.left,
            right: M.right,
            height: 0,
            borderTop: '1px dashed rgba(255, 255, 255, 0.45)',
          }}
        />
      )}

      {priceHover && (() => {
        const clampedPlotY = Math.max(
          0,
          Math.min(plotH, priceHover.plotY),
        );
        const anchorY = M.top + clampedPlotY;
        const containerHeight = M.top + plotH + M.bottom;
        const { top, transform } = resolveVerticalTooltipPlacement(
          anchorY,
          containerHeight > 0 ? containerHeight : anchorY + M.bottom,
          { gap: 12, approxHeight: 72 },
        );
        const clampedChartX = Math.max(0, Math.min(plotW, priceHover.chartX));
        return (
          <div
            className="pointer-events-none absolute z-30"
            style={{
              top,
              left: M.left + clampedChartX,
              transform,
            }}
          >
            <div className="rounded-lg border border-white/10 bg-[#111118]/95 px-3 py-2 text-white shadow-xl backdrop-blur">
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-semibold">
                  {fmt(priceHover.yValue, unit)}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {liquidityBars.length > 0 && (
        <div
          ref={railAreaRef}
          className="absolute right-0 z-0 pointer-events-auto"
          style={{
            top: M.top,
            bottom: M.bottom,
            width: M.right,
          }}
          onMouseMove={handleRailMouseMove}
          onMouseLeave={handleRailMouseLeave}
        >
          {liquidityBars.map((bar) => (
            <div
              key={`liq-${bar.key}`}
              className="absolute right-0 pointer-events-none"
              style={{
                top: bar.top,
                width: `${bar.width}px`,
                height: `${bar.height}px`,
                transform: 'translateY(-50%)',
                background:
                  'rgba(195, 203, 255, 0.65)',
              }}
            />
          ))}
        </div>
      )}

      {/* interactive overlay */}
      <div
        ref={areaRef}
        className="absolute pointer-events-none z-10"
        style={{ top: M.top, left: M.left, right: M.right, bottom: M.bottom }}
      >
        <div
          className="absolute w-full bg-transparent rounded-sm"
          style={{ top, height }}
        />

        <div
          className="absolute w-full"
          style={{ top: yMax, transform: 'translateY(-50%)' }}
        >
          <div
            onMouseDown={onDown('max')}
            className="h-4 w-full absolute -top-2 z-10 cursor-ns-resize pointer-events-auto flex items-center"
          >
            <div className="h-px w-full bg-white/50 relative">
              <span className="w-14 h-1 bg-[#B1B1B1] rounded-full absolute -top-1 left-1/2 -translate-y-1/2 -translate-x-1/2" />
            </div>
          </div>
          <span
            className="absolute top-1/2 -translate-y-1/2 text-xxs bg-[#1a1a1a] px-1 py-0.5 rounded text-white whitespace-nowrap z-20 font-semibold text-right"
            style={{ right: 4 }}
          >
            {fmt(maxP, unit)}
          </span>
        </div>

        <div
          className="absolute w-full"
          style={{ top: yMin, transform: 'translateY(-50%)' }}
        >
          <div
            onMouseDown={onDown('min')}
            className="h-4 w-full absolute -top-2 z-10 cursor-ns-resize pointer-events-auto flex items-center"
          >
            <div className="h-px w-full bg-white/50 relative">
              <span className="w-14 h-1 bg-[#B1B1B1] rounded-full absolute -bottom-2 left-1/2 -translate-y-1/2 -translate-x-1/2" />
            </div>
          </div>
          <span
            className="absolute top-1/2 -translate-y-1/2 text-xxs bg-[#1a1a1a] px-1 py-0.5 rounded text-white whitespace-nowrap z-20 font-semibold text-right"
            style={{ right: 4 }}
          >
            {fmt(minP, unit)}
          </span>
        </div>
      </div>
      {liquidityTooltip && (
        <LiquidityRailTooltip
          anchorY={liquidityTooltip.anchorY}
          rightOffset={M.right + 12}
          rows={liquidityTooltip.rows}
          variant="custom-range"
        />
      )}
    </div>
  );
};

export default PriceRangeChart;
