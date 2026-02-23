'use client';

import { GET_SWAPS_ORDER_HISTORY } from '@/app/graphql/swap';
import { funnelClient } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import { useWallets } from '@privy-io/react-auth';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TokenIcon } from '../common/tokenIcon.component';
import { TradeHistoryComponent } from '../common/tradeHistoryTable.component';

type TradeStatus = 'FULFILLED' | 'PENDING' | 'FAILED';

interface Trade {
  id: number | string;
  time: string;
  date: string;
  price: number;
  volume?: number;
  fromAmount: number;
  fromSymbol: string;
  fromName: string;
  toAmount: number;
  toSymbol: string;
  toName: string;
  status: TradeStatus;
  sender: string;
  recipient: string;
  chain?: string;
  transxHash: string;
  fromAddress?: string;
  toAddress?: string;
}

const chainOptions = [{ value: 'hyperevm', label: 'Hyper EVM', icon: '/assets/icons/tokens/hype.svg' }];

const statusOptions = [
  { value: 'FULFILLED', label: 'Fulfilled', icon: '/assets/icons/fulfilled.svg', color: '#00FF26' },
  { value: 'PENDING', label: 'Pending', icon: '/assets/icons/pending.svg', color: '#FF5C00' },
  { value: 'FAILED', label: 'Failed', icon: '/assets/icons/cancel.svg', color: '#FF0004' },
];

