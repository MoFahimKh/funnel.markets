import { getBadgesForPool, isHip1 } from '@/utils/betBadges';
import { formatTokenValue, formatUSDOrSub } from '@/utils/formatNumbers';
import { PoolGroup } from '@/utils/pool-processing';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { TagsComponent } from '../common/tags.component';
import { TokenIcon } from '../common/tokenIcon.component';
import { PoolRow } from './poolRow.component';

export const PoolGroupContainer: React.FC<{
  group: PoolGroup;
  poolToPositionMap: Map<string, number>;
}> = ({ group, poolToPositionMap }) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const poolsToShow = showAll ? group.pools : group.pools.slice(0, 3);
  const hiddenPoolsCount = group.pools.length - poolsToShow.length;

  const representativePool = group.pools[0];

  const { maxApr, maxTvl, maxVolume } = useMemo(() => {
    if (!group.pools || group.pools.length === 0) {
      return { maxApr: 0, maxTvl: 0, maxVolume: 0 };
    }
    const maxApr = Math.max(...group.pools.map((p) => parseFloat(p.bestApr)));
    const maxTvl = Math.max(...group.pools.map((p) => p.tvlRaw));
    const maxVolume = Math.max(...group.pools.map((p) => p.volume1dRaw));
    return { maxApr, maxTvl, maxVolume };
  }, [group.pools]);

  return (
    <div className="border-default mb-2 overflow-hidden border sm:mb-0">
      <div className="flex grid-cols-11 flex-col gap-4 p-4 sm:grid sm:items-center">
        <div className="col-span-3 flex items-center gap-3">
          <div className="flex items-center -space-x-3">
            <div className="border-default flex items-center justify-center rounded-full border">
              <TokenIcon
                symbol={group.token0Symbol}
                src={null}
                size={10}
              />
            </div>
            <div className="border-default flex items-center justify-center rounded-full border">
              <TokenIcon
                symbol={group.token1Symbol}
                src={null}
                size={10}
              />
            </div>
          </div>
          <div>
            <p className="text-xl font-bold text-white sm:text-[16px]">{group.pair}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {getBadgesForPool(representativePool, group?.src).map((tag) => (
                <TagsComponent
                  key={tag}
                  tag={tag}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-row justify-around sm:hidden">
          <div className="col-span-1 flex flex-col justify-start">
            <span className="text-xs font-bold text-white/50">BEST APR</span>
            <span className="font-bold text-green-400">{group.bestApr}</span>
          </div>
          <div className="col-span-2 flex flex-col justify-start">
            <span className="text-xs font-bold text-white/50">DAILY FEES</span>
            <span className="font-bold">{formatUSDOrSub(group.dailyFeesRaw)}</span>
          </div>
          <div className="col-span-1 flex flex-col justify-start">
            <span className="text-xs font-bold text-white/50">TVL</span>
            <span className="font-bold [word-spacing:-2px]">
              ${formatTokenValue(group.tvlRaw, '$0.00', 1, 2, true)}
            </span>
          </div>
          <div className="col-span-2 flex flex-col justify-start">
            <span className="text-xs font-bold text-white/50">24H VOLUME</span>
            <span className="font-bold [word-spacing:-2px]">
              $
              {Number(group.volume1dRaw) > 1000
                ? formatTokenValue(group.volume1dRaw, '$0.00', 1, 2, true)
                : formatTokenValue(group.volume1dRaw, '$0.00', 0)}
            </span>
          </div>
        </div>
        <div className="col-span-1 hidden flex-col items-center justify-center sm:flex">
          <span className="text-xs font-semibold text-white/50">BEST APR</span>
          <span className="font-semibold text-green-400">{group.bestApr}</span>
        </div>
        <div className="col-span-2 hidden flex-col items-center justify-center sm:flex">
          <span className="text-xs font-semibold text-white/50">DAILY FEES</span>
          <span className="font-semibold">{formatUSDOrSub(group.dailyFeesRaw)}</span>
        </div>
        <div className="col-span-1 hidden flex-col items-center justify-center sm:flex">
          <span className="text-xs font-semibold text-white/50">TVL</span>
          <span className="font-semibold [word-spacing:-2px]">
            ${formatTokenValue(group.tvlRaw, '$0.00', 1, 2, true)}
          </span>
        </div>
        <div className="col-span-2 hidden flex-col items-center justify-center sm:flex">
          <span className="text-xs font-semibold text-white/50">24H VOLUME</span>
          <span className="font-semibold [word-spacing:-2px]">
            $
            {Number(group.volume1dRaw) > 1000
              ? formatTokenValue(group.volume1dRaw, '$0.00', 1, 2, true)
              : formatTokenValue(group.volume1dRaw, '$0.00', 0)}
          </span>
        </div>
        <div className="col-span-2 flex items-center justify-center gap-2 sm:justify-end">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={(e) => {
              e.stopPropagation();
              router.push(
                `/swap?${new URLSearchParams({
                  tokenA: representativePool.token0Id,
                  tokenB: representativePool.token1Id,
                  src: 'funnel',
                })}`,
              );
            }}
            className="flex w-[50%] shrink-0 items-center justify-center gap-1 rounded-md border-2 border-[#0020B0] bg-gradient-to-r from-[#000B3D] to-[#0020B0] px-3 py-1 text-sm font-bold text-white sm:w-auto">
            <img
              src="/assets/icons/swap.svg"
              alt="Swap"
              className="h-3 w-3"
            />
            Swap
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
            className="flex w-[50%] shrink-0 items-center justify-center rounded-md border-2 border-transparent bg-white px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-black sm:w-auto">
            {isOpen ? 'Hide Pools' : `Show Pools (${group.pools.length})`}
          </motion.button>
        </div>
      </div>
      {group?.src === 'main' && isHip1(representativePool) && (
        <div className="flex h-10 w-full items-center justify-center overflow-hidden bg-[#FF000433] px-3 py-2 md:h-6 md:px-0 md:py-0">
          <div className="flex items-center gap-2">
            <img
              src="/assets/icons/warning.svg"
              alt="Warning"
            />
            <span className="text-[9px] font-semibold text-[#FF0004] md:text-xs">
              This pool uses the V1 fee model. Liquidity here no longer contributes to the HIP-1 War Chest. Move
              liquidity to the updated pool to earn perpetual orderbook fee share.
            </span>
          </div>
        </div>
      )}

      {group?.src === 'new' && isHip1(representativePool) && (
        <div className="flex h-10 w-full items-center justify-center overflow-hidden bg-[#006FFF33] px-3 py-2 md:h-6 md:px-0 md:py-0">
          <div className="flex items-center gap-2">
            <img
              src="/assets/icons/flare.svg"
              alt="Flare"
            />
            <span className="text-[9px] font-semibold text-[#54C1FF] md:text-xs">
              Funnel Pools V2 — all trading fees now redirected to HIP-1 listings. LPs earn perpetual yield share from
              the HyperCore orderbook.
            </span>
          </div>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-default overflow-hidden border-t bg-[#1a1a1a]">
            <div>
              <div className="text-muted border-default hidden grid-cols-11 gap-4 border-b px-4 py-3 text-sm font-bold uppercase transition-all sm:grid">
                <p className="col-span-3 flex items-center justify-start pl-2">Pool</p>
                <p className="col-span-1 flex items-center justify-center">APR</p>
                <p className="col-span-2 flex items-center justify-center">Daily Fees</p>
                <p className="col-span-1 flex items-center justify-center">TVL</p>
                <p className="col-span-2 flex items-center justify-center">24H Volume</p>
                <p className="col-span-2 flex items-center justify-end pr-4">Action</p>
              </div>
              {poolsToShow.map((pool, index) => (
                <PoolRow
                  key={pool.poolId}
                  isHip1={isHip1(representativePool)}
                  pool={pool}
                  isBestApr={parseFloat(pool.bestApr) !== 0 && parseFloat(pool.bestApr) === maxApr}
                  isBestTvl={pool.tvlRaw !== 0 && pool.tvlRaw === maxTvl}
                  isBestVolume={pool.volume1dRaw !== 0 && pool.volume1dRaw === maxVolume}
                  matchingPositionIds={poolToPositionMap.get(pool.poolId.toLowerCase())}
                  isLast={index === poolsToShow.length - 1}
                />
              ))}
            </div>
            {hiddenPoolsCount > 0 && (
              <div className="border-default border-t py-2 text-center">
                <button
                  onClick={() => setShowAll((v) => !v)}
                  className="text-sm font-medium tracking-wide text-white/50 transition-colors hover:text-white">
                  See More ({hiddenPoolsCount})
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
