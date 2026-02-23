import React from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { RefreshCw, Clipboard, Star, XSquare } from 'lucide-react';

type PnlRow = {
  tokenName: string;
  tokenSymbol: string;
  lastActive: string;
  unrealized: { value: string; pct: string };
  realizedProfit: { value: string; pct: string };
  totalProfit: { value: string; pct: string };
  balance: string;
  usd: string;
  positionPct: string;
  holdingDuration: string;
  bought: { value: string; avg: string };
  sold: { value: string; avg: string };
  tx30d: number;
};

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-20 text-center text-sm text-[#727272]">
    <XSquare size={48} />
    <p>No buying or selling in the last 30 days.</p>
  </div>
);

const HoldingTable = () => {
  const data: PnlRow[] = [];

  const columns: TableColumn[] = [
    {
      key: 'tokenName',
      header: 'Token',
      width: '1.5fr',
      align: 'partiallyLeft',
      sortable: true,
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-xs font-medium">
            {row.tokenName}
            <Clipboard size={12} className="cursor-pointer" />
            <Star size={12} className="cursor-pointer" />
          </div>
          <div className="text-[10px] text-[#727272]">{row.tokenSymbol}</div>
        </div>
      ),
    },
    {
      key: 'unrealized',
      header: 'Unrealized',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium text-[#00FF00]">
            {row.unrealized.value}
          </span>
          <span className="text-[10px] text-[#00FF00]">
            {row.unrealized.pct}
          </span>
        </div>
      ),
    },
    {
      key: 'realizedProfit',
      header: 'Realized Profit',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium text-[#00FF00]">
            {row.realizedProfit.value}
          </span>
          <span className="text-[10px] text-[#00FF00]">
            {row.realizedProfit.pct}
          </span>
        </div>
      ),
    },
    {
      key: 'totalProfit',
      header: 'TotalProfit',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium text-[#00FF00]">
            {row.totalProfit.value}
          </span>
          <span className="text-[10px] text-[#00FF00]">
            {row.totalProfit.pct}
          </span>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'Balance USD',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'positionPct',
      header: 'Position %',
      width: '0.8fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'holdingDuration',
      header: 'Holding Duration',
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'bought',
      header: 'Bought/Avg',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium">{row.bought.value}</span>
          <span className="text-[10px] text-[#727272]">{row.bought.avg}</span>
        </div>
      ),
    },
    {
      key: 'sold',
      header: 'Sold/Avg',
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, row: PnlRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium">{row.sold.value}</span>
          <span className="text-[10px] text-[#727272]">{row.sold.avg}</span>
        </div>
      ),
    },
    {
      key: 'tx30d',
      header: '30D TXs',
      sortable: false,
      width: '0.8fr',
      align: 'partiallyRight',
      render: (val: number) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      data={data}
      emptyState={<EmptyState />}
      headerClassName="bg-black bg-opacity-20"
    />
  );
};

export default HoldingTable;
