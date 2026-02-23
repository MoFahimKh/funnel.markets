export type TokenRow = {
  id: string;
  tokenName: string;
  quoteTokenSymbol: string;
  quoteTokenName: string;
  tokenSymbol: string;
  address: string;
  iconUrl: string;
  hasWebsite: boolean;
  isLive: boolean;
  age: string;
  liq: string;
  initial: string;
  liqTime: string;
  poolLiquidityUSD: string;
  mcap: string;
  holders: number;
  txCount: number;
  txIn: string;
  txOut: string;
  vol1h: string;
  price: string;
  pct1M: string;
  pct5M: string;
  pct1H: string;
};

export type NewPairRow = {
  id: string;
  tokenName: string;
  tokenSymbol: string;
  address: string;
  iconUrl: string;
  hasWebsite: boolean;
  isLive: boolean;
  age: string;
  liq: string;
  mcap: string;
  bluechipPct: string;
  holders: string;
  smart: string;
  kol: string;
  tx24hCount: string;
  tx24hIn: string;
  tx24hOut: string;
  vol24h: string;
  price: string;
  pct1M: string;
  pct5M: string;
  pct1H: string;
  pct1MColor?: string;
  pct5MColor?: string;
  pct1HColor?: string;
};

export interface NewPairTokensTableProps {
  dataSourceType: 'v2' | 'v3';
  buyAmount: string;
  setBuyAmount: (value: string) => void;
}
