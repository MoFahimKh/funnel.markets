import React from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { RefreshCw, Clipboard, Star, XSquare } from 'lucide-react';

type ActivityRow = {
  type: string;
  tokenName: string;
  tokenSymbol: string;
  totalUsd: string;
  amount: string;
  mc: string;
  profit: string;
  age: string;
};

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-20 text-center text-sm text-[#727272]">
    <XSquare size={48} />
    <p>No Data</p>
  </div>
);

const ActivityTable = () => {
  const data: ActivityRow[] = [];

  const columns: TableColumn[] = [
    {
      key: 'type',
      header: 'Type',
      width: '1fr',
      align: 'partiallyLeft',
    },
    {
      key: 'token',
      header: 'Token',
      width: '1fr',
      align: 'center',
      render: (_: any, row: ActivityRow) => (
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
      key: 'totalUsd',
      header: (
        <div className="flex items-center gap-1">
          Total USD
          <RefreshCw size={12} className="cursor-pointer" />
        </div>
      ),
      sortable: true,
      width: '1fr',
      align: 'right',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      width: '1fr',
      align: 'right',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'mc',
      header: (
        <div className="flex items-center gap-1">
          MC
          <RefreshCw size={12} className="cursor-pointer" />
        </div>
      ),
      sortable: true,
      width: '1fr',
      align: 'right',
      render: (val: string) => (
        <span className="text-xs font-medium">{val}</span>
      ),
    },
    {
      key: 'profit',
      header: 'Profit',
      width: '1fr',
      align: 'right',
      render: (val: string) => (
        <span className="text-xs font-medium text-[#00FF00]">{val}</span>
      ),
    },
    {
      key: 'age',
      header: 'Age',
      width: '0.8fr',
      align: 'partiallyRight',
      render: (val: string) => (
        <span className="text-xs font-medium text-[#727272]">{val}</span>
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

export default ActivityTable;
