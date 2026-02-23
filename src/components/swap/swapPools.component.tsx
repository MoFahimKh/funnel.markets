'use client';

import { GET_POOLS_WITH_VOLUME, GET_TRENDING_TOKENS } from '@/app/graphql/queries';
import { useDexMarketCap } from '@/hooks/useDexMarketCap';
import { envioClientNew } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { twMerge } from 'tailwind-merge';
import { FeeTier } from '../common/feeTier.component';
import { TokenIcon } from '../common/tokenIcon.component';

const feeBipsToPct = (b: number) => (b / 10_000).toFixed(2);

type PoolCard = {
  id: string;
  token0Id: string;
  token1Id: string;
  token0Symbol: string;
  token1Symbol: string;
  pair: string;
  feeTierBips: number;
  feeTier: number;
  change: string;
  volume: number;
  totalValueLocked: number;
  apr: string;
  src?: 'new';
};

type TrendingToken = {
  id: string;
  poolId: string;
  symbol: string;
  priceUSD: number;
  change: string;
  volume: string;
  marketCap: string;
  src?: 'new';
};

export const USDUC_TOKEN_INFO = {
  id: '0x61ef9543f8919bb06e374b3bb58a17725e34f9d9',
  poolId: '0x9bb2ecdd01fa627d9bbcd8251f06f487e15199ae',
  symbol: 'USDUC',
};

export const USDUC_DEXSCREENER_URL =
  'https://api.dexscreener.com/latest/dex/pairs/solana/bax9m9a5fvy5cniewwnuwkvdzhsg9psznb4fj9r677tn';

const SkeletonCard = ({ isPool }: { isPool: boolean }) => (
  <div className="main-bg border-default rounded-xl border px-4 py-3">
    <div className="flex animate-pulse items-center gap-2">
      <div className={twMerge('flex items-center', isPool ? '-space-x-3' : '')}>
        <div className="border-default size-8 rounded-full border bg-white/10" />
        <div className={twMerge('size-8 rounded-full bg-white/10', isPool ? '' : 'hidden')} />
      </div>
      <div className="flex-1">
        <div className="mb-2 flex items-center justify-between">
          <span className="h-3 w-28 rounded bg-white/10" />
          <span className="h-3 w-10 rounded bg-white/10" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <span className="h-4 w-10 rounded bg-white/10" />
            <span className="h-4 w-10 rounded bg-white/10" />
          </div>
          <span className="h-3 w-12 rounded bg-white/10" />
        </div>
      </div>
    </div>
  </div>
);

