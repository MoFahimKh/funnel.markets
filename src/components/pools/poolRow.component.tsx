'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChartNoAxesCombined, Triangle, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTokenValue, formatUSDOrSub } from '@/utils/formatNumbers';
import { FeeTier } from '../common/feeTier.component';
import { TagsComponent } from '../common/tags.component';
import { TokenIcon } from '../common/tokenIcon.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { PoolDetailsModal } from './poolDetails.component';

export interface Pool {
  token0Symbol: string;
  token1Symbol: string;
  pair: string;
  feeTierBps: number;
  bestApr: string;
  dailyFeesRaw: number;
  tvlRaw: number;
  volume1dRaw: number;
  volume1dDeltaRaw: number;
  trend: 'up' | 'down';
  token0Id: string;
  token1Id: string;
  poolId: string;
  src?: string;
}

interface PoolRowProps {
  pool: Pool;
  isBestApr: boolean;
  isBestTvl: boolean;
  isBestVolume: boolean;
  matchingPositionIds?: number;
  isLast: boolean;
  isHip1?: boolean;
}

export const PoolRow: React.FC<PoolRowProps> = ({
  pool,
  isBestApr,
  isBestTvl,
  isBestVolume,
  matchingPositionIds,
  isLast,
  isHip1,
}) => {
  const [poolDetails, setPoolDetails] = useState<Pool | null>(null);
  const router = useRouter();

  return (
    <>
      <div
        className={`flex flex-col sm:grid grid-cols-11 gap-4 px-4 py-3 mb-1 ${
          !isLast ? 'border-b border-default' : ''
        }`}
      >
        <div className="col-span-3 flex items-center gap-3">
          <div className="flex items-center -space-x-3">
            <div className="rounded-full flex items-center justify-center">
              <TokenIcon symbol={pool.token0Symbol} src={null} size={9} />
            </div>
            <div className="rounded-full flex items-center justify-center">
              <TokenIcon symbol={pool.token1Symbol} src={null} size={9} />
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center gap-2">
              <p className="font-semibold text-white">{pool.pair}</p>
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setPoolDetails(pool)}
                aria-label="View Pool Chart"
                title="View Pool Chart"
                className="bg-[#2B2B2B] w-5 h-5 flex items-center justify-center rounded-md hover:bg-white/10 p-1 cursor-pointer"
              >
                <ChartNoAxesCombined className="text-white/50" />
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                aria-label="Copy Pool Address"
                title="Copy Pool Address"
                className="bg-[#2B2B2B] w-5 h-5 flex items-center justify-center rounded-md hover:bg-white/10 p-1"
              >
                <CopyWithFeedback
                  textToCopy={pool.poolId}
                  successMessage="Pool address copied!"
                />
              </motion.div>
              <FeeTier fee={pool.feeTierBps / 10000} />
            </div>
            <div className="flex flex-wrap gap-2">
              {isBestApr && <TagsComponent tag="BEST APR" />}
              {isBestVolume && <TagsComponent tag="BEST VOLUME" />}
              {isBestTvl && <TagsComponent tag="BEST TVL" />}
            </div>
          </div>
        </div>

        <div className="flex sm:hidden flex-row justify-between items-center">
          <div className="col-span-1 flex flex-col items-start justify-start">
            <span className="text-[#727272] text-xs font-bold uppercase">
              APR
            </span>
            <span className="font-semibold text-sm">{pool.bestApr}</span>
          </div>

          <div className="col-span-2 flex flex-col items-start justify-start">
            <span className="text-[#727272] text-xs font-bold uppercase">
              Daily fees
            </span>
            <span className="font-semibold text-sm">
              {formatUSDOrSub(pool.dailyFeesRaw)}
            </span>
          </div>

          <div className="col-span-1 flex flex-col items-start justify-start">
            <span className="text-[#727272] text-xs font-bold uppercase">
              TVL
            </span>
            <span className="font-semibold [word-spacing:-2px] text-sm">
              ${formatTokenValue(pool.tvlRaw, '$0.00', 1, 2, true)}
            </span>
          </div>

          <div className="col-span-2 flex flex-col items-start justify-start">
            <span className="text-[#727272] text-xs font-bold uppercase">
              24h volume
            </span>
            <div className="flex items-center gap-1">
              <span className="font-semibold [word-spacing:-2px] text-sm">
                $
                {Number(pool.volume1dRaw) > 1000
                  ? formatTokenValue(
                      Math.abs(pool.volume1dRaw),
                      '$0.00',
                      1,
                      2,
                      true,
                    )
                  : formatTokenValue(Math.abs(pool.volume1dRaw), '$0.00', 0)}
              </span>
              <Triangle
                className={`${
                  pool.trend === 'down'
                    ? 'rotate-180 text-red-500'
                    : 'text-green-500'
                }`}
                fill={pool.trend === 'down' ? 'currentColor' : 'currentColor'}
                size={8}
              />
            </div>
          </div>
        </div>

        <div className="hidden col-span-1 sm:flex flex-col items-center justify-center">
          <span className="font-semibold">{pool.bestApr}</span>
        </div>

        <div className="hidden col-span-2 sm:flex flex-col items-center justify-center">
          <span className="font-semibold">
            {formatUSDOrSub(pool.dailyFeesRaw)}
          </span>
        </div>

        <div className="hidden col-span-1 sm:flex flex-col items-center justify-center">
          <span className="font-semibold [word-spacing:-2px]">
            ${formatTokenValue(pool.tvlRaw, '$0.00', 1, 2, true)}
          </span>
        </div>

        <div className="hidden col-span-2 sm:flex flex-col items-center justify-center">
          <div className="flex items-center gap-1">
            <span className="font-semibold [word-spacing:-2px]">
              $
              {Number(pool.volume1dRaw) > 1000
                ? formatTokenValue(
                    Math.abs(pool.volume1dRaw),
                    '$0.00',
                    1,
                    2,
                    true,
                  )
                : formatTokenValue(Math.abs(pool.volume1dRaw), '$0.00', 0)}
            </span>
            <Triangle
              className={`${
                pool.trend === 'down'
                  ? 'rotate-180 text-red-500'
                  : 'text-green-500'
              }`}
              fill={pool.trend === 'down' ? 'currentColor' : 'currentColor'}
              size={8}
            />
          </div>
        </div>

        <div className="col-span-2 flex w-full gap-2 items-stretch justify-center sm:w-auto sm:justify-end sm:items-center">
          {matchingPositionIds && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label="View Position"
              title="View Position"
              onClick={() => router.push(`/pools`)}
              className="px-3 py-1 bg-white text-black rounded-md text-[13px] font-semibold border-2 border-transparent whitespace-nowrap w-full sm:w-auto flex-1 sm:flex-none text-center"
            >
              View Positions{' '}
              {matchingPositionIds > 0 ? `(${matchingPositionIds})` : ''}
            </motion.button>
          )}
          {isHip1 && pool.src !== 'new' ? (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label="Manage Liquidity"
              title="Manage Liquidity"
              onClick={() => {
                router.push(`/pools`);
              }}
              className="px-3 py-1 bg-[#2B2B2B] w-full sm:w-auto flex-1 sm:flex-none rounded-md text-[13px] font-semibold text-white border-2 border-transparent whitespace-nowrap text-center"
            >
              Manage Liquidity
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label="Add Liquidity"
              title="Add Liquidity"
              onClick={() => {
                const query = new URLSearchParams({
                  tokenA: pool.token0Id,
                  tokenB: pool.token1Id,
                  fee: String(pool.feeTierBps),
                  poolId: pool.poolId,
                  // keep your existing src mapping for add flow
                  src: pool.src === 'new' ? 'funnel-hip' : 'funnel',
                }).toString();
                router.push(`/pools/new?${query}`);
              }}
              className="px-3 py-1 bg-[#2B2B2B] w-full sm:w-auto flex-1 sm:flex-none rounded-md text-[13px] font-semibold text-white border-2 border-transparent whitespace-nowrap text-center"
            >
              Add Liquidity
            </motion.button>
          )}
        </div>
      </div>
      <AnimatePresence>
        {poolDetails && (
          <PoolDetailsModal
            pool={poolDetails}
            onClose={() => setPoolDetails(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
};
