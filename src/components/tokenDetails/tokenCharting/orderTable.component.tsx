'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { useOrderHistory } from '@/hooks/useOrderHistory';
import { useSpotMeta } from '@/hooks/useSpotMeta';
import { useWallets } from '@privy-io/react-auth';
import { useMemo } from 'react';
import { twMerge } from 'tailwind-merge';

const STATUS_LABELS: Record<string, string> = {
  INSUFFICIENTSPOTBALANCEREJECTED: 'INSUFFICIENT SPOT BALANCE',
  MINTRADENTLREJECTED: 'REJECTED',
};

function OrdersTable({ searchTerm = '' }: { searchTerm?: string }) {
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';
  const { orders, isLoading } = useOrderHistory(evmAddress);
  const pairMap = useSpotMeta();

  const tableData = useMemo(() => {
    return orders.map((order: any) => {
      const o = order.order;
      const status = order.status;
      const date = new Date(order.statusTimestamp);

      const coinSymbol = pairMap[o.coin] || o.coin;

      const normalizedStatus = typeof status === 'string' ? status.toUpperCase() : '';
      const parsedStatus = STATUS_LABELS[normalizedStatus] ?? normalizedStatus;

      return {
        time: date.toLocaleString(),
        type: o.orderType || 'Limit',
        coin: coinSymbol,
        direction: o.side === 'B' ? 'Buy' : 'Sell',
        size: o.sz,
        price: o.limitPx === '0' ? 'Market' : o.limitPx,
        status: parsedStatus,
        orderId: o.oid,
      };
    });
  }, [orders, pairMap]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredData = useMemo(() => {
    if (!normalizedSearch) return tableData;
    return tableData.filter((row) =>
      String(row.coin).toLowerCase().includes(normalizedSearch),
    );
  }, [tableData, normalizedSearch]);

  const columns: TableColumn[] = [
    {
      key: 'time',
      header: 'TIME',
      align: 'center',
      render: (value) => <span className="text-xs text-white/70">{value}</span>,
    },
    {
      key: 'type',
      header: 'TYPE',
      align: 'center',
    },
    {
      key: 'coin',
      header: 'COIN',
      align: 'center',
      render: (value) => <span className="text-xs font-bold uppercase">{value} / USDC</span>,
    },
    {
      key: 'direction',
      header: 'DIRECTION',
      align: 'center',
      render: (value) => (
        <span className={twMerge('text-xs font-bold', value === 'Buy' ? 'text-[#00FF26]' : 'text-[#FF3B3B]')}>
          {value}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'SIZE',
      align: 'center',
    },
    // {
    //   key: 'filledSize',
    //   header: 'FILLED SIZE',
    //   align: 'center',
    // },
    {
      key: 'price',
      header: 'PRICE',
      align: 'center',
      render: (value) => <span className="text-xs font-medium text-white">Market</span>,
    },
    {
      key: 'status',
      header: 'STATUS',
      align: 'center',
      render: (value) => (
        <span
          className={twMerge(
            'rounded px-2 py-0.5 text-xs font-bold uppercase',
            value === 'Filled' ? 'bg-[#00FF26]/10 text-[#00FF26]' : 'bg-white/10 text-white/60',
          )}>
          {value}
        </span>
      ),
    },
    {
      key: 'orderId',
      header: 'ORDER ID',
      align: 'center',
      render: (value) => <span className="text-xs">{value}</span>,
    },
  ];

  return (
    <div className="min-h-[200px] w-full flex-1">
      <Table
        columns={columns}
        data={filteredData}
        headerClassName="bg-black bg-opacity-20"
        loading={isLoading}
        skeletonVariant="default"
        className="w-full"
        rowClassName="border-b border-[#454545]/30 hover:bg-white/5 transition-colors"
        emptyState={<TableEmptyState message="No order history found." />}
      />
    </div>
  );
}

export default OrdersTable;
