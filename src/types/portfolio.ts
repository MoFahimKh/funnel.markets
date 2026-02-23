export type PnlRow = {
  id: string;
  tokenName: string;
  imgURL: string | null;
  tokenSymbol: string;
  tokenAddress: string;
  lastActive: string;
  realizedProfit: {
    value: string | null;
    pct: string;
    isPositive: boolean;
    rawValue: number;
  };
  remaining: { usdtAmount: string; valueToken: string; rawValue: number };
  firstTxTimestamp: string;
  balance: string;
  holdingDuration: string;
  bought: { usdtAmount: string; valueToken: string; rawValue: number };
  sold: { usdtAmount: string; valueToken: string; rawValue: number };
};

export type PnlTableProps = {
  user: {
    wallet: {
      address: string;
    };
  };
  hideSmallBalances: boolean;
};
