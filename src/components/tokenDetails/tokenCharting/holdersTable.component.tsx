'use client';

import { GET_ENVIO_TOKEN_HOLDER_LEADERBOARD } from '@/app/graphql/queries';
import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { Table, TableColumn } from '@/components/common/table.component';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { parseCurrency, sortWithNA } from '@/config/tableUtils';
import { formatAddressShort } from '@/helper/tokenHelper';
import { useBulkUserIdentity } from '@/hooks/useBulkUserIdentity';
import { envoiClient } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import { fetchNativeHypeBalances } from '@/utils/multicall';
import { useQuery } from '@apollo/client';
import React, { useEffect, useMemo, useState } from 'react';
import { AddressFilter } from './filters/commonFilters';

const formatCurrency = (
  valueStr: string | number | undefined,
  defaultVal: string = 'N/A',
  precision: number = 2,
): string => {
  const value = Number(valueStr);
  if (valueStr === undefined || valueStr === null || isNaN(value)) return defaultVal;
  return `$${formatTokenValue(value, '0', precision)}`;
};

const formatPnlCurrency = (valueStr: string | number | undefined, defaultVal: string = '$0'): string => {
  const value = Number(valueStr);
  if (valueStr === undefined || valueStr === null || isNaN(value)) return defaultVal;
  return `$${formatTokenValue(Math.abs(value), '0', 2)}`;
};
const formatTimeAgo = (timestampStr: string | undefined): string => {
  if (!timestampStr) return '-';

  try {
    const timestamp = parseInt(timestampStr);
    if (isNaN(timestamp)) return '-';

    const now = Math.floor(Date.now() / 1000);
    const diffSeconds = now - timestamp;

    if (diffSeconds < 0) return '-';
    if (diffSeconds < 60) return `${diffSeconds}s ago`;
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
    return `${Math.floor(diffSeconds / 86400)}d ago`;
  } catch {
    return '-';
  }
};
const HOLDER_TABLE_SIZE = 25;
const HOLDER_QUERY_LIMIT = 1000;

