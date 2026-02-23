'use client';
import { getUserKey, useWhitelistStore } from '@/app/stores/whitelistStore';
import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { EMPTY_ARRAY } from '@/components/trendingTokens/trendingTokensTable';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useWatchlistData } from '@/hooks/useWatchlistData';
import { usePrivy } from '@privy-io/react-auth';
import { useState } from 'react';
import TokenCards from '../tokenCards.component';

interface TokenWatchListProps {
  trendSourceType: 'v2' | 'v3';
}

const WatchListSkeleton = () => (
  <div className="flex w-full items-center justify-start gap-5 px-4 py-1">
    {Array.from({ length: 8 }).map((_, index) => (
      <div
        key={index}
        className="rounded-default flex items-center gap-2 bg-white/5 px-2.5 py-1">
        <div className="h-7.5 w-7.5 animate-pulse rounded-full bg-white/10" />
        <div className="flex flex-col gap-1">
          <InlineShimmer
            width="w-20"
            height="h-3"
            className="bg-white/10"
          />
          <InlineShimmer
            width="w-12"
            height="h-2.5"
            className="bg-white/5"
          />
        </div>
      </div>
    ))}
  </div>
);

export const TokenWatchList = ({ trendSourceType }: TokenWatchListProps) => {
  const { authenticated, ready, login, user } = usePrivy();

  const userKey = getUserKey(user);
  const whitelistedTokenIds = useWhitelistStore((state) =>
    userKey ? (state.whitelists[userKey] ?? EMPTY_ARRAY) : EMPTY_ARRAY,
  );
  const [searchValue, setSearchValue] = useState('');
  const debouncedSearchValue = useDebouncedValue(searchValue, 250);

  const { loading, error, tokens } = useWatchlistData(
    trendSourceType,
    whitelistedTokenIds,
    authenticated,
    debouncedSearchValue,
  );

  const renderContent = () => {
    if (ready && !authenticated) {
      return (
        <h1 className="border-default flex h-full w-full items-center justify-center border-l text-sm font-medium uppercase">
          You haven't connected your wallet yet
        </h1>
      );
    }
    if (ready && authenticated && whitelistedTokenIds.length === 0 && !loading) {
      return (
        <h1 className="text-muted border-default flex w-full items-center justify-center border-l text-sm font-medium uppercase">
          You don't have a watch list yet
        </h1>
      );
    }
    if (loading) {
      return <WatchListSkeleton />;
    }
    if (error) {
      return (
        <h1 className="border-default flex w-full items-center justify-center border-l text-sm font-medium text-red-400 uppercase">
          Error loading your watchlist
        </h1>
      );
    }
    if (tokens.length === 0 && !loading) {
      return (
        <h1 className="text-muted border-default flex w-full items-center justify-center border-l text-sm font-medium uppercase">
          No results found.
        </h1>
      );
    }
    return (
      <TokenCards
        tokens={tokens}
        isWatchList={true}
      />
    );
  };

  return (
    <div className="border-default flex h-12 min-h-0 w-full items-center gap-4 overflow-hidden border-b px-4">
      <h2 className="shrink-0 text-[12px] font-semibold whitespace-nowrap text-white/60 uppercase">Watch List</h2>
      <div className="invisible-scroll border-default relative flex h-full w-full flex-1 overflow-x-auto border-l">
        {renderContent()}
      </div>
    </div>
  );
};
