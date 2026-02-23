'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { useSpotMeta } from '@/hooks/useSpotMeta'; // Reusing your meta lookup hook
import { useTradeHistoryHl } from '@/hooks/useTradeHistoryHl';
import { useWallets } from '@privy-io/react-auth';
import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { twMerge } from 'tailwind-merge';

function TradeHistoryTable({ searchTerm = '' }: { searchTerm?: string }) {
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';

  const { fills, isLoading } = useTradeHistoryHl(evmAddress);
  const pairMap = useSpotMeta();

  const tableData = useMemo(() => {
    return fills.map((fill: any) => {
      const date = new Date(fill.time);
      const coinSymbol = pairMap[fill.coin] || fill.coin;
      const tradeValue = (parseFloat(fill.px) * parseFloat(fill.sz)).toFixed(2);
      const pnl = parseFloat(fill.closedPnl || '0');

      return {
        time: date.toLocaleString(),
        coin: coinSymbol,
        direction: fill.side === 'B' ? 'Buy' : 'Sell',
        price: fill.px,
        size: `${fill.sz} ${coinSymbol}`,
        tradeValue: `${tradeValue} USDC`,
        fee: `${fill.fee} USDC`,
        closedPnl: pnl,
        hash: fill.hash,
      };
    });
  }, [fills, pairMap]);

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
      render: (value, row) => (
        <div className="ml-10 flex w-20 items-center gap-1.5 text-xs text-white/60">
          {value}
          <a
            href={`https://app.hyperliquid.xyz/explorer/tx/${row.hash}`}
            target="_blank"
            rel="noreferrer">
            <ExternalLink
              size={13}
              className="cursor-pointer text-white/30 transition-colors hover:text-white"
            />
          </a>
        </div>
      ),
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
        <span className={twMerge('text-xs font-semibold', value === 'Buy' ? 'text-[#00FF26]' : 'text-[#FF3B3B]')}>
          {value}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'PRICE',
      align: 'center',
      render: (value) => <span className="text-xs font-medium text-white">{value}</span>,
    },
    {
      key: 'size',
      header: 'SIZE',
      align: 'center',
      render: (value) => <span className="text-xs">{value}</span>,
    },
    {
      key: 'tradeValue',
      header: 'TRADE VALUE',
      align: 'center',
      render: (value) => <span className="text-xs">{value}</span>,
    },
    {
      key: 'fee',
      header: 'FEE',
      align: 'center',
      render: (value) => <span className="text-xs">{value}</span>,
    },
    {
      key: 'closedPnl',
      header: 'CLOSED PNL',
      align: 'center',
      render: (value) => (
        <div className="flex items-center justify-center gap-1 text-xs font-bold">
          <span className={value >= 0 ? 'text-[#00FF26]' : 'text-[#FF3B3B]'}>
            {value > 0 ? '+' : ''}
            {value.toFixed(2)} USDC
          </span>
        </div>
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
        rowClassName="border-b border-white/5 hover:bg-white/5 transition-colors h-14"
        emptyState={<TableEmptyState message="No trade history found." />}
      />
    </div>
  );
}

export default TradeHistoryTable;
