import { Table, TableColumn } from '@/components/common/table.component';
import { Clipboard, Star, Share2 } from 'lucide-react';

type TokenHoldingsRow = {
  tokenName: string;
  tokenSymbol: string;
  lastActive: string;
  unrealizedValue: string;
  unrealizedPct: string;
  totalProfitValue: string;
  totalProfitPct: string;
  balance: string;
  hype: string;
  boughtValue: string;
  boughtAvg: string;
  soldValue: string;
  soldAvg: string;
  actionType: 'SELL' | 'GO_TO_BOT';
};

export const TokenHoldingsTable = () => {
  const data: TokenHoldingsRow[] = Array.from({ length: 25 }, (_, i) => ({
    tokenName: 'ACT',
    tokenSymbol: 'XYZ5…ABC',
    lastActive: '8D',
    unrealizedValue: '+0.2314 SOL',
    unrealizedPct: '+1.5%',
    totalProfitValue: '+0.2314 SOL',
    totalProfitPct: '+1.5%',
    balance: '0.013 SOL',
    hype: '2.3%',
    boughtValue: '0.013 SOL',
    boughtAvg: '0.013 SOL',
    soldValue: '0 SOL',
    soldAvg: '0 SOL',
    actionType: i === 2 ? 'GO_TO_BOT' : 'SELL',
  }));

  const columns: TableColumn[] = [
    {
      key: 'tokenName',
      header: 'TOKEN',
      width: '1.5fr',
      align: 'partiallyLeft',
      sortable: true,
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-1 text-sm font-medium">
            {row.tokenName}
            <Clipboard size={11} className="cursor-pointer text-muted" />
            <Star size={11} className="cursor-pointer text-muted" />
          </div>
          <span className="text-xs font-medium text-[#727272]">
            {row.lastActive}
          </span>
        </div>
      ),
    },
    {
      key: 'unrealizedValue',
      header: 'UNREALIZED',
      sortable: true,
      width: '1.2fr',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium text-[#00FF00]">
            {row.unrealizedValue}
          </span>
          <span className="text-[10px] text-[#00FF00]">
            {row.unrealizedPct}
          </span>
        </div>
      ),
    },
    {
      key: 'totalProfitValue',
      header: 'TOTAL PROFIT',
      sortable: true,
      width: '1.2fr',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium text-[#00FF00]">
            {row.totalProfitValue}
          </span>
          <span className="text-[10px] text-[#00FF00]">
            {row.totalProfitPct}
          </span>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'BAL – HYPE',
      width: '1fr',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-start text-sm">
          <span className="font-medium">{row.balance}</span>
        </div>
      ),
    },
    {
      key: 'boughtValue',
      header: 'BOUGHT – AVG',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-center text-sm">
          <span className="font-medium">{row.boughtValue}</span>
        </div>
      ),
    },
    {
      key: 'soldValue',
      header: 'SOLD – AVG',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex flex-col items-center text-sm">
          <span className="font-medium">{row.soldValue}</span>
        </div>
      ),
    },
    {
      key: 'actionType',
      header: 'ACTION',
      width: '1.2fr',
      align: 'partiallyRight',
      render: (_: any, row: TokenHoldingsRow) => (
        <div className="flex items-center justify-end gap-2">
          <Share2 className="text-[#727272] cursor-pointer" size={13} />
          <p className="text-sm text-muted font-medium">Share</p>
          {row.actionType === 'SELL' ? (
            <button className="px-2 py-2 bg-[#00ff3744] text-[#00C220] rounded-default text-xxs font-semibold flex items-center gap-1 ml-2">
              <img
                src="/assets/icons/sell.svg"
                alt="sell"
                className="w-3.5 h-3.5 object-contain"
              />
              SELL 100%
            </button>
          ) : (
            <button className="px-2 py-2 bg-[#00435C] text-[#40B3E0] rounded-default text-xxs font-semibold flex items-center gap-1 ml-2">
              <img
                src="/assets/icons/telegram.svg"
                alt="sell"
                className="w-3.5 h-3.5 object-contain"
              />
              GO TO BOT
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      data={data}
      className="w-full h-full"
      maxHeight="h-full"
      headerClassName="bg-black bg-opacity-20"
    />
  );
};
