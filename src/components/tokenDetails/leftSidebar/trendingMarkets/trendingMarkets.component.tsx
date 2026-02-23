'use client';
import { ComponentLoader } from '@/components/common/loader.component';
import { useTrendingData } from '@/hooks/useTrendingData';
import { TIMEFRAMES_WATCHLIST } from '@/types/watchlist.types';
import { useState } from 'react';
import { twMerge } from 'tailwind-merge';
import TokenCards from '../tokenCards.component';

interface TrendingMarketsProps {
  trendSourceType: 'v2' | 'v3';
}

export const TrendingMarkets: React.FC<TrendingMarketsProps> = ({ trendSourceType }) => {
  const [selectedFilter] = useState<'Trending'>('Trending');
  const { loading, error, tokens, selectedTimeFrame, setSelectedTimeFrame } = useTrendingData(trendSourceType);

  const renderContent = () => {
    if (trendSourceType !== 'v3') {
      return <div className="text-muted py-4 text-center text-xs">Pools are only available on V3.</div>;
    }
    if (loading) {
      return (
        <ComponentLoader
          width={100}
          height={100}
        />
      );
    }
    if (error) {
      return <div className="py-4 text-center text-xs text-red-400">Error loading trending data: {error.message}</div>;
    }
    if (!loading && tokens.length === 0) {
      return (
        <div className="text-muted flex h-full items-center justify-center py-4 text-center text-xs uppercase">
          No trending pools found.
        </div>
      );
    }
    return <TokenCards tokens={tokens} />;
  };

  return (
    <div className="flex min-h-0 w-full flex-col overflow-hidden">
      <div className="card-bg border-default flex items-center gap-2 border-t border-b px-2 py-2">
        <button
          className={twMerge(
            'rounded-default cursor-pointer px-3 py-2 text-xs font-medium uppercase outline-none',
            'bg-[#022d9299] font-bold text-white',
          )}>
          Trending
        </button>
      </div>

      {selectedFilter === 'Trending' && (
        <div className="grid grid-cols-4">
          {TIMEFRAMES_WATCHLIST.map((tf, index) => (
            <div
              key={tf}
              onClick={() => setSelectedTimeFrame(tf)}
              className={twMerge(
                'border-default cursor-pointer border-b py-1 text-center text-xs font-medium',
                selectedTimeFrame === tf && 'bg-[#454545]',
                index < TIMEFRAMES_WATCHLIST.length - 1 && 'border-r',
              )}>
              {tf}
            </div>
          ))}
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col justify-start overflow-y-auto">{renderContent()}</div>
    </div>
  );
};