export default function OrderHistory({
  historyTrigger,
  orderHistoryOpen,
  setOrderHistoryOpen,
}: {
  historyTrigger: number;
  orderHistoryOpen: boolean;
  setOrderHistoryOpen: (open: boolean) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChain, setSelectedChain] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(0);
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0];
  const userAddr = activeWallet?.address?.toLowerCase() ?? '';

  const { loading, error, data, refetch } = useQuery(GET_SWAPS_ORDER_HISTORY, {
    client: funnelClient,
    skip: !activeWallet,
    variables: {
      limit: 6,
      offset: page * 5,
      where: {
        _and: [
          {
            _or: [{ sender: { _eq: userAddr } }, { recipient: { _eq: userAddr } }],
          },
          ...(searchQuery
            ? [
                {
                  _or: [
                    { token0: { symbol: { _ilike: `%${searchQuery}%` } } },
                    { token1: { symbol: { _ilike: `%${searchQuery}%` } } },
                    { transaction_id: { _eq: searchQuery.toLowerCase() } },
                  ],
                },
              ]
            : []),
        ],
      },
    },
  });

  useEffect(() => {
    if (!refetch || !activeWallet) return;
    const timer = setTimeout(() => refetch(), 1000);
    return () => clearTimeout(timer);
  }, [historyTrigger, refetch, activeWallet]);

  const swaps = data?.Swap || [];
  const hasNextPage = swaps.length === 6;

  const fulfilledTrades: Trade[] = useMemo(() => {
    return swaps.slice(0, 5).map((swap: any, index: number) => {
      const dateObj = new Date(Number(swap.timestamp) * 1000);
      const transxHash = swap.transaction_id || '';
      const amount0 = parseFloat(swap.amount0);
      const amount1 = parseFloat(swap.amount1);

      let fromAmount, fromSymbol, fromName, toAmount, toSymbol, toName;

      if (amount0 < 0) {
        fromAmount = Math.abs(amount1);
        fromSymbol = swap.token1.symbol;
        fromName = swap.token1.name;
        toAmount = Math.abs(amount0);
        toSymbol = swap.token0.symbol;
        toName = swap.token0.name;
      } else {
        fromAmount = Math.abs(amount0);
        fromSymbol = swap.token0.symbol;
        fromName = swap.token0.name;
        toAmount = Math.abs(amount1);
        toSymbol = swap.token1.symbol;
        toName = swap.token1.name;
      }

      return {
        id: `${index + 1 + page * 5}`,
        time: dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: dateObj.toLocaleDateString(),
        price: parseFloat(swap.amountUSD || '0'),
        fromAmount,
        fromSymbol,
        fromName,
        toAmount,
        toSymbol,
        toName,
        transxHash,
        status: 'FULFILLED' as TradeStatus,
        sender: swap.sender,
        recipient: swap.recipient,
        chain: 'hyperevm',
        fromAddress: swap.token0.id,
        toAddress: swap.token1.id,
      };
    });
  }, [swaps, page]);

  const fulfilledHashes = useMemo(() => fulfilledTrades.map((t) => t.transxHash), [fulfilledTrades]);
  const localSwaps = [] as any[];

  const localTrades: Trade[] = useMemo(() => {
    return localSwaps.map((swap: any, index: number) => {
      const dateObj = new Date(swap.timestamp);
      return {
        id: `P${index + 1}`,
        time: dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: dateObj.toLocaleDateString(),
        price: swap.price || 0,
        fromAmount: parseFloat(swap.fromAmount) || 0,
        fromSymbol: swap.fromSymbol,
        fromName: swap.fromSymbol,
        toAmount: parseFloat(swap.toAmount) || 0,
        toSymbol: swap.toSymbol,
        toName: swap.toSymbol,
        transxHash: swap.hash,
        status: swap.status as TradeStatus,
        sender: swap.sender || '',
        recipient: swap.recipient || '',
        chain: 'hyperevm',
      };
    });
  }, [localSwaps]);

  const allTrades = useMemo(() => {
    const statusPriority = { PENDING: 3, FAILED: 2, FULFILLED: 1 };
    return [...localTrades, ...fulfilledTrades].sort((a, b) => {
      const pDiff = (statusPriority[b.status] || 0) - (statusPriority[a.status] || 0);
      if (pDiff !== 0) return pDiff;
      return new Date(b.date + ' ' + b.time).getTime() - new Date(a.date + ' ' + a.time).getTime();
    });
  }, [localTrades, fulfilledTrades]);

  const filteredTrades = useMemo(() => {
    let filtered = allTrades;
    if (selectedStatus) filtered = filtered.filter((t) => t.status === selectedStatus);
    if (selectedChain) filtered = filtered.filter((t) => t.chain === selectedChain);
    return filtered;
  }, [allTrades, selectedStatus, selectedChain]);

  const columns = [
    {
      key: 'id',
      label: '',
      width: '50px',
      render: (row: Trade) => <div className="flex items-center gap-4">#{row.id}</div>,
    },
    {
      key: 'time',
      label: 'TIME',
      width: '150px',
      render: (row: Trade) => (
        <div>
          <div className="font-semibold whitespace-nowrap">{row.time}</div>
          <div className="text-muted mt-0.5 text-xs font-medium whitespace-nowrap">{row.date}</div>
        </div>
      ),
    },
    {
      key: 'price',
      label: 'PRICE',
      width: '150px',
      render: (row: Trade) => <span className="font-medium">${formatTokenValue(row.price, '0', 3, 2)}</span>,
    },
    {
      key: 'from',
      label: 'FROM',
      width: '200px',
      render: (row: Trade) => (
        <div className="flex items-center gap-2 font-medium">
          <TokenIcon
            src={null}
            symbol={row.fromSymbol}
            size={8}
          />
          <div>
            {formatTokenValue(row.fromAmount, '0', 4, 2)} {row.fromSymbol}
          </div>
        </div>
      ),
    },
    {
      key: 'to',
      label: 'TO',
      width: '200px',
      render: (row: Trade) => (
        <div className="flex items-center gap-2 font-medium">
          <TokenIcon
            src={null}
            symbol={row.toSymbol}
            size={8}
          />
          <div>
            {formatTokenValue(row.toAmount, '0', 4, 2)} {row.toSymbol}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'ORDER STATUS',
      align: 'right' as const,
      render: (row: Trade) => {
        const statusMeta = statusOptions.find((s) => s.value === row.status);
        return (
          statusMeta && (
            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              href={`https://hyperevmscan.io/tx/${row.transxHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-end gap-2">
              <img
                src={statusMeta.icon}
                alt={statusMeta.label}
                className="h-[18px] w-[18px]"
              />
              <span
                style={{ color: statusMeta.color }}
                className="flex items-center gap-1 text-sm font-semibold uppercase">
                {statusMeta.label}
                <ArrowUpRight
                  size={15}
                  color={'#727272'}
                />
              </span>
            </motion.a>
          )
        );
      },
    },
  ];

  return (
    activeWallet && (
      <TradeHistoryComponent
        title="LATEST TRADES"
        columns={columns}
        rows={filteredTrades}
        loading={loading}
        error={error}
        page={page}
        setPage={setPage}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedChain={selectedChain}
        setSelectedChain={setSelectedChain}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        chainOptions={chainOptions}
        statusOptions={statusOptions}
        hasNextPage={hasNextPage}
        searchPlaceholder="Search by token or hash"
        emptyMessage="No order history found"
        orderHistoryOpen={orderHistoryOpen}
        setOrderHistoryOpen={setOrderHistoryOpen}
      />
    )
  );
}
