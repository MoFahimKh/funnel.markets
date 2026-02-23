'use client';

import React from 'react';

import { TokenIcon } from '@/components/common/tokenIcon.component';

export type LiquidityTooltipRow = {
  id: string;
  symbol?: string;
  image?: string | null;
  value: string;
  percent: string;
};

type LiquidityRailTooltipProps = {
  anchorY: number;
  rightOffset: number;
  rows: LiquidityTooltipRow[];
  variant?: 'default' | 'custom-range';
};

const LiquidityRailTooltip: React.FC<LiquidityRailTooltipProps> = ({
  anchorY,
  rightOffset,
  rows,
  variant = 'default',
}) => {
  if (!rows.length) return null;

  return (
    <div
      className="absolute z-20 pointer-events-none"
      style={{
        top: anchorY,
        right: rightOffset,
        transform: 'translateY(-50%)',
      }}
    >
      <div className="min-w-[176px] rounded-2xl border border-white/10 bg-[#111118]/95 px-3 py-2.5 text-white shadow-xl backdrop-blur">
        {rows.map((row, idx) => {
          const key = row.id ?? `${row.symbol ?? 'token'}-${idx}`;
          if (variant === 'custom-range') {
            return (
              <div
                key={key}
                className={`flex items-center gap-2 text-xs font-semibold ${
                  idx > 0 ? 'mt-1.5' : ''
                }`}
              >
                <span className="text-white/70">liq:</span>
                <span className="text-white">{row.value}</span>
                <TokenIcon
                  src={row.image ?? null}
                  symbol={row.symbol ?? ''}
                  size={4}
                  className="size-5 rounded-full"
                />
                <span>{row.symbol ?? '—'}</span>
                <span className="ml-auto rounded-full bg-white/12 px-2 py-[2px] text-[10px] font-semibold text-white/80">
                  {row.percent}
                </span>
              </div>
            );
          }
          return (
            <div
              key={key}
              className={`flex items-center gap-2 text-xs font-semibold ${
                idx > 0 ? 'mt-1.5' : ''
              }`}
            >
              <span className="flex items-center gap-2">
                <TokenIcon
                  src={row.image ?? null}
                  symbol={row.symbol ?? ''}
                  size={4}
                  className="size-5 rounded-full"
                />
                <span>{row.symbol ?? '—'}</span>
              </span>
              <span className="ml-auto flex items-center gap-2 text-[12px] font-semibold">
                <span>{row.value}</span>
                <span className="rounded-full bg-white/12 px-2 py-[2px] text-[10px] font-semibold text-white/80">
                  {row.percent}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LiquidityRailTooltip;
