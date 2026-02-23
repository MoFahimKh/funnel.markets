'use client';
import { GET_POOLS_BY_TOKEN_IDS } from '@/app/graphql/discoverPage.queries';
import { GET_BUNDLE } from '@/app/graphql/swap';
import { useTrendNavStore } from '@/app/stores/hipNavStore';
import TrendingCard from '@/components/common/trendingCard.component';
import TrendingCardSkeleton from '@/components/common/trendingCardSkeleton.component';
import { HIP_1_TOKEN_INFOS } from '@/constants/discover';
import { formatAddressShort, removePrefix } from '@/helper/tokenHelper';
import { useFetchHipTargetHype } from '@/hooks/common/useFetchHipTargetHype';
import { useDexMarketCap } from '@/hooks/useDexMarketCap';
import { useHolderCounts } from '@/hooks/useHolderCounts';
import { useMultiDexMarketCap } from '@/hooks/useMultiDexMarketCap';
import { envioClientNew, funnelClient } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { fetchBatchHip1Progress } from '@/utils/hip1ProgressHelper';
import { useQuery } from '@apollo/client';
import { useEffect, useMemo, useState } from 'react';

const STABLES = new Set([
  'USDC',
  'USDC.E',
  'USDT',
  'DAI',
  'FRAX',
  'USDe',
  'USDL',
  'USD+',
  'WETH',
  'ETH',
  'WBTC',
  'WHYPE',
  'KHYPE',
]);

const HIP1_TOKENS = new Set(
  [
    '999-0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
    '999-0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
    '999-0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
    '999-0x5875fc0d25a48c17da1147dd1f432c6b54fb7e67',
    '999-0x99603f5cb890faca5cc5495ccc74391cdffa28bc', // HBNB
  ].map((s) => s.toLowerCase()),
);

const getPrimaryAndCounter = (pool: any) => {
  const s0 = (pool.token0?.symbol ?? '').toUpperCase();
  const s1 = (pool.token1?.symbol ?? '').toUpperCase();

  if (s0 === 'WHYPE') return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (s1 === 'WHYPE') return { primary: pool.token0, counter: pool.token1, side: 0 };

  if (STABLES.has(s0) && !STABLES.has(s1)) return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (STABLES.has(s1) && !STABLES.has(s0)) return { primary: pool.token0, counter: pool.token1, side: 0 };

  return { primary: pool.token1, counter: pool.token0, side: 1 };
};