const safeNumber = (value: string | number | null | undefined, fallback = 0): number => {
  if (value === null || value === undefined) return fallback;
  const parsed = typeof value === 'string' ? parseFloat(value) : Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// --- TypeScript Interfaces ---
interface EnvioTokenMetadata {
  id: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  derivedETH?: string;
}

interface EnvioTokenTraderActivity {
  trader: string;
  boughtTokenAmount?: string;
  soldTokenAmount?: string;
  boughtUSD?: string;
  soldUSD?: string;
  pnlUSD?: string;
  avgPriceBought?: string;
  avgPriceSold?: string;
  lastTxTimestamp?: string;
}

interface EnvioHolderLeaderboardData {
  Token: EnvioTokenMetadata[];
  TokenTraderActivity: EnvioTokenTraderActivity[];
  Bundle: { ethPriceUSD?: string }[];
}

interface EnvioHolderLeaderboardVars {
  tokenId: string;
  limit?: number;
}

type HolderRow = {
  id: string; // holderAddress
  holder: string;
  holderFullAddress: string;
  displayName?: string | null;
  tooltipName?: string;
  ownedPct: string;
  ownedValue: string;
  sol: string;
  solSub: string;
  source: string;
  time: string;
  bought: string;
  sold: string;
  pnlUsd: string;
  active: string;
  pnlValueForColor?: number;
  netTokens?: number;
  boughtUsdRaw?: number;
  soldUsdRaw?: number;
};

interface HoldersTableProps {
  tokenId: string;
  poolType: 'v2' | 'v3';
  currentTokenPriceUSD?: number;
}

export const HoldersTable: React.FC<HoldersTableProps> = ({ tokenId, poolType, currentTokenPriceUSD }) => {
  const [holderAddressFilter, setHolderAddressFilter] = useState<string>('');
  const [tableData, setTableData] = useState<HolderRow[]>([]);
  const [holderAddresses, setHolderAddresses] = useState<string[]>([]);
  const [headerStats, setHeaderStats] = useState({
    topOwnedPct: '-',
    topAvgCost: '$0',
    topAvgSold: '$0',
    holdersWithData: 0,
  });

  const normalizedTokenId = useMemo(() => (tokenId ? tokenId.toLowerCase() : ''), [tokenId]);

  const {
    data: envioHolderData,
    loading: envioLoading,
    error: envioError,
  } = useQuery<EnvioHolderLeaderboardData, EnvioHolderLeaderboardVars>(GET_ENVIO_TOKEN_HOLDER_LEADERBOARD, {
    client: envoiClient,
    variables: { tokenId: normalizedTokenId, limit: HOLDER_QUERY_LIMIT },
    skip: !normalizedTokenId,
    fetchPolicy: 'network-only',
  });

  useEffect(() => {
    if (!normalizedTokenId) {
      setTableData([]);
      setHolderAddresses([]);
      setHeaderStats({
        topOwnedPct: '-',
        topAvgCost: '$0',
        topAvgSold: '$0',
        holdersWithData: 0,
      });
      return;
    }

    if (!envioHolderData) return;

    const tokenInfo = envioHolderData.Token?.[0];
    const totalSupply = safeNumber(tokenInfo?.totalSupply);
    const derivedEth = safeNumber(tokenInfo?.derivedETH);
    const ethPriceUSD = safeNumber(envioHolderData.Bundle?.[0]?.ethPriceUSD);
    const tokenPriceUSD = currentTokenPriceUSD ?? (derivedEth && ethPriceUSD ? derivedEth * ethPriceUSD : 0);

    const hasTotalSupply = totalSupply > 0;

    const rows = (envioHolderData.TokenTraderActivity ?? [])
      .map((activity) => {
        const holderAddress = activity.trader?.toLowerCase();
        if (!holderAddress) return null;
        const boughtTokens = safeNumber(activity.boughtTokenAmount);
        const soldTokens = safeNumber(activity.soldTokenAmount);
        const netTokens = boughtTokens - soldTokens;
        if (netTokens <= 0) return null;

        const ownedPctNum = hasTotalSupply ? (netTokens / totalSupply) * 100 : 0;
        const boughtUSDNum = safeNumber(activity.boughtUSD);
        const soldUSDNum = safeNumber(activity.soldUSD);
        const pnlUSDNum = safeNumber(activity.pnlUSD);
        const holdingUSD = netTokens * tokenPriceUSD;
        const pnlTotal = holdingUSD + pnlUSDNum;

        return {
          id: holderAddress,
          holder: formatAddressShort(holderAddress),
          holderFullAddress: holderAddress,
          displayName: null,
          tooltipName: '',
          ownedPct: hasTotalSupply ? formatTokenValue(ownedPctNum, '0.00%', 4) + '%' : 'N/A',
          ownedValue: formatTokenValue(netTokens, '0'),
          sol: 'loading',
          solSub: '',
          source: 'Envio',
          time: formatTimeAgo(activity.lastTxTimestamp?.toString()),
          bought: formatCurrency(boughtUSDNum, '-', 2),
          sold: formatCurrency(soldUSDNum, '-', 2),
          pnlUsd: formatPnlCurrency(pnlTotal, '$0'),
          active: formatTimeAgo(activity.lastTxTimestamp?.toString()),
          pnlValueForColor: pnlTotal,
          netTokens,
          boughtUsdRaw: boughtUSDNum,
          soldUsdRaw: soldUSDNum,
        } as HolderRow;
      })
      .filter(Boolean) as HolderRow[];

    if (!rows.length) {
      setTableData([]);
      setHolderAddresses([]);
      setHeaderStats((prev) => ({
        ...prev,
        topOwnedPct: hasTotalSupply ? '0%' : 'N/A',
        topAvgCost: '$0',
        topAvgSold: '$0',
        holdersWithData: 0,
      }));
      return;
    }

    const sortedRows = rows.sort((a, b) => (b.netTokens ?? 0) - (a.netTokens ?? 0)).slice(0, HOLDER_TABLE_SIZE);

    setTableData(sortedRows);

    const addresses = sortedRows.map((row) => row.id);
    setHolderAddresses(addresses);

    const totalHeld = sortedRows.reduce((sum, row) => sum + (row.netTokens ?? 0), 0);
    const avgBought =
      sortedRows.length > 0 ? sortedRows.reduce((sum, row) => sum + (row.boughtUsdRaw ?? 0), 0) / sortedRows.length : 0;
    const avgSold =
      sortedRows.length > 0 ? sortedRows.reduce((sum, row) => sum + (row.soldUsdRaw ?? 0), 0) / sortedRows.length : 0;

    const topOwnedPctNum = hasTotalSupply ? (totalHeld / totalSupply) * 100 : 0;

    setHeaderStats({
      topOwnedPct: hasTotalSupply ? formatTokenValue(topOwnedPctNum, '0', 4) + '%' : 'N/A',
      topAvgCost: formatCurrency(avgBought, '$0'),
      topAvgSold: formatCurrency(avgSold, '$0'),
      holdersWithData: sortedRows.length,
    });

    const fetchBalances = async () => {
      if (!addresses.length) return;
      try {
        const balances = await fetchNativeHypeBalances(addresses);
        setTableData((prevRows) =>
          prevRows.map((row) => {
            const raw = balances[row.id] || '0';
            const num = Number(raw) / 1e18;
            return {
              ...row,
              sol: formatTokenValue(num) || '-',
              solSub: '-',
            };
          }),
        );
      } catch (err) {
        console.error('Error fetching native HYPE balances:', err);
        setTableData((prevRows) => prevRows.map((row) => ({ ...row, sol: '-', solSub: '-' })));
      }
    };

    fetchBalances();
  }, [normalizedTokenId, envioHolderData, currentTokenPriceUSD]);

  const { loading: namesLoading, getLabel, getTooltip } = useBulkUserIdentity(holderAddresses);

  const finalTableData = useMemo(() => {
    return tableData
      .map((row) => {
        const label = getLabel(row.id.toLowerCase());
        const tooltip = getTooltip(row.id.toLowerCase()) || '';
        return {
          ...row,
          displayName: label ?? null,
          tooltipName: tooltip,
        };
      })
      .filter((row) => {
        if (!holderAddressFilter.trim()) return true;
        const searchTerm = holderAddressFilter.trim().toLowerCase();
        const addressMatch = row.holderFullAddress.toLowerCase().includes(searchTerm);
        const nameMatch = row.displayName ? row.displayName.toLowerCase().includes(searchTerm) : false;
        const shortMatch = row.holder.toLowerCase().includes(searchTerm);
        return addressMatch || nameMatch || shortMatch;
      });
  }, [tableData, holderAddressFilter, getLabel, getTooltip]);

  const columns: TableColumn[] = [
    {
      key: 'holder',
      header: (
        <AddressFilter
          traderAddressFilter={holderAddressFilter}
          onFilterChange={setHolderAddressFilter}
          header={'HOLDER'}
        />
      ),
      align: 'partiallyLeft',
      width: '1.5fr',
      render: (_: any, row: HolderRow) => {
        // Disabled temporary hl/Hype names
        // return (
        //   <Tooltip
        //     text={row.tooltipName || row.holderFullAddress}
        //     placement="right"
        //   >
        //     <a
        //       href={`https://hyperevmscan.io/address/${row.id}`}
        //       target="_blank"
        //       rel="noopener noreferrer"
        //       className="underline text-xs font-medium hover:text-blue-400"
        //     >
        //       {namesLoading ? row.holder : row.displayName || row.holder}
        //     </a>
        //   </Tooltip>
        // );
        return (
          <a
            href={`https://hyperevmscan.io/address/${row.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium underline hover:text-blue-400">
            {row.holder}
          </a>
        );
      },
    },
    {
      key: 'ownedPct',
      header: 'OWNED%',
      sortable: false,
      width: '1fr',
      align: 'left',
      render: (_: any, row: HolderRow) => (
        <div className="flex flex-col items-start text-xs">
          <span className="font-medium">{row.ownedPct}</span>
          <span className="text-[10px] text-[#727272]">{row.ownedValue}</span>
        </div>
      ),
      sorter: (a, b) =>
        sortWithNA(a.ownedPct, b.ownedPct, 'asc', (val) => {
          if (!val || val === 'N/A' || val === '-') return -Infinity;
          return parseFloat(val.replace('%', ''));
        }),
    },
    {
      key: 'sol',
      header: 'HYPE BAL',
      width: '1fr',
      align: 'left',
      render: (_: any, row: HolderRow) => (
        <div className="flex flex-col items-start text-xs">
          {row.sol === 'loading' ? <InlineShimmer /> : <span className="font-medium">{row.sol}</span>}
        </div>
      ),
    },
    {
      key: 'bought',
      header: 'BOUGHT',
      sortable: false,
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val === 'loading' ? <InlineShimmer /> : val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.bought, b.bought, 'asc', parseCurrency),
    },
    {
      key: 'sold',
      header: 'SOLD',
      sortable: false,
      width: '1fr',
      align: 'center',
      render: (val: string) => (
        <span className="text-xs font-medium">{val === 'loading' ? <InlineShimmer /> : val}</span>
      ),
      sorter: (a, b) => sortWithNA(a.sold, b.sold, 'asc', parseCurrency),
    },
    {
      key: 'pnlUsd',
      header: 'PNL USD',
      sortable: false,
      width: '1fr',
      align: 'center',
      render: (val: string, row: HolderRow) => {
        if (val === 'loading') {
          return <InlineShimmer />;
        }
        return (
          <span
            className={`text-xs font-medium ${(row.pnlValueForColor || 0) >= 0 ? 'text-[#00FF00]' : 'text-[#FF0000]'}`}>
            {val}
          </span>
        );
      },
      sorter: (a, b) => sortWithNA(a.pnlUsd, b.pnlUsd, 'asc', parseCurrency),
    },
  ];

  const isLoading = envioLoading && tableData.length === 0;

  if (envioError) return <div className="py-4 text-center text-red-500">Error loading data: {envioError.message}</div>;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="text-muted flex items-center px-2 py-2 text-xs font-medium md:px-6">
        <div className="flex w-full flex-col items-center gap-0.5 md:w-fit md:flex-row md:items-baseline md:gap-1">
          <span className="font-medium whitespace-nowrap uppercase">
            Top {tableData.length || HOLDER_TABLE_SIZE} owned
          </span>
          <span className="font-semibold text-white">
            {headerStats.topOwnedPct === '-' ? <InlineShimmer /> : headerStats.topOwnedPct}
          </span>
        </div>
        <p className="text-muted mx-2 md:mx-4">|</p>
        <div className="flex w-full flex-col items-center gap-0.5 md:w-fit md:flex-row md:items-baseline md:gap-1">
          <span className="font-medium whitespace-nowrap uppercase">
            Top {tableData.length || HOLDER_TABLE_SIZE} avg cost
          </span>
          <span className="font-semibold text-white">
            {headerStats.topAvgCost === '$0' && headerStats.holdersWithData === 0 ? (
              <InlineShimmer />
            ) : (
              headerStats.topAvgCost
            )}
          </span>
        </div>
        <p className="text-muted mx-2 md:mx-4">|</p>
        <div className="flex w-full flex-col items-center gap-0.5 md:w-fit md:flex-row md:items-baseline md:gap-1">
          <span className="font-medium whitespace-nowrap uppercase">
            Top {tableData.length || HOLDER_TABLE_SIZE} avg sold
          </span>
          <span className="font-semibold text-white">
            {headerStats.topAvgSold === '$0' && headerStats.holdersWithData === 0 ? (
              <InlineShimmer />
            ) : (
              headerStats.topAvgSold
            )}
          </span>
        </div>
      </div>

      <div className="min-h-0 w-full flex-1 shrink-0">
        <Table
          columns={columns}
          data={finalTableData}
          headerClassName="bg-black bg-opacity-20"
          loading={isLoading}
          skeletonVariant="default"
          className="h-full w-full"
          maxHeight="h-full"
          emptyState={<TableEmptyState message="No holders match the current filters." />}
        />
      </div>
    </div>
  );
};
