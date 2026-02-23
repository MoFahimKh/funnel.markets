export interface TokenTimeData {
  id: string;
  open?: string;
  close?: string;
  priceUSD?: string;
  volumeUSD?: string;
  txCount?: string;
  dailyTxns?: string;
  buyCount?: string;
  sellCount?: string;
  periodStartUnix?: string;
  date?: string;
}
export interface TokenDetailForTable {
  id: string;
  src: string;
  name?: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  derivedETH?: string;
  imageUrl?: string;
  totalValueLockedUSD?: string;
  totalLiquidity?: string;
  tradeVolumeUSD?: string;
  volumeUSD?: string;
  holderCount?: string;

  tokenHourData: TokenTimeData[];
  tokenFiveMinuteData: TokenTimeData[];
  tokenOneMinuteData: TokenTimeData[];
}
export interface TokenDayDataTrending {
  id: string;
  date: string;
  open?: string;
  close?: string;
  priceUSD?: string;
  volumeUSD?: string;
  txCount?: string;
  dailyTxns?: string;

  token: TokenDetailForTable;
}
export interface TrendingBundleData {
  ethPriceUSD?: string;
  ethPrice?: string;
}
export interface TrendingTokensQueryData {
  tokenDayDatas: TokenDayDataTrending[];
  bundles?: TrendingBundleData[];
}
export interface TrendingTokensQueryVars {
  count: number;
  dateAfter: number;
  skip?: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
}

export interface HolderCountData {
  erc20Contract?: { id: string; holderCount?: string };
}
export interface HolderCountVars {
  tokenId: string;
}

export type TrendingRow = {
  id: string;
  tokenId: string;
  src: string;
  counterSymbol?: string;
  tokenName: string;
  poolAddressShort: string;
  tokenSymbol: string;
  address: string;
  feeTier: string;
  iconUrl: string;
  // hasWebsite: boolean;
  isLive: boolean;
  age: string;
  liq: {
    val: string;
    raw: number;
  };
  mcap: {
    val: string;
    raw: number;
  };
  // bluechipPct: string;
  holders: {
    val: string;
    raw: number;
  };
  // smart: string;
  // kol: string;
  tx24hCount: {
    val: string;
    raw: number;
  };
  tx24hIn?: {
    val: string;
    raw: number;
  };
  tx24hOut?: {
    val: string;
    raw: number;
  };
  vol24h: {
    val: string;
    raw: number;
  };
  price: {
    val: string;
    raw: number;
  };
  pct1M: {
    val: string;
    raw: number;
    color?: string;
    loading?: boolean;
  };
  pct5M: {
    val: string;
    color?: string;
    loading?: boolean;
    raw: number;
  };
  pct1H: {
    val: string;
    color?: string;
    loading?: boolean;
    raw: number;
  };
  pct1MColor?: string;
  pct5MColor?: string;
  pct1HColor?: string;
};

export interface TrendingTokensTableProps {
  dataSourceType: 'v2' | 'v3';
  buyAmount: string;
  setBuyAmount: (amount: string) => void;
  onNavigate?: () => void;
}

export interface AuditCellProps {
  tokenId: string;
}

export interface DeployerBalance {
  valueExact: string;
  contract: { id: string };
}

export interface HolderCountsData {
  erc20Contracts: { id: string; holderCount: string }[];
}

export interface HolderCountsVars {
  tokenIds: string[];
}
