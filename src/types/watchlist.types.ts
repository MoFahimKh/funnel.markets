export const TIMEFRAMES_WATCHLIST = ['1M', '5M', '1H', '24H'] as const;
export type WatchListTimeFrame = (typeof TIMEFRAMES_WATCHLIST)[number];

export interface DisplayToken {
  id: string;
  name: string;
  baseToken: string;
  symbol: string;
  volume: string;
  price: string;
  change: string;
  changeColor: string;
  imageUrl: string | null;
  marketCapString: string;
  holderCountString: string;
  txCountLastPeriodString: string;
  buySellRatio: { buy: number; sell: number };
  volumeLastPeriodString: string;
  tokenAddressFull: string;
  addressShort: string;
  ageString: string;
  circularProgressValue: number;
  customStat1: string;
  customStat2: string;
  customStat3: string;
  customStat4: string;
  actualPrice?: number
}

export type PoolLike = {
  id: string;
  volumeUSD?: string;
  txCount?: string;
  tvlUSD?: string;
  token0CloseUSD?: string;
  token1CloseUSD?: string;
  token0OpenUSD?: string;
  token1OpenUSD?: string;
  pool: {
    id: string;
    feeTier: string;
    token0Price?: string;
    token1Price?: string;
    token0: { id: string; symbol: string; decimals: string };
    token1: { id: string; symbol: string; decimals: string };
  };
};

export interface TrendingPoolsQueryData {
  PoolDayData?: PoolLike[];
  PoolHourData?: PoolLike[];
  PoolFiveMinuteData?: PoolLike[];
  PoolOneMinuteData?: PoolLike[];
}

export interface TrendingPoolsVars {
  count: number;
  dateAfter?: number;
  timestampAfter?: number;
}
