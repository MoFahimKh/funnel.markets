'use client';

import { GET_POOL_DAY_DATA, GET_USER_POSITIONS_MIN } from '@/app/graphql/queries';
import { SkeletonMetricCard, SkeletonPoolRow } from '@/components/common/loadingSkeletons/poolSkeleton.component';
import { PoolGroupContainer } from '@/components/pools/poolGroupContainer.component';
import { MetricCard } from '@/components/pools/poolMetricGraph.component';
import { PoolsMobileTabs, type MobileTabId } from '@/components/pools/poolsMobileTabs.component';
import { formatDayLabel } from '@/helper/tokenHelper';
import { funnelClient } from '@/lib/apolloClient';
import { formatUSD, formatUSDOrSub } from '@/utils/formatNumbers';
import { PoolGroup } from '@/utils/pool-processing';
import { useQuery } from '@apollo/client';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { Plus, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useInView } from 'react-intersection-observer';

const PAGE_SIZE = 5;

type TimeframeKey = '7D' | '30D' | 'All';
const TIMEFRAMES: TimeframeKey[] = ['7D', '30D', 'All'];
const MAX_DAYS_TO_FETCH = 1000;

const ExplorePools = () => {
  const [allGroupedPools, setAllGroupedPools] = useState<PoolGroup[]>([]);
  const [loadingPools, setLoadingPools] = useState(true);
  const [errorPools, setErrorPools] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const [tvlTimeframe, setTvlTimeframe] = useState<TimeframeKey>('7D');
  const [volumeTimeframe, setVolumeTimeframe] = useState<TimeframeKey>('7D');
  const [feesTimeframe, setFeesTimeframe] = useState<TimeframeKey>('7D');

  const { ready, authenticated } = usePrivy();
  const { wallets } = useWallets();
  const owner = wallets?.[0]?.address?.toLowerCase();

  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);

  const handleMobileTabSelect = useCallback(
    (tab: MobileTabId) => {
      if (tab === 'explore') return;
      router.push('/pools');
    },
    [router],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateIsMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);

    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  useEffect(() => {
    if (!ready || !isMobile) return;
    if (!authenticated) router.replace('/pools');
  }, [authenticated, isMobile, ready, router]);

  const { ref, inView } = useInView({
    threshold: 0.5,
    triggerOnce: false,
  });

  type Point = { dateSec: number; dateLabel: string; value: number };

  const toCumulative = (data: Point[]): Point[] => {
    let run = 0;
    return data.map((p) => {
      run += p.value || 0;
      return { ...p, value: run };
    });
  };

  useEffect(() => {
    const fetchPools = async () => {
      try {
        setLoadingPools(true);
        const response = await fetch('/api/pools');
        if (!response.ok) {
          throw new Error('Failed to fetch pool data');
        }
        const data: PoolGroup[] = await response.json();
        setAllGroupedPools(data);
      } catch (e: any) {
        setErrorPools(e.message);
      } finally {
        setLoadingPools(false);
      }
    };
    fetchPools();
  }, []);

  const {
    data: metricsData,
    loading: metricsLoading,
    error: metricsError,
  } = useQuery(GET_POOL_DAY_DATA, {
    client: funnelClient,
    variables: { limit: MAX_DAYS_TO_FETCH },
    fetchPolicy: 'cache-and-network',
  });

  // User positions (main)
  const { data: userPosData } = useQuery(GET_USER_POSITIONS_MIN, {
    client: funnelClient,
    variables: { owner: owner ?? '' },
    skip: !authenticated || !owner,
    fetchPolicy: 'cache-and-network',
  });

  const mergedDailyDesc = useMemo(() => {
    const data = metricsData?.UniswapDayData ?? [];
    return [...data].sort((x, y) => Number(y.date) - Number(x.date));
  }, [metricsData]);

  // Build series from merged day data
  const { allTvlSeries, allVolumeSeries, allFeesSeriesDaily, currentTvlTotal } = useMemo(() => {
    const dailyData = mergedDailyDesc;

    const sortedChrono = [...dailyData].reverse();

    const toPoint = (key: 'tvlUSD' | 'volumeUSD' | 'feesUSD') =>
      sortedChrono.map((d) => ({
        dateSec: d.date,
        dateLabel: formatDayLabel(d.date),
        value: Number(d[key]),
      }));

    const allTvlSeries = toPoint('tvlUSD');
    const allVolumeSeries = toPoint('volumeUSD');
    const allFeesSeriesDaily = toPoint('feesUSD');

    const currentTvlTotal = Number(dailyData[0]?.tvlUSD ?? 0);

    return {
      allTvlSeries,
      allVolumeSeries,
      allFeesSeriesDaily,
      currentTvlTotal,
    };
  }, [mergedDailyDesc]);

  const poolToPositionMap = useMemo(() => {
    const positions = userPosData?.Position ?? [];
    const map = new Map<string, number>();
    positions.forEach((pos: any) => {
      if (pos?.pool?.id) {
        const poolId = pos.pool.id.toLowerCase();
        map.set(poolId, (map.get(poolId) || 0) + 1);
      }
    });
    return map;
  }, [userPosData]);
  const filteredGroupedPools = useMemo(() => {
    if (!searchTerm) return allGroupedPools;
    const term = searchTerm.toLowerCase();
    return allGroupedPools.filter(
      (group) =>
        group.pair.toLowerCase().includes(term) ||
        group.token0Symbol.toLowerCase().includes(term) ||
        group.token1Symbol.toLowerCase().includes(term) ||
        group.pools.some(
          (pool) =>
            pool.poolId.toLowerCase().includes(term) ||
            pool.token0Id.toLowerCase().includes(term) ||
            pool.token1Id.toLowerCase().includes(term),
        ),
    );
  }, [allGroupedPools, searchTerm]);

  const paginatedPools = useMemo(() => {
    const end = currentPage * PAGE_SIZE;
    return filteredGroupedPools.slice(0, end);
  }, [filteredGroupedPools, currentPage]);

  const hasMore = paginatedPools.length < filteredGroupedPools.length;

  useEffect(() => {
    if (inView && hasMore && !isFetchingNextPage) {
      setIsFetchingNextPage(true);
      setTimeout(() => {
        setCurrentPage((prev) => prev + 1);
        setIsFetchingNextPage(false);
      }, 500);
    }
  }, [inView, hasMore, isFetchingNextPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const filterDataByTimeframe = (
    data: Array<{ dateSec: number; dateLabel: string; value: number }>,
    timeframe: TimeframeKey,
  ) => {
    if (timeframe === 'All') return data;
    const daysMap = { '7D': 7, '30D': 30 };
    const days = daysMap[timeframe];
    return data.slice(-days);
  };

  const filteredTvlSeries = useMemo(
    () => filterDataByTimeframe(allTvlSeries, tvlTimeframe),
    [allTvlSeries, tvlTimeframe],
  );
  const filteredVolumeSeries = useMemo(
    () => filterDataByTimeframe(allVolumeSeries, volumeTimeframe),
    [allVolumeSeries, volumeTimeframe],
  );
  const filteredFeesSeries = useMemo(() => {
    const slice = filterDataByTimeframe(allFeesSeriesDaily, feesTimeframe);
    return toCumulative(slice);
  }, [allFeesSeriesDaily, feesTimeframe]);

  const tvlTotal = useMemo(() => {
    if (!filteredTvlSeries.length) return 0;

    if (tvlTimeframe === 'All') {
      return Math.max(...filteredTvlSeries.map((p) => p.value));
    }

    return filteredTvlSeries[filteredTvlSeries.length - 1].value;
  }, [filteredTvlSeries, tvlTimeframe]);

  const volumeTotal = useMemo(
    () => filteredVolumeSeries.reduce((acc, current) => acc + current.value, 0),
    [filteredVolumeSeries],
  );

  const feesTotal = useMemo(
    () => (filteredFeesSeries.length ? filteredFeesSeries[filteredFeesSeries.length - 1].value : 0),
    [filteredFeesSeries],
  );

  const metricsErrorMsg = metricsError?.message || null;
  const error = metricsErrorMsg || errorPools;

  if (error) {
    if (typeof window !== 'undefined') {
      router.replace('/pools');
    }
    return (
      <div className="relative z-10 mx-auto py-8">
        <div className="border-default mx-auto max-w-7xl rounded-lg border bg-[var(--color-card-secondary)] p-6">
          <h1 className="mb-4 text-2xl font-semibold">EXPLORE POOLS</h1>
          <div className="text-red-400">Error: {errorPools || metricsErrorMsg || 'Something went wrong.'}</div>
        </div>
      </div>
    );
  }

  const handleNewPosition = () => {
    router.push('/pools/new');
  };

  return (
    <div className="relative z-10 mx-auto sm:py-8">
      <div className="mx-auto max-w-7xl px-4 pt-0 pb-4 sm:px-6 sm:pt-4">
        <div className="-mx-4 mb-3 sm:-mx-6 lg:hidden">
          <PoolsMobileTabs
            activeTab="explore"
            onSelect={handleMobileTabSelect}
          />
        </div>
        <h1 className="text-md mb-2 font-semibold sm:text-2xl">EXPLORE POOLS</h1>

        {metricsLoading ? (
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <SkeletonMetricCard />
            <SkeletonMetricCard />
            <SkeletonMetricCard />
          </div>
        ) : (
          <div className="mb-8 flex grid-cols-1 flex-row justify-between gap-1 sm:gap-1 md:grid md:grid-cols-3">
            <MetricCard
              title="TVL"
              value={formatUSD(tvlTotal)}
              data={filteredTvlSeries}
              type="area"
              gradientId="grad-tvl"
              timeframes={TIMEFRAMES}
              activeTimeframe={tvlTimeframe}
              onChangeTimeframe={setTvlTimeframe}
            />
            <MetricCard
              title="VOLUME"
              value={formatUSD(volumeTotal)}
              data={filteredVolumeSeries}
              type="bar"
              gradientId="grad-vol"
              timeframes={TIMEFRAMES}
              activeTimeframe={volumeTimeframe}
              onChangeTimeframe={setVolumeTimeframe}
            />
            <MetricCard
              title="CUMULATIVE FEES"
              value={formatUSDOrSub(feesTotal)}
              data={filteredFeesSeries}
              type="area"
              gradientId="grad-fees"
              timeframes={TIMEFRAMES}
              activeTimeframe={feesTimeframe}
              onChangeTimeframe={setFeesTimeframe}
            />
          </div>
        )}

        <div>
          <div className="mb-4 flex flex-col justify-between md:flex-row md:items-center">
            <h2 className="mb-2 text-sm font-bold sm:mb-0 sm:text-xl sm:font-semibold">POOLS OVERVIEW</h2>
            <div className="flex flex-row items-center justify-between sm:gap-4">
              <div className="border-default rounded-default flex h-9 w-[50%] items-center justify-between border bg-[var(--color-card-secondary)] pr-4 text-sm font-medium placeholder:text-white/50 sm:w-[25rem]">
                <input
                  type="text"
                  disabled={loadingPools}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, address, symbol"
                  className="h-full w-full bg-transparent px-3 outline-none placeholder:text-[9px] disabled:cursor-not-allowed sm:placeholder:text-[14px]"
                />
                <Search
                  size={15}
                  className="text-muted"
                  strokeWidth={3}
                />
              </div>
              <button
                type="button"
                onClick={handleNewPosition}
                className="rounded-default ml-2 flex h-8 w-[50%] flex-row items-center justify-center space-x-1 bg-white transition-opacity hover:opacity-90 sm:w-[20%]">
                <Plus
                  color="black"
                  size={16}
                  strokeWidth={3}
                />
                <span className="block text-[0.75rem] font-bold text-black uppercase">New</span>
              </button>
            </div>
          </div>
          {loadingPools ? (
            <div className="space-y-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonPoolRow key={`skel-row-${i}`} />
              ))}
            </div>
          ) : paginatedPools.length === 0 ? (
            <div className="text-muted py-16 text-center text-sm">No pools found.</div>
          ) : (
            <div className="space-y-0">
              {paginatedPools.map((group) => (
                <PoolGroupContainer
                  key={`${group.pair}-${group.src ?? 'main'}`}
                  group={group}
                  poolToPositionMap={poolToPositionMap}
                />
              ))}

              <div ref={ref}>{isFetchingNextPage && <SkeletonPoolRow />}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExplorePools;
