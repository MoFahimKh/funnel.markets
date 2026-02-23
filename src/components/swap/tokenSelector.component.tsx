import React, { useEffect, useRef, useState } from 'react';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { ChevronDown } from 'lucide-react';
import { formatPriceWithSubscriptNew } from '@/utils/formatNumbers';
import { twMerge } from 'tailwind-merge';
import { InlineShimmer } from '../common/loadingSkeletons/inlineShimmer';
import { motion } from 'framer-motion';

type SelectorToken = {
  symbol?: string;
  name?: string;
  image?: string | null;
  address?: `0x${string}` | string | undefined;
  decimals?: number;
};

type Props = {
  selectedToken: SelectorToken;
  amount: string;
  onAmountChange: (v: string) => void;
  onSelectToken: () => void;
  readOnly?: boolean;
  showSelectWhenEmpty?: boolean;
  placeholder?: string;
  balanceText?: string;
  onMax?: () => void;
  maxEnabled?: boolean;
  isReceiver?: boolean;
  showUsd?: boolean;
  usdValue?: number | null;
  pctChange?: number | null;
  error?: string;
  isQuoting?: boolean;
  quoteRefreshTimer?: number | null;
  quoteRefreshInterval?: number;
};

function fmtUSD(n?: number | null) {
  if (!Number.isFinite(n as number) || (n as number) <= 0) return '$0.00';
  if ((n as number) < 0.01) return '<$0.01';
  return `$${(n as number).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })}`;
}