const SwapPools = () => {
  const router = useRouter();

  const { data: volumeA, loading: loadingVolA } = useQuery(GET_POOLS_WITH_VOLUME, {
    client: envioClientNew,
    fetchPolicy: 'cache-and-network',
    variables: { first: 12 },
  });
  // const { data: volumeB, loading: loadingVolB } = useQuery(GET_POOLS_WITH_VOLUME, {
  //   client: funnelClientNew,
  //   fetchPolicy: 'cache-and-network',
  //   variables: { first: 12 },
  // });

  const { data: trendA, loading: loadingTrendA } = useQuery(GET_TRENDING_TOKENS, {
    client: envioClientNew,
    fetchPolicy: 'cache-and-network',
    variables: { first: 6 },
  });
  // const { data: trendB, loading: loadingTrendB } = useQuery(GET_TRENDING_TOKENS, {
  //   client: funnelClientNew,
  //   fetchPolicy: 'cache-and-network',
  //   variables: { first: 6 },
  // });

  const volumeLoading = loadingVolA;
  const trendingTokensLoading = loadingTrendA;

  const TOP_N = 3;

  const poolsWithVolume: PoolCard[] = useMemo(() => {
    // FIX: Access capitalized 'Pool' key
    const listA = volumeA?.Pool ?? [];

    const toCard = (p: any, src?: 'new'): PoolCard => {
      // Use lowercase relationship 'poolDayData'
      const day0 = Number(p.poolDayData?.[0]?.volumeUSD ?? 0);
      const day1 = Number(p.poolDayData?.[1]?.volumeUSD ?? 0);
      const totalValueLocked = Number(p.totalValueLockedUSD ?? 0);
      const volume = Number(p.volumeUSD ?? 0);
      const changePct = day1 > 0 ? (((day0 - day1) / day1) * 100).toFixed(2) : '0.00';
      const feeTierBips = Number(p.feeTier ?? 0);
      const feeRate = feeTierBips / 1_000_000;
      const fees1d = day0 * feeRate;
      const apr = totalValueLocked > 0 ? (fees1d / totalValueLocked) * 365 : 0;

      return {
        id: p.id,
        token0Id: p.token0.id,
        token1Id: p.token1.id,
        token0Symbol: p.token0.symbol,
        token1Symbol: p.token1.symbol,
        pair: `${p.token0.symbol}/${p.token1.symbol}`,
        feeTierBips,
        feeTier: Number(feeBipsToPct(Number(p.feeTier))),
        change: `${Number(changePct) >= 0 ? '+' : ''}${changePct}%`,
        totalValueLocked,
        volume,
        apr: `${(apr * 100).toFixed(2)}%`,
        src,
      };
    };

    const merged = [...listA.map((p: any) => toCard(p))];
    const byId = new Map<string, PoolCard>();
    for (const c of merged) if (!byId.has(c.id)) byId.set(c.id, c);

    return [...byId.values()].sort((a, b) => b.volume - a.volume).slice(0, TOP_N);
  }, [volumeA]);

  const processedTrendingTokens: TrendingToken[] = useMemo(() => {
    // FIX: Access capitalized 'Pool' and 'Bundle' keys
    const poolsA = trendA?.Pool ?? [];
    const ethPriceA = Number(trendA?.Bundle?.[0]?.ethPriceUSD ?? 0);
    const ethPriceUSD = ethPriceA || 0;

    if (!ethPriceUSD) return [];

    const baseTokens = new Set(['WETH', 'USDC', 'USDT', 'WBNB', 'WMATIC', 'USD₮0', 'WHYPE']);

    const extractFromPool = (pool: any, src?: 'new') => {
      const tokens = [
        { ...pool.token0, __isToken0: true },
        { ...pool.token1, __isToken0: false },
      ];

      return tokens
        .filter((t) => !baseTokens.has(t.symbol))
        .map((t) => {
          const day0 = pool.poolDayData?.[0];
          const day1 = pool.poolDayData?.[1];

          const priceToday = Number(t.__isToken0 ? day0?.token1Price : (day0?.token0Price ?? 0));
          const priceYesterday = Number(t.__isToken0 ? day1?.token1Price : (day1?.token1Price ?? 0));

          const delta = priceYesterday > 0 ? ((priceToday - priceYesterday) / priceYesterday) * 100 : 0;

          const priceUSD = Number(t.derivedETH ?? 0) * ethPriceUSD;

          const decimals = Number(t.decimals ?? 18);
          const totalSupply =
            Number(t.__isToken0 ? pool?.token0?.totalSupply : (pool?.token1?.totalSupply ?? 0)) / 10 ** decimals;

          let marketCap;
          if (totalSupply > 0) {
            marketCap = priceUSD * totalSupply;
          } else {
            marketCap = Number(pool.totalValueLockedUSD ?? 0);
          }

          return {
            id: t.id,
            poolId: pool.id,
            symbol: t.symbol,
            priceUSD,
            volume: String(t.volumeUSD ?? '0'),
            marketCap: String(marketCap),
            change: `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}%`,
            src,
          } as TrendingToken;
        });
    };

    const mergedTokens: TrendingToken[] = [...poolsA.flatMap((p: any) => extractFromPool(p))];

    const byId = new Map<string, TrendingToken>();
    for (const t of mergedTokens) if (!byId.has(t.id)) byId.set(t.id, t);

    const regularTokens = [...byId.values()].slice(0, TOP_N);

    const usducToken: TrendingToken = {
      id: USDUC_TOKEN_INFO.id,
      poolId: USDUC_TOKEN_INFO.poolId,
      symbol: USDUC_TOKEN_INFO.symbol,
      priceUSD: 1.0,
      change: '+0.00%',
      volume: '0',
      marketCap: '0',
    };

    if (regularTokens.length > 0) {
      regularTokens[0] = usducToken;
    }
    return regularTokens;
  }, [trendA]);

  const {
    dexMarketCap: usducMcap,
    price: usducPrice,
    change24h: usducChange24h,
  } = useDexMarketCap({
    enabled: true,
    url: USDUC_DEXSCREENER_URL,
  });

  const goToNewPool = (pool: PoolCard) => {
    const base = `/pools/new?poolId=${pool.id}&tokenA=${pool.token0Id}&tokenB=${pool.token1Id}&fee=${pool.feeTierBips}`;
    const url = pool.src === 'new' ? `${base}&src=funnel-hip` : `${base}&src=funnel`;
    router.push(url);
  };

  const goToTokenDetails = (token: TrendingToken) => {
    localStorage.setItem('ACTIVE_POOL_SRC', 'funnelv3');
    router.push(`/hype/token/${token.id}?poolId=${token.poolId}&src=funnelv3`);
  };

  const PoolCardDisplay = ({ pool }: { pool: PoolCard }) => (
    <motion.div
      key={pool.id}
      role="button"
      tabIndex={0}
      onClick={() => goToNewPool(pool)}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goToNewPool(pool);
        }
      }}
      className="main-bg border-default cursor-pointer rounded-xl border px-4 py-2.5 transition-colors hover:border-gray-600">
      <div className="flex items-center gap-2">
        <div className="flex items-center -space-x-3">
          <div className="border-default grid place-items-center overflow-hidden rounded-full border">
            <TokenIcon
              src={null}
              symbol={pool.token0Symbol}
              size={8}
            />
          </div>
          <div className="border-default grid place-items-center overflow-hidden rounded-full border">
            <TokenIcon
              src={null}
              symbol={pool.token1Symbol}
              size={8}
            />
          </div>
        </div>
        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="max-w-32 truncate text-sm font-semibold">{pool.pair}</span>
            <span className="text-muted text-xs font-semibold">{pool.apr} APR</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                L {formatTokenValue(Number(pool.totalValueLocked), '0', 2)}
              </span>
            </div>
            <FeeTier fee={pool.feeTier} />
          </div>
        </div>
      </div>
    </motion.div>
  );

  const Section = ({
    title,
    loading,
    items,
    exploreTo,
    sectionKey,
  }: {
    title: string;
    loading: boolean;
    items: PoolCard[];
    exploreTo: string;
    sectionKey: string;
  }) => (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase">{title}</h3>
      </div>
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key={`${sectionKey}-loading`}
            className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <motion.div key={i}>
                <SkeletonCard isPool={true} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key={`${sectionKey}-loaded`}
            className="space-y-3">
            {items.map((pool) => (
              <PoolCardDisplay
                key={pool.id}
                pool={pool}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => router.push(exploreTo)}
        className="mt-3 flex w-full items-center justify-start gap-2 text-xs font-medium text-white/50 uppercase transition-all duration-200 hover:text-white">
        EXPLORE MORE POOLS →
      </button>
    </div>
  );

  return (
    <>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase">trending tokens</h3>
        </div>
        <AnimatePresence mode="wait">
          {trendingTokensLoading ? (
            <motion.div
              key="trending-loading"
              className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <SkeletonCard
                  key={i}
                  isPool={false}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="trending-loaded"
              className="space-y-3">
              {processedTrendingTokens.map((token, idx) => (
                <div
                  key={idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => goToTokenDetails(token)}
                  onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      goToTokenDetails(token);
                    }
                  }}
                  className="main-bg border-default cursor-pointer rounded-xl border px-4 py-2.5 transition-colors hover:border-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center">
                      <div className="border-default grid place-items-center overflow-hidden rounded-full border">
                        <TokenIcon
                          src={null}
                          symbol={token.symbol}
                          size={9}
                        />
                      </div>
                    </div>
                    <div className="-mt-1 flex-1">
                      <div className="mb-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span className="max-w-32 truncate font-semibold">{token.symbol}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">
                            $
                            {token.symbol === 'USDUC'
                              ? formatTokenValue(Number(usducPrice), '0', 3, 2)
                              : formatTokenValue(Number(token.priceUSD), '0', 3, 2)}
                          </span>
                          {token.symbol === 'USDUC' ? (
                            <span
                              className={`text-xs font-medium ${usducChange24h == null ? 'text-gray-500' : usducChange24h < 0 ? 'text-[#FF3B3B]' : 'text-[#00FF26]'}`}>
                              {usducChange24h != null
                                ? `${usducChange24h >= 0 ? '+' : ''}${usducChange24h.toFixed(2)}%`
                                : ''}
                            </span>
                          ) : (
                            <span
                              className={`text-xs font-medium ${
                                token.change.startsWith('-') ? 'text-[#FF3B3B]' : 'text-[#00FF26]'
                              }`}>
                              {token.change}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2">
                          <span className="border-default rounded-sm border px-1 py-0.5 text-[10px] font-semibold text-white">
                            MC{' '}
                            {token.symbol === 'USDUC'
                              ? formatTokenValue(Number(usducMcap), '0', 2)
                              : formatTokenValue(Number(token.marketCap), '0', 2)}
                          </span>
                        </div>
                        {token.symbol === 'USDUC' ? (
                          <div className="flex items-center gap-1 rounded-full border border-[#00286F6B] bg-gradient-to-b from-[#022D92] to-[#010E2C] py-0 pr-1.5 pl-0.5">
                            <img
                              src="/assets/icons/tokens/sol.svg"
                              alt="SOL"
                              className="h-4 w-4 rounded-full brightness-125"
                            />
                            <span className="text-xs font-semibold text-[#7CE1FF]">SOL</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 rounded-full border border-[#004D37] bg-gradient-to-b from-[#00805B] to-[#232323] py-0 pr-1.5 pl-1">
                            <img
                              src="/assets/icons/tokens/hype2.svg"
                              alt="HYPE"
                              className="h-3 w-3 rounded-full brightness-125"
                            />
                            <span className="text-[11px] font-semibold text-[#97FCE4]">HYPE</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Section
        title="Trending Pools"
        loading={volumeLoading}
        items={poolsWithVolume}
        exploreTo="/pools/explore"
        sectionKey="volume"
      />
    </>
  );
};

export default SwapPools;
