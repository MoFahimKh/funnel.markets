'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@apollo/client';
import { funnelClient } from '@/lib/apolloClient';
import { TradeHistoryComponent } from '../common/tradeHistoryTable.component';
import { ArrowUpRight } from 'lucide-react';
import { TokenIcon } from '../common/tokenIcon.component';
import { GET_OFT_TRANSACTIONS } from '@/app/graphql/bridge';
import { useWallets } from '@privy-io/react-auth';
import { fetchInflightTransactions } from '@/utils/fetchInflightTransactions';
import { formatTokenValue } from '@/utils/formatNumbers';
import { motion } from 'framer-motion';

type TradeStatus = 'FULFILLED' | 'INFLIGHT' | 'FAILED';

interface BridgeTx {
  id?: string | number;
  time: string;
  date: string;
  amountSentUSD: number;
  amountSentLD: number;
  amountReceivedUSD: number;
  amountReceivedLD: number;
  status: TradeStatus;
  transxHash: string;
  token: {
    icon: string | null;
    symbol: string;
    name: string;
    id: string;
  };
  timestamp: string | number;
  srcEid: string;
  dstEid: string;
  sender?: string;
  to?: string;
}

const chainOptions = [
  { value: 'solana', label: 'Solana', icon: '/assets/icons/tokens/sol.svg' },
  {
    value: 'hyperevm',
    label: 'Hyper EVM',
    icon: '/assets/icons/tokens/hype.svg',
  },
];

const layerZeroChains = [
  {
    id: '30168',
    name: 'Solana',
    icon: 'https://dd.dexscreener.com/ds-data/chains/solana.png',
  },
  {
    id: '30367',
    name: 'HyperEVM',
    icon: 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png',
  },
];

const chainEidMap: Record<string, string> = {
  solana: '30168',
  hyperevm: '30367',
};

function getChainIcon(chainId: string | undefined) {
  const chain = layerZeroChains.find((c) => c.id === chainId);
  return chain ? chain.icon : '/assets/icons/unknown-chain.png';
}

const statusOptions = [
  {
    value: 'FULFILLED',
    label: 'Fulfilled',
    icon: '/assets/icons/fulfilled.svg',
    color: '#00FF26',
  },
  {
    value: 'INFLIGHT',
    label: 'Inflight',
    icon: '/assets/icons/pending.svg',
    color: '#FF5C00',
  },
  {
    value: 'FAILED',
    label: 'Failed',
    icon: '/assets/icons/cancel.svg',
    color: '#FF0004',
  },
];

const isNumeric = (s: string) => /^\d+$/.test(s);
const isHex = (s: string) => /^0x[a-fA-F0-9]+$/.test(s);
const isEvenHexLen = (s: string) =>
  s.startsWith('0x') ? (s.length - 2) % 2 === 0 : false;

function buildWhere(
  search: string,
  selectedChain: string | '',
  activeAddress: string | undefined,
): any | undefined {
  const ors: any[] = [];
  const raw = search.trim();

  const ands: any[] = [];
  if (activeAddress) {
    ands.push({
      or: [
        { fromAddress: activeAddress.toLowerCase() },
        { toAddress: activeAddress.toLowerCase() },
      ],
    });
  }

  if (raw.length > 0) {
    const lower = raw.toLowerCase();
    if (!isHex(lower)) {
      ors.push({ token_: { symbol_contains_nocase: lower } });
      ors.push({ token_: { name_contains_nocase: lower } });
    }
    if (isHex(lower) && isEvenHexLen(lower)) {
      ors.push({ token_: { id: lower } });
      ors.push({ fromAddress: lower });
      ors.push({ toAddress: lower });
    }
    if (isHex(lower)) {
      ors.push({ transaction_: { id: lower } });
    }
    if (isNumeric(raw)) {
      ors.push({ srcEid: raw });
      ors.push({ dstEid: raw });
    }
  }

  if (selectedChain) {
    const eid = chainEidMap[selectedChain];
    if (eid) {
      ands.push({ or: [{ srcEid: eid }, { dstEid: eid }] });
    }
  }

  if (ors.length > 0) ands.push({ or: ors });
  if (ands.length === 0) return undefined;
  if (ands.length === 1) return ands[0];
  return { and: ands };
}