const Page = () => {
  const TARGET_TOKEN_IDS = useMemo(() => Array.from(HIP1_TOKENS), []);

  const { data, loading, error } = useQuery(GET_POOLS_BY_TOKEN_IDS, {
    client: envioClientNew,
    variables: {
      tokenIds: TARGET_TOKEN_IDS,
    },
  });

  const { data: hypePriceData } = useQuery(GET_BUNDLE, {
    client: funnelClient,
  });

  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  const selectedFilter = useTrendNavStore((s) => s.selectedFilter);
  const selectedSort = useTrendNavStore((s) => s.selectedSort);

  const targetHype = useFetchHipTargetHype();

  const hipTokenAddresses = useMemo(
    () =>
      Array.from(HIP1_TOKENS)
        .map((addr) => removePrefix(addr))
        .filter(Boolean),
    [],
  );
  const { holderMap, totalSupplyMap } = useHolderCounts(hipTokenAddresses);
  const { marketCaps } = useMultiDexMarketCap(hipTokenAddresses);
  const { dexMarketCap: TokabuMarketCap } = useDexMarketCap({ enabled: true });

  const hypeClosePrice = useMemo(
    () => parseFloat(hypePriceData?.Bundle?.[0]?.ethPriceUSD ?? '0') || 0,
    [hypePriceData],
  );

  const targetUSD = useMemo(() => {
    const hasTarget = targetHype > 0 && hypeClosePrice > 0;
    return hasTarget ? targetHype * hypeClosePrice : 0;
  }, [targetHype, hypeClosePrice]);

  useEffect(() => {
    if (!data?.Pool) return;
    setProgressMap({});
  }, [data]);

  useEffect(() => {
    const fetchProgressForTokens = async () => {
      if (!data?.Pool || targetUSD <= 0) return;
      const tokenAddresses: string[] = [];

      data.Pool.forEach((pool: any) => {
        const { primary } = getPrimaryAndCounter(pool);
        const id = primary.id.toLowerCase();

        if (HIP1_TOKENS.has(id) && !progressMap[id]) {
          tokenAddresses.push(id);
        }
      });

      if (!tokenAddresses.length) return;

      try {
        const progressResults = await fetchBatchHip1Progress(tokenAddresses, targetUSD);
        setProgressMap((prev) => ({ ...prev, ...progressResults }));
      } catch (error) {
        console.error('Error fetching Hip1 progress:', error);
      }
    };

    fetchProgressForTokens();
  }, [data, targetUSD]);

  const transformedData = useMemo(() => {
    if (!data || !data.Pool) return [];

    const tokenPoolsMap = new Map<string, any[]>();

    data.Pool.forEach((pool: any) => {
      const { primary } = getPrimaryAndCounter(pool);
      if (!primary) return;

      const tokenId = primary.id.toLowerCase();

      if (!HIP1_TOKENS.has(tokenId)) return;

      if (!tokenPoolsMap.has(tokenId)) {
        tokenPoolsMap.set(tokenId, []);
      }
      tokenPoolsMap.get(tokenId)!.push(pool);
    });

    let items = Array.from(tokenPoolsMap.entries()).map(([tokenId, pools]) => {
      const poolWithHighestTVL = pools.reduce((highest, current) => {
        const currentTVL = Number(current.totalValueLockedUSD || 0);
        const highestTVL = Number(highest.totalValueLockedUSD || 0);
        return currentTVL > highestTVL ? current : highest;
      }, pools[0]);

      const { primary } = getPrimaryAndCounter(poolWithHighestTVL);
      const normalizedTokenId = removePrefix(tokenId);

      const decimals = parseInt(primary.decimals || '18', 10) || 18;
      const derivedEth = Number(primary.derivedETH || 0);
      const priceUsd = derivedEth > 0 && hypeClosePrice > 0 ? derivedEth * hypeClosePrice : 0;

      let totalSupplyNum = 0;
      const tsMeta = totalSupplyMap[normalizedTokenId] ?? totalSupplyMap[tokenId];

      if (tsMeta?.valueExact && tsMeta.valueExact !== '0') {
        totalSupplyNum = Number(tsMeta.valueExact) / 10 ** decimals;
      } else if (primary.totalSupply) {
        totalSupplyNum = Number(primary.totalSupply);
      }

      let totalBuyCount = 0;
      let totalSellCount = 0;
      let totalVolumeUSD = 0;
      let totalTxCount = 0;

      pools.forEach((pool: any) => {
        totalBuyCount += Number(pool.buyCount || 0);
        totalSellCount += Number(pool.sellCount || 0);
        totalVolumeUSD += Number(pool.volumeUSD || 0);
        totalTxCount += Number(pool.txCount || 0);
      });

      const totalCount = totalBuyCount + totalSellCount;
      const normalizedContractAddress = removePrefix(primary.id);
      const dexMarketCap = marketCaps?.[normalizedTokenId] ?? 0;
      const computedMcap = totalSupplyNum > 0 && priceUsd > 0 ? totalSupplyNum * priceUsd : 0;
      const mcap =
        primary.symbol.toLowerCase() === 'tokabu' ? TokabuMarketCap : dexMarketCap > 0 ? dexMarketCap : computedMcap;
      const holderRaw = holderMap[normalizedTokenId] ?? holderMap[tokenId];
      const holderCount = holderRaw ? Number(holderRaw) : 0;

      const progressPercent = progressMap[tokenId] ?? 0;

      const tokenInfo = HIP_1_TOKEN_INFOS.find((t) => t.address.toLowerCase() === normalizedContractAddress);
      const normalizedParentAddress = tokenInfo?.parentAddress ? removePrefix(tokenInfo.parentAddress) : '';

      return {
        id: normalizedTokenId,
        poolId: poolWithHighestTVL.id,
        name: primary.name || 'Unknown Token',
        symbol: primary.symbol || 'UNK',
        image: '/assets/icons/tokens/hype.svg',
        contractAddress: primary.id,
        shortAddress: formatAddressShort(normalizedContractAddress, 7),
        parentChainAddress: tokenInfo?.parentAddress || '',
        parentChainShort: normalizedParentAddress ? formatAddressShort(normalizedParentAddress, 7) : '',
        explorerLink: tokenInfo?.explorerLink || '',
        x_link: tokenInfo?.x_link || '',
        parentChain: tokenInfo?.parentChain || '',
        price: formatTokenValue(priceUsd, '0.00', 6, 3, true, true),
        marketCap: formatTokenValue(mcap, '0.0'),
        txCount: formatTokenValue(totalTxCount, '0'),
        holders: formatTokenValue(holderCount, '0'),
        volume: formatTokenValue(totalVolumeUSD, '0.0'),
        totalCount,
        buyCount: totalBuyCount,
        sellCount: totalSellCount,
        progress: progressPercent,
        targetUSD,
        targetHype,
        mcapNumeric: mcap,
      };
    });

    const hbnbCard = {
      id: 'hbnb-hardcoded',
      poolId: 'hbnb-hardcoded-pool',
      name: 'Funnel BNB',
      symbol: 'HBNB',
      image: '/assets/icons/tokens/bnb.svg',
      contractAddress: '0x99603F5Cb890faca5CC5495CcC74391cdffA28bC',
      shortAddress: '0x9960...ffA28bC',
      parentChainAddress: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
      parentChainShort: '0xbb4C...3bc095c',
      explorerLink: 'https://purrsec.com/address/0x99603F5Cb890faca5CC5495CcC74391cdffA28bC',
      x_link: 'https://x.com/BNBCHAIN',
      parentChain: 'BNB',
      price: '$0.00',
      marketCap: '$0.0',
      txCount: '0',
      holders: '0',
      volume: '$0.0',
      totalCount: 0,
      buyCount: 0,
      sellCount: 0,
      progress: 100,
      targetUSD,
      targetHype,
      mcapNumeric: 0,
    };

    items = [hbnbCard, ...items];

    if (selectedFilter !== '1') {
      const chainMap: Record<string, string> = {
        '2': 'HyperEVM',
        '3': 'BNB',
        '4': 'Solana',
      };
      const selectedChain = chainMap[selectedFilter];
      items = items.filter((item: any) => item.parentChain === selectedChain);
    }
    if (selectedSort === '1') {
      items.sort((a: any, b: any) => b.progress - a.progress);
    } else if (selectedSort === '2') {
      items.sort((a: any, b: any) => b.mcapNumeric - a.mcapNumeric);
    } else if (selectedSort === '3') {
      items.sort((a: any, b: any) => b.totalValueLockedUSD - a.totalValueLockedUSD);
    }

    return items;
  }, [
    data,
    holderMap,
    totalSupplyMap,
    progressMap,
    targetUSD,
    targetHype,
    hypeClosePrice,
    selectedFilter,
    selectedSort,
    marketCaps,
  ]);

  if (error) {
    return <div className="p-4 text-red-500">Error fetching data: {error.message}</div>;
  }

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading && transformedData.length === 0 ? (
          Array.from({ length: 6 }).map((_, index) => <TrendingCardSkeleton key={`skeleton-${index}`} />)
        ) : transformedData.length === 0 ? (
          <div className="col-span-1 flex h-64 items-center justify-center text-center text-gray-500 md:col-span-2 lg:col-span-3">
            No HIP1 tokens found with the selected filters.
          </div>
        ) : (
          transformedData.map((item: any) => (
            <TrendingCard
              key={item.id}
              {...item}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default Page;
