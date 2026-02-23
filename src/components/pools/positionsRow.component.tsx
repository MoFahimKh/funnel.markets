'use client';

import { Position } from '@/app/(pages)/pools/page';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { isHip1 } from '@/utils/betBadges';
import { RefreshCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useMemo } from 'react';
import { FeeTier } from '../common/feeTier.component';

const cleanString = (str: any) => {
  return str.split('-').pop();
};

export const PositionsList: React.FC<{ positions: Position[] }> = ({ positions }) => {
  return (
    <div className="mt-4 space-y-4">
      {positions.map((p) => (
        <PositionRow
          key={p.id}
          p={p}
        />
      ))}
    </div>
  );
};

const PositionRow: React.FC<{ p: Position }> = ({ p }) => {
  const router = useRouter();

  const routePath = useMemo(() => {
    if (p.src === 'new') {
      return `/pools/${cleanString(p.id)}?src=funnel`;
    }
    return `/pools/${cleanString(p.id)}`;
  }, [p.id, p.src]);

  return (
    <div className="border-default overflow-hidden rounded-2xl border">
      {/* Card */}
      <div className="px-5 py-4 transition-colors hover:border-gray-600 sm:bg-[var(--color-card-secondary)]">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex w-full flex-wrap items-start gap-4 sm:flex-1">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex -space-x-4 sm:-space-x-3">
                  <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full sm:h-9 sm:w-9">
                    <TokenIcon
                      src={p.token0Image ?? null}
                      symbol={p.token0Symbol}
                    />
                  </div>
                  <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full sm:h-9 sm:w-9">
                    <TokenIcon
                      src={p.token1Image ?? null}
                      symbol={p.token1Symbol}
                    />
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="flex w-full flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white sm:text-base">{p.pair}</span>
                    <div className="ml-auto flex items-center gap-2 sm:ml-0">
                      <FeeTier fee={Number(p.feeTier)} />
                    </div>
                  </div>
                  <div className="text-sm font-semibold sm:mt-0.5 sm:text-[12px]">
                    <span
                      style={{
                        color: p.status === 'CLOSED' ? '#9CA3AF' : p.status === 'IN RANGE' ? '#00FF26' : '#FF3B3B',
                      }}>
                      {p.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex w-full items-start gap-3 text-[10px] leading-tight sm:hidden">
              <div className="flex min-w-[56px] flex-[0.9] flex-col gap-1">
                <span className="font-semibold text-white">{p.positionValue}</span>
                <span className="text-muted font-semibold tracking-[0.08em] uppercase">POSITION</span>
              </div>
              <div className="flex min-w-[56px] flex-[0.9] flex-col gap-1">
                <span className="font-semibold">{p.fees}</span>
                <span className="text-muted font-semibold tracking-[0.08em] uppercase">FEES</span>
              </div>
              <div className="flex min-w-[52px] flex-[0.8] flex-col gap-1">
                <span className="font-semibold">{p.apr}</span>
                <span className="text-muted font-semibold tracking-[0.08em] uppercase">APR</span>
              </div>
              <div className="flex min-w-[150px] flex-[1.4] flex-col gap-1">
                <div className="flex gap-2">
                  <span className="text-muted font-semibold tracking-[0.08em] uppercase">MIN</span>
                  <span className="text-right font-semibold whitespace-nowrap text-white">{p.min}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-muted font-semibold tracking-[0.08em] uppercase">MAX</span>
                  <span className="text-right font-semibold whitespace-nowrap text-white">{p.max}</span>
                </div>
              </div>
            </div>

            <div className="mt-2 flex w-full flex-row justify-between gap-3 sm:mt-0 sm:w-auto sm:flex-none sm:justify-end">
              <button
                className="main-bg border-default flex items-center gap-2 rounded border px-5 py-2 text-sm font-semibold sm:rounded sm:px-4 sm:py-1.5 sm:text-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  const params = new URLSearchParams();
                  if (p.token0Id) params.set('tokenA', p.token0Id);
                  if (p.token1Id) params.set('tokenB', p.token1Id);
                  params.set('src', 'funnel');
                  router.push(`/swap?${params}`);
                }}>
                <RefreshCcw size={14} /> Swap
              </button>
              <button
                className="w-full rounded bg-white px-5 py-2 text-sm font-semibold text-black sm:w-auto sm:px-4 sm:py-1.5 sm:text-xs"
                onClick={() => router.push(routePath)}>
                Manage Liquidity
              </button>
            </div>
          </div>

          <div className="hidden flex-1 items-center justify-between sm:flex">
            <div>
              <div className="text-sm font-semibold text-white">{p.positionValue}</div>
              <div className="text-muted text-[11px] font-semibold">POSITION</div>
            </div>
            <div>
              <div className="text-sm font-semibold">{p.fees}</div>
              <div className="text-muted text-[11px] font-semibold">FEES</div>
            </div>
            <div>
              <div className="text-sm font-semibold">{p.apr}</div>
              <div className="text-muted text-[11px] font-semibold">APR</div>
            </div>
            <div className="space-y-1 text-right text-xs">
              <div className="text-muted font-semibold">
                MIN <span className="ml-1 font-semibold text-white">{p.min}</span>
              </div>
              <div className="text-muted font-semibold">
                MAX <span className="ml-1 font-semibold text-white">{p.max}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {p?.src === undefined &&
        isHip1({
          token0Symbol: p.token0Symbol ?? '',
          token1Symbol: p.token1Symbol ?? '',
        }) && (
          <div className="flex h-10 w-full items-center justify-center border-t border-white/10 bg-[#FF000433] px-3 py-2 md:h-10 md:px-2 md:py-0">
            <div className="flex items-center gap-2">
              <img
                src="/assets/icons/warning.svg"
                alt="Warning"
              />
              <span className="text-[9px] font-semibold text-[#FF0004] md:text-[11px]">
                This pool uses the V1 fee model. Liquidity here no longer contributes to the HIP-1 War Chest. Move
                liquidity to the updated pool to earn perpetual orderbook fee share.
              </span>
            </div>
          </div>
        )}
      {p?.src !== undefined &&
        isHip1({
          token0Symbol: p.token0Symbol ?? '',
          token1Symbol: p.token1Symbol ?? '',
        }) && (
          <div className="flex h-10 w-full items-center justify-center border-t border-white/10 bg-[#006FFF33] px-3 py-2 md:h-10 md:px-2 md:py-0">
            <div className="flex items-center gap-2">
              <img
                src="/assets/icons/flare.svg"
                alt="Flare"
              />
              <span className="text-[9px] font-semibold text-[#54C1FF] md:text-[11px]">
                Funnel Pools V2 — all trading fees now redirected to HIP-1 listings. LPs earn perpetual yield share from
                the HyperCore orderbook.
              </span>
            </div>
          </div>
        )}
    </div>
  );
};
