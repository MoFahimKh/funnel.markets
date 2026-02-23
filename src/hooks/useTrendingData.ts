import {
  GET_ENVIO_TRENDING_POOLS_1H,
  GET_ENVIO_TRENDING_POOLS_1M,
  GET_ENVIO_TRENDING_POOLS_24H,
  GET_ENVIO_TRENDING_POOLS_5M,
} from '@/app/graphql/queries';
import { formatAddressShort } from '@/helper/tokenHelper';
import { envoiClient } from '@/lib/apolloClient';
import {
  DisplayToken,
  PoolLike,
  TrendingPoolsQueryData,
  TrendingPoolsVars,
  WatchListTimeFrame,
} from '@/types/watchlist.types';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import { useEffect, useMemo, useState } from 'react';

const isWHYPE = (s?: string | null) => (s ?? '').trim().toUpperCase() === 'WHYPE';

export const useTrendingData = (trendSourceType: 'v2' | 'v3') => {
  const [selectedTimeFrame, setSelectedTimeFrame] = useState<WatchListTimeFrame>('24H');
  const [displayedTokens, setDisplayedTokens] = useState<DisplayToken[]>([]);

  const { query, variables, dataKey } = useMemo(() => {
    const now = Math.floor(Date.now() / 1000);
    const count = 30;
    switch (selectedTimeFrame) {
      case '1M':
        return {
          query: GET_ENVIO_TRENDING_POOLS_1M,
          variables: { count, timestampAfter: now - 60 },
          dataKey: 'PoolOneMinuteData',
        };
      case '5M':
        return {
          query: GET_ENVIO_TRENDING_POOLS_5M,
          variables: { count, timestampAfter: now - 5 * 60 },
          dataKey: 'PoolFiveMinuteData',
        };
      case '1H':
        return {
          query: GET_ENVIO_TRENDING_POOLS_1H,
          variables: { count, timestampAfter: now - 60 * 60 },
          dataKey: 'PoolHourData',
        };
      case '24H':
      default:
        return {
          query: GET_ENVIO_TRENDING_POOLS_24H,
          variables: { count, dateAfter: now - 24 * 60 * 60 },
          dataKey: 'PoolDayData',
        };
    }
  }, [selectedTimeFrame]);

  const { data, loading, error } = useQuery<TrendingPoolsQueryData, TrendingPoolsVars>(query, {
    client: envoiClient,
    variables,
    fetchPolicy: 'network-only',
  });

  useEffect(() => {
    const buckets = (data as any)?.[dataKey] as PoolLike[] | undefined;
    if (!buckets || buckets.length === 0) {
      setDisplayedTokens([]);
      return;
    }

    const seen = new Set<string>();
    const rows: DisplayToken[] = [];
    for (const item of buckets) {
      const p = item.pool;
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);

      const t0IsWhype = isWHYPE(p.token0.symbol);
      const baseOpen = t0IsWhype
        ? parseFloat(item.token1OpenUSD ?? '0')
        : parseFloat(item.token0OpenUSD ?? '0');
      const baseClose = t0IsWhype
        ? parseFloat(item.token1CloseUSD ?? '0')
        : parseFloat(item.token0CloseUSD ?? '0');
      const vol = parseFloat(item.volumeUSD || '0');
      const changePct =
        baseOpen > 0 && baseClose > 0 ? ((baseClose - baseOpen) / baseOpen) * 100 : 0;

      let baseSymbol: string, basePriceNum: number, baseToken: string;

      if (t0IsWhype && !isWHYPE(p.token1.symbol)) {
        baseSymbol = p.token1.symbol;
        basePriceNum = parseFloat(item.token1CloseUSD ?? '0');
        baseToken = item.pool.token1.id;
      } else {
        baseSymbol = p.token0.symbol;
        basePriceNum = parseFloat(item.token0CloseUSD ?? '0');
        baseToken = item.pool.token0.id;
      }

      rows.push({
        id: p.id,
        name: baseSymbol,
        symbol: baseSymbol,
        baseToken,
        volume: '$' + formatTokenValue(vol, 'N/A', 2, 2),
        price: '$' + formatTokenValue(basePriceNum, 'N/A', 3, 3),
        change: `${changePct.toFixed(2)}%`,
        changeColor: changePct >= 0 ? 'text-green-400' : 'text-red-400',
        imageUrl: null,
        marketCapString: 'N/A',
        holderCountString: 'N/A',
        txCountLastPeriodString: item.txCount || 'N/A',
        buySellRatio: { buy: 1, sell: 1 },
        volumeLastPeriodString: '$' + formatTokenValue(vol, 'N/A', 2, 2),
        tokenAddressFull: p.id,
        addressShort: formatAddressShort(p.id, 5),
        ageString: 'N/A',
        circularProgressValue: 50,
        customStat1: 'N/A',
        customStat2: 'N/A',
        customStat3: 'N/A',
        customStat4: 'N/A',
        actualPrice: basePriceNum
      });
    }
    setDisplayedTokens(Object.values(rows.filter(row => row.symbol !== 'USDC').reduce((acc: any, curr: any) => {
      if (!acc[curr.baseToken] || acc[curr.baseToken].actualPrice < curr.actualPrice) {
        acc[curr.baseToken] = curr;
      }
      return acc;
    }, {})))
  }, [data, dataKey]);

  return { loading, error, tokens: displayedTokens, selectedTimeFrame, setSelectedTimeFrame };
};
