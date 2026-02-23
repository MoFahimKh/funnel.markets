'use client';
import React, { useMemo, useState, useEffect } from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { useLazyQuery } from '@apollo/client';
import { GET_ENVIO_TOP_TOKEN_TRADERS } from '@/app/graphql/queries';
import { envoiClient } from '@/lib/apolloClient';
import {
  parseCurrency,
  sortWithNA,
  parseHoldDuration,
} from '@/config/tableUtils';
import { formatAddressShort } from '@/helper/tokenHelper';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { TraderFilter } from './filters/tradersTableFilters';
import { useParams } from 'next/navigation';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useBulkUserIdentity } from '@/hooks/useBulkUserIdentity';
import { Tooltip } from '@/components/common/tooltip';

const formatDuration = (sec: string | number | undefined) => {
  if (sec === undefined) return 'N/A';
  const s = Number(sec);
  if (isNaN(s) || s === 0) return 'N/A';
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${Math.round(s / 60)}M`;
  if (s < 86400) return `${Math.round(s / 3600)}H`;
  return `${Math.round(s / 86400)}D`;
};

interface TradersTableProps {
  poolId: string;
  poolType: 'v2' | 'v3';
  primaryTokenSymbolRef?: string;
}

interface TraderActivity {
  trader: string;
  txCount?: string;
  buyCount?: string;
  sellCount?: string;
  boughtUSD?: string;
  soldUSD?: string;
  pnlUSD?: string;
  pnlPercent?: string;
  holdingDurationSeconds?: string;
  boughtTokenAmount?: string;
  soldTokenAmount?: string;
  avgPriceBought?: string;
  avgPriceSold?: string;
  firstTxTimestamp?: string;
  lastTxTimestamp?: string;
  token?: {
    id?: string;
    derivedETH?: string;
  };
}

interface TraderActivityQueryData {
  TokenTraderActivity: TraderActivity[];
  Bundle: { ethPriceUSD?: string; ethPrice?: string }[];
}

interface TraderActivityQueryVars {
  tokenId: string;
  first?: number;
}

interface TraderRow {
  id: string;
  fullAddress: string;
  trader: string;
  tooltipName?: string;
  displayName?: string | null;
  position: string;
  bought: string;
  sold: string;
  pnlUsd: string;
  pnlPercent: string;
  unrealized: string;
  holdTime: string;
  pnlValueForColor: number;
}

export const TradersTable: React.FC<TradersTableProps> = ({ poolType: _poolType }) => {
  void _poolType;
  const params = useParams();
  const [traderAddressFilter, setTraderAddressFilter] = useState('');

  const tokenId = useMemo(() => {
    const id = (params as any)?.tokenId;
    return typeof id === 'string' ? id : Array.isArray(id) ? id[0] : null;
  }, [params]);

  const envPrefix = process.env.NEXT_PUBLIC_ENVIO_CHAIN_PREFIX ?? '999';
  const prefixedTokenId = useMemo(() => {
    if (!tokenId) return null;
    const normalized = tokenId.toLowerCase();
    if (normalized.includes('-')) {
      return normalized;
    }
    return `${envPrefix}-${normalized}`;
  }, [tokenId, envPrefix]);

  const [
    loadTraderStats,
    { data: traderData, loading: traderLoading, error: traderError },
  ] = useLazyQuery<TraderActivityQueryData, TraderActivityQueryVars>(
    GET_ENVIO_TOP_TOKEN_TRADERS,
    {
      client: envoiClient,
      fetchPolicy: 'network-only',
    },
  );

  useEffect(() => {
    if (prefixedTokenId) loadTraderStats({ variables: { tokenId: prefixedTokenId, first: 15 } });
  }, [prefixedTokenId, loadTraderStats]);

  const traderAddresses = useMemo(() => {
    if (!traderData) return [];
    const stats: TraderActivity[] = traderData.TokenTraderActivity;
    if (!stats) return [];

    const addresses = new Set(stats.map((s) => s.trader.toLowerCase()));
    return Array.from(addresses);
  }, [traderData]);

  const {
    loading: namesLoading,
    getLabel,
    getTooltip,
  } = useBulkUserIdentity(traderAddresses);

  const rows: TraderRow[] = useMemo<TraderRow[]>(() => {
    if (!traderData || !tokenId) return [];

    const bundle = traderData.Bundle?.[0];
    const ethPriceUSD = Number(bundle?.ethPriceUSD ?? bundle?.ethPrice ?? 0);

    const stats: TraderActivity[] = traderData.TokenTraderActivity ?? [];

    const toNum = (v: string | number | undefined) => {
      const n = Number(v ?? 0);
      return Number.isFinite(n) ? n : 0;
    };

    const fmtUSD = (v: number) => '$' + formatTokenValue(v);

    return stats
      .map((s: TraderActivity, i: number): TraderRow => {
        const addr = s.trader;
        const addrLower = addr.toLowerCase();
        const pnlNum = toNum(s.pnlUSD);

        const boughtTok = toNum(s.boughtTokenAmount);
        const soldTok = toNum(s.soldTokenAmount);
        const holdings = boughtTok - soldTok;

        const derivedETH = toNum(s.token?.derivedETH);
        const tokenUsd = derivedETH * ethPriceUSD;

        const avgBuyRaw = toNum(s.avgPriceBought);
        const avgBuy =
          Number.isFinite(avgBuyRaw) && avgBuyRaw > 0
            ? avgBuyRaw
            : boughtTok > 0
            ? toNum(s.boughtUSD) / (boughtTok || 1)
            : 0;

        const hasPositiveHoldings = holdings > 0;
        const marketValue = hasPositiveHoldings ? holdings * tokenUsd : 0;
        const costBasis = hasPositiveHoldings ? holdings * avgBuy : 0;
        const unrealized = hasPositiveHoldings ? marketValue - costBasis : 0;

        const holdDuration = Number(s.holdingDurationSeconds || 0);

        const label = getLabel(addrLower);
        const tooltip = getTooltip(addrLower) || '';

        return {
          id: `${addr}-${tokenId}-${i}`,
          fullAddress: addr,
          trader: formatAddressShort(addr),
          tooltipName: tooltip,
          displayName: label ?? null,
          position: hasPositiveHoldings ? formatTokenValue(holdings) as string : '0',
          bought: fmtUSD(toNum(s.boughtUSD)),
          sold: fmtUSD(toNum(s.soldUSD)),
          pnlUsd: fmtUSD(pnlNum),
          pnlPercent: (() => {
            const v = Number(s.pnlPercent);
            return Number.isFinite(v) ? `${v.toFixed(2)}%` : 'N/A';
          })(),
          unrealized: fmtUSD(unrealized),
          holdTime: formatDuration(holdDuration),
          pnlValueForColor: pnlNum,
        };
      })
      .filter((r) => {
        if (!traderAddressFilter.trim()) return true;
        const searchTerm = traderAddressFilter.trim().toLowerCase();
        const addressMatch = r.fullAddress.toLowerCase().includes(searchTerm);
        const nameMatch = r.displayName
          ? r.displayName.toLowerCase().includes(searchTerm)
          : false;
        const shortMatch = r.trader.toLowerCase().includes(searchTerm);
        return addressMatch || nameMatch || shortMatch;
      });
  }, [traderData, tokenId, traderAddressFilter, getLabel, getTooltip]);

  const columns: TableColumn[] = useMemo(
    () => [
      {
        key: 'trader',
        header: (
          <TraderFilter
            traderAddressFilter={traderAddressFilter}
            onFilterChange={setTraderAddressFilter}
          />
        ),
        width: '1.5fr',
        align: 'center',
        render: (v, r) => {
          const label = namesLoading ? r.trader : r.displayName || r.trader;

          // Disabled temporary hl/Hype names
          // return (
          //   <Tooltip text={r.tooltipName || r.fullAddress} placement="right">
          //     <a
          //       href={`https://hyperevmscan.io/address/${r.fullAddress}`}
          //       target="_blank"
          //       rel="noopener noreferrer"
          //       className="underline text-xs hover:text-blue-400"
          //     >
          //       {label}
          //     </a>
          //   </Tooltip>
          // );
          return (
            <a
              href={`https://hyperevmscan.io/address/${r.fullAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-xs hover:text-blue-400"
            >
              {r.trader}
            </a>
          );
        },
      },
      {
        key: 'bought',
        header: 'BOUGHT',
        sortable: false,
        width: '1fr',
        align: 'center',
        render: (v) => <span className="text-xs">{v}</span>,
        sorter: (a, b) => sortWithNA(a.bought, b.bought, 'asc', parseCurrency),
      },
      {
        key: 'sold',
        header: 'SOLD',
        sortable: false,
        width: '1fr',
        align: 'center',
        render: (v) => <span className="text-xs">{v}</span>,
        sorter: (a, b) => sortWithNA(a.sold, b.sold, 'asc', parseCurrency),
      },
      {
        key: 'pnlUsd',
        header: 'PNL USD',
        sortable: false,
        width: '1fr',
        align: 'center',
        render: (_: any, r: any) => (
          <div className="text-center">
            <span
              className={`text-xs font-medium ${
                (r.pnlValueForColor ?? 0) >= 0
                  ? 'text-[#00FF00]'
                  : 'text-[#FF0000]'
              }`}
            >
              {r.pnlUsd}
            </span>
            {r.pnlPercent !== 'N/A' && (
              <div className="text-xxs">({r.pnlPercent})</div>
            )}
          </div>
        ),
        sorter: (a, b) => sortWithNA(a.pnlUsd, b.pnlUsd, 'asc', parseCurrency),
      },
      {
        key: 'unrealized',
        header: 'UNREALIZED',
        width: '1fr',
        align: 'center',
        render: (v) => (
          <span className={`text-xs ${v !== 'N/A' ? '' : 'text-gray-400'}`}>
            {v}
          </span>
        ),
        sorter: (a, b) =>
          sortWithNA(a.unrealized, b.unrealized, 'asc', parseCurrency),
      },
      {
        key: 'holdTime',
        header: 'HOLD TIME',
        sortable: false,
        width: '0.8fr',
        align: 'center',
        render: (v) => <span className="text-xs">{v}</span>,
        sorter: (a, b) =>
          sortWithNA(a.holdTime, b.holdTime, 'asc', parseHoldDuration),
      },
    ],
    [traderAddressFilter],
  );

  if (!tokenId)
    return (
      <div className="py-4 text-center text-muted">No target token found.</div>
    );

  if (traderError)
    return (
      <div className="py-4 text-center text-red-500">
        Traders error: {traderError.message}
      </div>
    );

  return (
    <Table
      columns={columns}
      data={rows}
      headerClassName="bg-black bg-opacity-20"
      className="w-full h-full"
      maxHeight="h-full"
      loading={traderLoading}
      emptyState={
        <TableEmptyState message="No traders match the current filters." />
      }
    />
  );
};