const ProgressBorder: React.FC<{
  hostRef: React.RefObject<HTMLDivElement | null>;
  strokeWidth?: number;
  active: boolean;
  durationMs: number;
  startKey: number;
}> = ({ hostRef, strokeWidth = 2, active, durationMs, startKey }) => {
  const [size, setSize] = useState({ w: 0, h: 0, r: 12 });
  const rectRef = useRef<SVGRectElement>(null);
  const [length, setLength] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!hostRef.current) return;

    const read = () => {
      const el = hostRef.current;
      if (!el) return;

      const width = el.offsetWidth;
      const height = el.offsetHeight;

      if (width === 0 || height === 0) return;

      const cs = getComputedStyle(el);
      const r = parseFloat(cs.borderTopLeftRadius || '12') || 12;

      setSize((prev) => {
        if (prev.w === width && prev.h === height && prev.r === r) {
          return prev;
        }
        return { w: width, h: height, r: Math.max(0, r) };
      });
    };

    const ro = new ResizeObserver(read);
    ro.observe(hostRef.current);
    read();
    return () => ro.disconnect();
  }, [hostRef]);

  useEffect(() => {
    if (rectRef.current) {
      try {
        setLength(rectRef.current.getTotalLength());
      } catch {
        setLength(0);
      }
    }
  }, [size.w, size.h, size.r, strokeWidth]);

  useEffect(() => {
    const el = rectRef.current;
    if (!el) return;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (!active || durationMs <= 0 || length <= 0) {
      el.style.strokeDashoffset = length.toString();
      return;
    }

    startRef.current = performance.now();

    const tick = () => {
      const now = performance.now();
      const t = Math.min(1, (now - startRef.current) / durationMs);
      const dashOffset = (1 - t) * length;

      el.style.strokeDashoffset = dashOffset.toString();

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [active, durationMs, startKey, length]);

  const pad = 0;
  const dashArray = length || 1;
  const visible = active && size.w > 0 && size.h > 0;

  return (
    <svg
      className="pointer-events-none absolute inset-0"
      width={size.w}
      height={size.h}
      viewBox={`0 0 ${size.w} ${size.h}`}
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.2s' }}
    >
      <rect
        x={pad}
        y={pad}
        width={Math.max(0, size.w - strokeWidth)}
        height={Math.max(0, size.h - strokeWidth)}
        rx={Math.max(0, size.r - pad)}
        ry={Math.max(0, size.r - pad)}
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={strokeWidth}
      />

      <rect
        ref={rectRef}
        x={pad}
        y={pad}
        width={Math.max(0, size.w - strokeWidth)}
        height={Math.max(0, size.h - strokeWidth)}
        rx={Math.max(0, size.r - pad)}
        ry={Math.max(0, size.r - pad)}
        fill="none"
        stroke="white"
        strokeOpacity={0.9}
        strokeWidth={strokeWidth}
        strokeDasharray={dashArray}
        strokeDashoffset={dashArray}
        shapeRendering="geometricPrecision"
      />
    </svg>
  );
};

export const TokenSelector: React.FC<Props> = ({
  selectedToken,
  amount,
  onAmountChange,
  onSelectToken,
  readOnly = false,
  showSelectWhenEmpty = false,
  placeholder = '0.0',
  balanceText = '0.00',
  onMax,
  maxEnabled = false,
  isReceiver = false,
  showUsd = false,
  usdValue = null,
  pctChange = null,
  error = undefined,
  isQuoting = false,
  quoteRefreshTimer = null,
  quoteRefreshInterval = 0,
}) => {
  const displaySymbol =
    showSelectWhenEmpty && !selectedToken?.address
      ? 'Select token'
      : selectedToken?.symbol ?? '-';

  const hasToken = Boolean(selectedToken?.address);
  const balanceDisplay = hasToken
    ? formatPriceWithSubscriptNew(balanceText, '0.00')
    : '0.00';

  const pctClass =
    pctChange == null
      ? ''
      : pctChange > 0
      ? 'text-[#00FF26]'
      : pctChange < 0
      ? 'text-[#FF3B3B]'
      : 'text-white/70';

  const [startKey, setStartKey] = useState(0);
  const lastTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      hasToken &&
      isReceiver &&
      !isQuoting &&
      quoteRefreshInterval > 0 &&
      quoteRefreshTimer !== null &&
      quoteRefreshTimer === quoteRefreshInterval &&
      lastTimerRef.current !== quoteRefreshTimer
    ) {
      setStartKey((k) => k + 1);
    }
    lastTimerRef.current = quoteRefreshTimer ?? null;
  }, [
    isReceiver,
    isQuoting,
    quoteRefreshTimer,
    quoteRefreshInterval,
    hasToken,
  ]);

  const durationMs = (quoteRefreshInterval || 0) * 1000;
  const ringActive =
    hasToken &&
    isReceiver &&
    !isQuoting &&
    !!quoteRefreshInterval &&
    quoteRefreshTimer !== null &&
    quoteRefreshTimer > 0 &&
    Number(amount) > 0;

  const hostRef = useRef<HTMLDivElement>(null);

  return (
    <motion.div
      ref={hostRef}
      className={twMerge(
        'relative border-default w-full rounded-xl border bg-[#1F1F1F] px-3 py-4 transition-all overflow-hidden',
        error ? 'border-red-500/60 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : '',
      )}
    >
      <ProgressBorder
        hostRef={hostRef}
        active={ringActive}
        durationMs={durationMs}
        startKey={startKey}
        strokeWidth={2}
      />

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onSelectToken}
          className="relative z-10 flex w-fit items-center gap-2 rounded-3xl bg-[#2B2B2B] py-1.5 pr-3 pl-2 transition-colors hover:bg-[#3B3B3B]"
        >
          {selectedToken?.decimals && (
            <TokenIcon
              src={null}
              symbol={selectedToken?.symbol ?? '-'}
              size={8}
            />
          )}
          <span className="max-w-[7rem] truncate text-sm font-semibold text-white lg:text-base">
            {displaySymbol}
          </span>
          <ChevronDown
            fill="#ffffffbd"
            color="ffffffbd"
            className="-mr-1"
            size={14}
          />
        </button>

        {isQuoting ? (
          <InlineShimmer className="h-8 w-28 md:w-48" />
        ) : (
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={amount}
            disabled={readOnly}
            onChange={(e) => {
              const val = e.target.value;
              if (readOnly) return;
              if (val === '' || Number(val) < 0) {
                onAmountChange('');
                return;
              }
              onAmountChange(val);
            }}
            onKeyDown={(e) => {
              if (e.key === '-' || e.key === 'e') e.preventDefault();
            }}
            readOnly={readOnly}
            placeholder={placeholder}
            className={twMerge(
              'relative z-10 w-full border-none bg-transparent text-right text-3xl font-medium outline-none md:text-4xl text-white',
              readOnly && 'cursor-not-allowed opacity-80',
              !hasToken && 'pointer-events-none',
              error && 'text-red-400',
            )}
          />
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <div className="mt-4 flex items-center gap-2 px-1">
          <span className="text-muted text-xs font-medium md:text-sm">
            Balance: {balanceDisplay}
          </span>
          <button
            type="button"
            onClick={onMax}
            disabled={!maxEnabled}
            className={twMerge(
              'rounded-default px-2 py-0.5 text-xs font-semibold',
              maxEnabled
                ? 'bg-[#2B2B2B] hover:bg-[#3B3B3B]'
                : 'cursor-not-allowed bg-[#2B2B2B] opacity-50',
            )}
          >
            MAX
          </button>
        </div>

        {error ? (
          <div className="mt-2 text-xs text-red-400 animate-pulse">{error}</div>
        ) : (
          showUsd &&
          (isQuoting ? (
            <InlineShimmer className="h-4 w-20 md:w-28" />
          ) : (
            <span className="mt-4 text-xs md:text-sm">
              {fmtUSD(usdValue)}{' '}
              {isReceiver && pctChange != null && (
                <span className={twMerge('text-xs', pctClass)}>
                  ({pctChange > 0 ? '+' : ''}
                  {pctChange.toFixed(2)}%)
                </span>
              )}
            </span>
          ))
        )}
      </div>
    </motion.div>
  );
};
