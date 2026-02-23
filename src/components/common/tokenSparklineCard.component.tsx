'use client';

import { formatAddressShort } from '@/helper/tokenHelper';
import { formatTokenValue } from '@/utils/formatNumbers';
import { ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, TooltipProps, YAxis } from 'recharts';
import { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { twMerge } from 'tailwind-merge';
import { TokenIcon } from './tokenIcon.component';

export type TokenSparklinePoint = {
  time: number;
  value: number;
};

export interface TokenSparklineCardTokenMeta {
  symbol?: string;
  name?: string;
  address?: string;
  image?: string | null;
}

export interface TokenSparklineCardProps {
  token?: TokenSparklineCardTokenMeta | null;
  priceUsd?: number | null;
  changePct?: number | null;
  points?: TokenSparklinePoint[];
  isLoading?: boolean;
  className?: string;
  emptyMessage?: string;
  detailsHref?: string | null;
  poolSrc?: string | null;
}

const LoadingState = () => (
  <div className="main-bg border-default flex flex-col gap-2 rounded-xl border px-4 py-3">
    <div className="flex items-center gap-3">
      <div className="size-10 shrink-0 animate-pulse rounded-full bg-white/10" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-16 animate-pulse rounded bg-white/10" />
        <div className="h-3 w-12 animate-pulse rounded bg-white/10" />
      </div>
      <div className="space-y-2 text-right">
        <div className="h-4 w-20 animate-pulse rounded bg-white/10" />
        <div className="h-3 w-14 animate-pulse rounded bg-white/10" />
      </div>
    </div>
    <div className="h-13 w-full animate-pulse rounded-lg bg-white/5" />
    <div className="h-3 w-20 animate-pulse rounded bg-white/10" />
  </div>
);

const ChartTooltip = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0];
  if (!point || typeof point.value !== 'number') return null;
  const value = Number(point.value);
  if (!Number.isFinite(value)) return null;
  const decimals = Math.abs(value) >= 1 ? 2 : 4;
  const formatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const prefix = value < 0 ? '-$' : '$';
  return (
    <div className="border-default rounded-md border bg-black px-1.5 py-1 text-xs font-semibold tracking-wider text-white brightness-125">
      {`${prefix}${formatted}`}
    </div>
  );
};

export const TokenSparklineCard: React.FC<TokenSparklineCardProps> = ({
  token,
  priceUsd,
  changePct,
  points,
  isLoading,
  className,
  emptyMessage = 'No data',
  detailsHref,
  poolSrc,
}) => {
  const router = useRouter();
  const sanitizedPoints = useMemo(() => {
    if (!points?.length) return [];
    return points
      .filter(
        (p): p is TokenSparklinePoint =>
          typeof p?.value === 'number' && Number.isFinite(p.value) && !Number.isNaN(p.value),
      )
      .map((p) => ({
        time: p.time,
        value: Number(p.value),
      }));
  }, [points]);

  const trendUp = (changePct ?? 0) >= 0;
  const strokeColor = trendUp ? '#00FF26' : '#FF375F';

  const chartDomain = useMemo<[number, number] | undefined>(() => {
    if (!sanitizedPoints.length) return undefined;
    let min = sanitizedPoints[0].value;
    let max = sanitizedPoints[0].value;
    for (let i = 1; i < sanitizedPoints.length; i += 1) {
      const value = sanitizedPoints[i].value;
      if (value < min) min = value;
      if (value > max) max = value;
    }

    if (!Number.isFinite(min) || !Number.isFinite(max)) return undefined;
    if (min === max) {
      const padding = Math.abs(min) * 0.01 || 0.01;
      return [min - padding, max + padding];
    }

    const range = max - min;
    const padding = range * 0.1;
    return [min - padding, max + padding];
  }, [sanitizedPoints]);

  const priceLabel = useMemo(() => {
    if (priceUsd == null || Number.isNaN(priceUsd)) return '—';
    const precision = Math.abs(priceUsd) < 1 ? 4 : 2;
    const formatted = formatTokenValue(priceUsd, '0', precision, Math.max(precision, 3), true);
    return `$${formatted}`;
  }, [priceUsd]);

  const changeLabel = useMemo(() => {
    if (changePct == null || Number.isNaN(changePct)) return '—';
    const formatted = formatTokenValue(Math.abs(changePct), '0', 2, 3, true);
    return `${changePct >= 0 ? '+' : '-'}${formatted}%`;
  }, [changePct]);

  const addressDisplay = useMemo(() => {
    if (!token?.address || !token.address.startsWith('0x')) return null;
    return formatAddressShort(token.address, 5);
  }, [token?.address]);

  const handleOpenDetails = useCallback(() => {
    if (!detailsHref) return;
    try {
      if (poolSrc) {
        localStorage.setItem('ACTIVE_POOL_SRC', poolSrc);
      }
    } catch {
      // ignore storage errors (private mode, etc.)
    }
    router.push(detailsHref);
  }, [detailsHref, poolSrc]);

  const hasDetails = Boolean(detailsHref);
  const isHypeToken = typeof token?.symbol === 'string' && token.symbol.trim().toUpperCase() === 'HYPE';
  const showDetailsButton = Boolean(detailsHref) && !isHypeToken;
  const showPlaceholderIcon = !detailsHref && !isHypeToken;

  if (isLoading) return <LoadingState />;

  return (
    <div
      onClick={handleOpenDetails}
      className={twMerge('main-bg border-default flex cursor-pointer flex-col rounded-xl border px-3 py-3', className)}
      style={{
        background: '#0D0D0F',
      }}>
      <div className="mb-2 flex items-start gap-2">
        <TokenIcon
          symbol={token?.symbol}
          src={null}
        />
        <div className="flex flex-1 flex-col items-start justify-center">
          <span className="text-sm font-bold tracking-wide text-white">{token?.symbol ?? token?.name ?? '—'}</span>
          <div className="text-muted text-xs font-semibold tracking-wide">{addressDisplay ?? token?.name ?? ''}</div>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold tracking-wide text-white">{priceLabel}</div>
          <div
            className={twMerge('text-xs font-semibold tracking-wide', trendUp ? 'text-[#00FF26]' : 'text-[#FF375F]')}>
            {changeLabel}
          </div>
        </div>
      </div>
      <div className="mb-1 h-13 rounded-lg bg-transparent">
        {sanitizedPoints.length > 1 ? (
          <ResponsiveContainer
            width="100%"
            height="100%">
            <AreaChart data={sanitizedPoints}>
              <YAxis
                domain={chartDomain}
                hide
                padding={{ top: 0, bottom: 0 }}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={false}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2}
                fill="none"
                dot={false}
                activeDot={{ r: 3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg text-xs text-white/40 capitalize">
            {emptyMessage}
          </div>
        )}
      </div>
      <button
        onClick={handleOpenDetails}
        className="flex items-center gap-1 text-left text-xs font-semibold text-white/60 transition-all duration-200 hover:text-white">
        Open Page
        <ArrowUpRight
          size={12}
          strokeWidth={2}
          className="relative top-[1px]"
        />
      </button>
    </div>
  );
};

export default TokenSparklineCard;