export default function BridgeTransxHistory({
  historyTrigger,
  orderHistoryOpen,
  setOrderHistoryOpen,
  transxDetails,
}: {
  orderHistoryOpen: boolean;
  setOrderHistoryOpen: (open: boolean) => void;
  historyTrigger: number;
  transxDetails?: {
    hash: string | number;
    status: string;
  };
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChain, setSelectedChain] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(0);
  const [inflightTx, setInflightTx] = useState<BridgeTx[]>([]);
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0];

  const where = useMemo(
    () => buildWhere(searchQuery, selectedChain, activeWallet?.address),
    [searchQuery, selectedChain, activeWallet?.address],
  );

  const { loading, error, data, refetch } = useQuery(GET_OFT_TRANSACTIONS, {
    client: funnelClient,
    skip: !activeWallet,
    variables: { first: 6, skip: page * 5, where },
  });

  useEffect(() => {
    if (!refetch || !activeWallet) return;
    const timer = setTimeout(() => refetch(), 3000);
    return () => clearTimeout(timer);
  }, [historyTrigger, refetch, activeWallet]);

  useEffect(() => {
    const fetchAndFormatInflight = async () => {
      if (!activeWallet || !transxDetails?.hash) {
        setInflightTx([]);
        return;
      }

      if (transxDetails.status === 'FULFILLED') {
        setInflightTx((prevTx) =>
          prevTx.filter((tx) => tx.transxHash !== transxDetails.hash),
        );
        return;
      }

      if (transxDetails.status === 'INFLIGHT') {
        try {
          const inflightTransactions = await fetchInflightTransactions(
            transxDetails.hash.toString(),
          );

          if (inflightTransactions.length > 0) {
            const formattedInflight = inflightTransactions.map((tx: any) => ({
              time: new Date(tx.sendTimestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              date: new Date(tx.sendTimestamp).toLocaleDateString(),
              amountSentUSD: tx.usdValue,
              amountSentLD: parseFloat(tx.amount || 0),
              amountReceivedUSD: tx.usdValue,
              amountReceivedLD: parseFloat(tx.amount || 0),
              status: 'INFLIGHT' as const,
              transxHash: tx.hash,
              token: {
                symbol: 'Tokabu',
                name: 'The Spirit Of Gambling',
                id: '',
                icon: '/assets/icons/tokens/tokabu.png',
              },
              timestamp: tx.sendTimestamp,
              srcEid: String(tx.srcEid),
              dstEid: String(tx.dstEid),
              sender: '',
            }));

            setInflightTx((prevTx) => {
              const newHashes = new Set(
                formattedInflight.map((tx) => tx.transxHash),
              );
              const filteredPrevTx = prevTx.filter(
                (tx) => !newHashes.has(tx.transxHash),
              );
              return [...filteredPrevTx, ...formattedInflight];
            });
          } else {
            setInflightTx((prevTx) =>
              prevTx.filter((tx) => tx.transxHash !== transxDetails.hash),
            );
          }
        } catch (err) {
          console.error('Error fetching inflight transactions:', err);
        }
      }
    };
    fetchAndFormatInflight();
  }, [activeWallet, historyTrigger]);

  const fulfilledTrades: BridgeTx[] = useMemo(() => {
    const events = data?.oftevents || [];
    const pageEvents = events.slice(0, 5);

    return pageEvents.map((evt: any) => {
      const dateObj = new Date(Number(evt.timestamp) * 1000);
      return {
        time: dateObj.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        date: dateObj.toLocaleDateString(),
        amountSentUSD: parseFloat(evt.amountSentUSD || 0),
        amountSentLD: parseFloat(evt.amountSentLD || 0),
        amountReceivedUSD: parseFloat(evt.amountReceivedUSD || 0),
        amountReceivedLD: parseFloat(evt.amountReceivedLD || 0),
        status: 'FULFILLED' as const,
        transxHash: evt.transaction?.id,
        token: evt.token,
        timestamp: evt.timestamp,
        srcEid: String(evt.srcEid),
        dstEid: String(evt.dstEid),
        sender: evt.fromAddress,
        to: evt.toAddress,
      };
    });
  }, [data?.oftevents, page]);

  const hasNextPage = (data?.oftevents?.length || 0) === 6;

  const allTrades = useMemo(() => {
    const statusPriority = { INFLIGHT: 3, FULFILLED: 2, FAILED: 1 };
    let arr = [...inflightTx, ...fulfilledTrades];

    if (selectedStatus) {
      arr = arr.filter((t) => t.status === selectedStatus);
    }

    const sorted = arr.sort((a, b) => {
      const pDiff =
        (statusPriority[b.status] || 0) - (statusPriority[a.status] || 0);
      if (pDiff !== 0) return pDiff;
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });

    return sorted.map((trade, idx) => ({
      ...trade,
      id: idx + 1 + page * 5,
    }));
  }, [inflightTx, fulfilledTrades, selectedStatus, page]);

  const columns = [
    {
      key: 'id',
      label: '',
      width: '50px',
      render: (row: BridgeTx) => (
        <div className="flex gap-4 items-center">
          <div>#{row.id}</div>
        </div>
      ),
    },
    {
      key: 'time',
      label: 'TIME',
      render: (row: BridgeTx) => (
        <div className="flex gap-4 items-center">
          <div className="flex flex-col">
            <span className="font-semibold">{row.time}</span>
            <span className="text-muted text-xs mt-0.5 font-medium">
              {row.date}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'token',
      label: 'TOKEN',
      width: '200px',
      render: (row: BridgeTx) => (
        <div className="flex items-center gap-2">
          <TokenIcon src={row.token.icon} symbol={row.token.symbol} />

          <div className="flex flex-col">
            <span className="font-semibold">{row.token.symbol}</span>
            <span className="text-gray-400 text-xs">{row.token.name}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'sent',
      width: '200px',
      label: 'SENT',
      render: (row: BridgeTx) => (
        <div className="flex items-center gap-3">
          <div className="relative w-8 h-8">
            <TokenIcon src={row.token.icon} symbol={row.token.symbol} />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-[#1F1F1F] flex items-center justify-center">
              <img
                src={getChainIcon(row.srcEid)}
                className="w-2 h-2 rounded-full"
              />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-medium">
              {row.amountSentLD} {row.token.symbol}
            </span>
            {row.amountSentUSD != 0 && (
              <span className="text-gray-400 text-xs">
                $ {formatTokenValue(row.amountSentUSD, '0.00', 4, 2)}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'received',
      width: '200px',
      label: 'RECEIVED',
      render: (row: BridgeTx) => (
        <div className="flex items-center gap-3">
          <div className="relative w-8 h-8">
            <TokenIcon src={row.token.icon} symbol={row.token.symbol} />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-[#1F1F1F] flex items-center justify-center">
              <img
                src={getChainIcon(row.dstEid)}
                className="w-2 h-2 rounded-full"
              />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-medium">
              {row.amountReceivedLD} {row.token.symbol}
            </span>
            {row.amountReceivedUSD != 0 && (
              <span className="text-gray-400 text-xs">
                $ {formatTokenValue(row.amountReceivedUSD, '0.00', 4, 2)}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'STATUS',
      align: 'right' as const,
      render: (row: BridgeTx) => {
        const statusMeta = statusOptions.find((s) => s.value === row.status);
        return (
          statusMeta && (
            <div className="flex items-center justify-end gap-2">
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href={`https://layerzeroscan.com/tx/${row.transxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 items-center justify-end"
              >
                <img
                  src={statusMeta.icon}
                  alt={statusMeta.label}
                  className="w-[18px] h-[18px]"
                />
                <span
                  style={{ color: statusMeta.color }}
                  className="flex gap-1 items-center text-sm font-semibold uppercase"
                >
                  {statusMeta.label}

                  <ArrowUpRight
                    size={15}
                    color={'#727272'}
                    className="shrink-0 flex-none"
                  />
                </span>
              </motion.a>
            </div>
          )
        );
      },
    },
  ];

  return (
    activeWallet && (
      <TradeHistoryComponent
        title="LATEST BRIDGE TRANSACTIONS"
        columns={columns}
        rows={allTrades}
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
        emptyMessage="No bridge transactions found"
        orderHistoryOpen={orderHistoryOpen}
        setOrderHistoryOpen={setOrderHistoryOpen}
      />
    )
  );
}
