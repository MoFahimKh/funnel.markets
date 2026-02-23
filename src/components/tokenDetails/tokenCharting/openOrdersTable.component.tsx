'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { useOpenOrders } from '@/hooks/useOpenOrders';
import { useSpotMeta } from '@/hooks/useSpotMeta';
import { useWallets } from '@privy-io/react-auth';
import { useMemo } from 'react';
import { twMerge } from 'tailwind-merge';

function OpenOrdersTable({ searchTerm = '' }: { searchTerm?: string }) {
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';

  const { openOrders, isLoading } = useOpenOrders(evmAddress);
  const pairMap = useSpotMeta();

  const tableData = useMemo(() => {
    return openOrders.map((order: any) => {
      const date = new Date(order.timestamp);
      const coinSymbol = pairMap[order.coin] || order.coin;

      return {
        time: date.toLocaleString(),
        type: 'Limit', // Default for open orders
        coin: coinSymbol,
        direction: order.side === 'B' ? 'Buy' : 'Sell',
        size: order.sz,
        price: order.limitPx,
        orderId: order.oid,
      };
    });
  }, [openOrders, pairMap]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredData = useMemo(() => {
    if (!normalizedSearch) return tableData;
    return tableData.filter((row) =>
      [row.coin].filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(normalizedSearch),
        ),
    );
  }, [tableData, normalizedSearch]);

  const columns: TableColumn[] = [
    {
      key: 'time',
      header: 'TIME',
      align: 'center',
      render: (value) => <span className="text-xs text-white/60">{value}</span>,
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
      render: (value) => <span className="text-xs font-bold uppercase">{value}/USDC</span>,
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
    {
      key: 'price',
      header: 'PRICE',
      align: 'center',
      render: (value) => <span className="text-xs font-medium text-white">{value}</span>,
    },
    {
      key: 'actions',
      header: 'ACTIONS',
      align: 'center',
      render: (_, row) => (
        <button
          onClick={() => console.log('Cancel Order:', row.orderId)}
          className="rounded border border-[#FF3B3B]/30 px-3 py-1 text-xs font-bold text-[#FF3B3B] uppercase transition-colors hover:bg-[#FF3B3B]/10">
          Cancel
        </button>
      ),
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
        rowClassName="border-b border-white/5 hover:bg-white/5 transition-colors h-10"
        emptyState={<TableEmptyState message="No open orders found." />}
      />
    </div>
  );
}

export default OpenOrdersTable;
