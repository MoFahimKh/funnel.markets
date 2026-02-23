'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Table, TableColumn } from '@/components/common/table.component';
import { useQuery } from '@apollo/client';
import { GET_ENVIO_POOL_LIQUIDITY_EVENTS } from '@/app/graphql/queries';
import { envoiClient } from '@/lib/apolloClient';
import { formatDistanceToNowStrict } from 'date-fns';
import { TypeFilter } from './filters/liquidityTableFilters';
import {
  formatAddressShort,
  formatDecimalString,
  formatTokenAmountWithDecimals,
} from '@/helper/tokenHelper';
import { USDFilter } from './filters/commonFilters';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { formatSubgraphTokenAmount } from '@/utils/formatNumbers';
import { Tooltip } from '@/components/common/tooltip';
import { useBulkUserIdentity } from '@/hooks/useBulkUserIdentity';

interface TokenInfoLiquidity {
  id: string;
  name?: string;
  symbol?: string;
  decimals?: string;
}

interface LiquidityEvent {
  id: string;
  timestamp: string;
  origin?: string;
  sender?: string;
  amount?: string;
  liquidity?: string;
  amount0: string;
  amount1: string;
  amountUSD?: string;
  transaction: { id: string };
  __typename: 'Mint' | 'Burn';
}

interface V3PoolInfoForLiquidity {
  id: string;
  token0: TokenInfoLiquidity;
  token1: TokenInfoLiquidity;
  totalValueLockedUSD?: string;
}

interface V2PairInfoForLiquidity {
  id: string;
  token0: TokenInfoLiquidity;
  token1: TokenInfoLiquidity;
  reserveUSD?: string;
}

interface V3LiquidityData {
  pool?: V3PoolInfoForLiquidity;
  mints: LiquidityEvent[];
  burns: LiquidityEvent[];
}

interface V2LiquidityData {
  pair?: V2PairInfoForLiquidity;
  mints: LiquidityEvent[];
  burns: LiquidityEvent[];
}

interface LiquidityQueryVars {
  poolId?: string;
  pairId?: string;
  first: number;
  orderBy: string;
  orderDirection: string;
}

type Row = {
  id: string;
  fullAddress: string;
  tooltipName?: string;
  displayName?: string | null;
  time: string;
  timestamp: number;
  type: string;
  usdValue: string;
  usdValueRaw: number;
  tokenAmount: string;
  tokens: string;
  userAddress: string;
};

interface LiquidityTableProps {
  poolId: string;
  poolType?: 'v2' | 'v3';
}

export const LiquidityTable: React.FC<LiquidityTableProps> = ({
  poolId,
}) => {
  const [selectedType, setSelectedType] = useState<
    'ALL' | 'ADD LP' | 'REMOVE LP'
  >('ALL');
  const [usdFilter, setUsdFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({
    min: null,
    max: null,
  });
  const [userAddressFilter, setUserAddressFilter] = useState('');

  const {
    data: queryData,
    loading,
    error,
  } = useQuery(GET_ENVIO_POOL_LIQUIDITY_EVENTS, {
    client: envoiClient,
    variables: {
      poolId,
      limit: 25,
    },
    skip: !poolId,
  });

  const userAddresses = useMemo(() => {
    if (!queryData) return [];

    const mintEvents = queryData.mints || [];
    const burnEvents = queryData.burns || [];

    const allEvents = [...mintEvents, ...burnEvents];
    const lpAddresses = new Set<string>();

    allEvents.forEach((event) => {
      const user =
        event.origin || event.sender || event.owner || event.to || '';
      if (user) lpAddresses.add(user);
    });

    return Array.from(lpAddresses);
  }, [queryData]);

  const {
    loading: namesLoading,
    getLabel,
    getTooltip,
  } = useBulkUserIdentity(userAddresses);

  const { tableData, totalLPAggregated, uniqueLPsCount } = useMemo(() => {
    if (!queryData)
      return {
        tableData: [] as Row[],
        totalLPAggregated: 0,
        uniqueLPsCount: 0,
      };

    /* Pull out tokens + raw events depending on version */
    let token0Info: TokenInfoLiquidity | undefined;
    let token1Info: TokenInfoLiquidity | undefined;
    let mintEvents: LiquidityEvent[] = [];
    let burnEvents: LiquidityEvent[] = [];

    token0Info = queryData.pool?.token0;
    token1Info = queryData.pool?.token1;
    mintEvents = queryData.mints || [];
    burnEvents = queryData.burns || [];

    /* Merge & sort newest‑first */
    const allEvents: LiquidityEvent[] = [
      ...mintEvents.map((e) => ({ ...e, __typename: 'Mint' as const })),
      ...burnEvents.map((e) => ({ ...e, __typename: 'Burn' as const })),
    ].sort((a, b) => parseInt(b.timestamp) - parseInt(a.timestamp));

    const processedRows: Row[] = allEvents
      .map((event: any) => {
        const user =
          event.origin || event.sender || event.owner || event.to || '';
        const userLower = user.toLowerCase();

        const display = getLabel(userLower);
        const tooltip = getTooltip(userLower) || '';

        return {
          id: event.id,
          fullAddress: userLower,
          tooltipName: tooltip,
          displayName: display,
          time: formatDistanceToNowStrict(
            new Date(parseInt(event.timestamp, 10) * 1000),
            { addSuffix: true },
          ),
          timestamp: parseInt(event.timestamp, 10),
          type: event.__typename === 'Mint' ? 'ADD' : ('REMOVE' as const),
          usdValue: event.amountUSD
            ? `$${formatDecimalString(event.amountUSD)}`
            : 'N/A',
          usdValueRaw: event.amountUSD ? parseFloat(event.amountUSD) : 0,
          tokenAmount: `${formatSubgraphTokenAmount(event.amount1)} ${
            token1Info?.symbol || 'T1'
          } / ${formatSubgraphTokenAmount(event.amount0)} ${
            token0Info?.symbol || 'T0'
          }`,
          tokens: formatTokenAmountWithDecimals(
            event.amount || event.liquidity,
            18,
            2,
          ),
          userAddress: formatAddressShort(user, 4),
        };
      })
      .filter((row) => {
        if (selectedType === 'ALL') return true;
        if (selectedType === 'ADD LP') return row.type === 'ADD';
        if (selectedType === 'REMOVE LP') return row.type === 'REMOVE';
        return true;
      })
      .filter((row) => {
        const { min, max } = usdFilter;
        if (min === null && max === null) return true;
        const val = row.usdValueRaw;
        const minOk = min === null || val >= min;
        const maxOk = max === null || val <= max;
        return minOk && maxOk;
      })
      .filter((row) => {
        if (!userAddressFilter.trim()) return true;
        return row.fullAddress
          .toLowerCase()
          .includes(userAddressFilter.trim().toLowerCase());
      });

    const headerTotalLP = parseFloat(
      queryData.pool?.totalValueLockedUSD ?? '0',
    );

    return {
      tableData: processedRows,
      totalLPAggregated: headerTotalLP,
      uniqueLPsCount: userAddresses.length,
    };
  }, [
    queryData,
    selectedType,
    usdFilter,
    userAddressFilter,
    userAddresses,
    getLabel,
    getTooltip,
  ]);

  const columns: TableColumn[] = [
    {
      key: 'time',
      header: 'TIME',
      align: 'partiallyLeft',
      width: '1.2fr',
      sortable: false,
      sorter: (a, b) => a.timestamp - b.timestamp,
    },
    {
      key: 'type',
      header: (
        <TypeFilter
          selectedType={selectedType}
          onTypeChange={(type) =>
            setSelectedType(type as 'ALL' | 'ADD LP' | 'REMOVE LP')
          }
        />
      ),
      align: 'left',
      width: '1fr',
      render: (value: Row['type']) => (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 text-xxs font-medium rounded ${
              value === 'ADD'
                ? 'bg-[#0037ff8a] text-[#05A5FF]'
                : 'bg-[#632400] text-[#FF5C00]'
            }`}
          >
            {value}
          </span>
        </div>
      ),
    },
    {
      key: 'usdValue',
      header: (
        <USDFilter
          filter={usdFilter}
          onFilterChange={setUsdFilter}
          key="liquidity-usd-filter"
        />
      ),
      align: 'left',
      width: '1fr',
    },
    {
      key: 'tokenAmount',
      header: 'TOKEN AMOUNT',
      align: 'center',
      width: '1.5fr',
      sortable: false,
    },
    {
      key: 'userAddress',
      header: 'USER ADDRESS',
      align: 'center',
      width: '1fr',
      render: (v: string, row: Row) => {
        const label = namesLoading
          ? row.userAddress
          : row.displayName || row.userAddress;
        // Disabled temporary hl/Hype names
        // return (
        //   <Tooltip text={row.tooltipName || row.fullAddress} placement="left">
        //     <a
        //       href={`https://hyperevmscan.io/address/${row.fullAddress}`}
        //       target="_blank"
        //       rel="noopener noreferrer"
        //       className="underline hover:text-blue-400 text-xs"
        //     >
        //       {label}
        //     </a>
        //   </Tooltip>
        // );
        return (
          <a
            href={`https://hyperevmscan.io/address/${row.fullAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-blue-400 text-xs"
          >
            {row.userAddress}
          </a>
        );
      },
    },
  ];

  if (error)
    return (
      <div className="text-center py-4 text-red-500">
        Error: {error.message}
      </div>
    );

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center text-xs font-medium px-6 py-2">
        <div className="space-x-1">
          <span className="font-medium uppercase text-muted">Total LP</span>
          <span className="font-semibold text-white">
            {totalLPAggregated > 0
              ? `$${totalLPAggregated.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'N/A'}
          </span>
        </div>
        <p className="mx-4 text-muted">|</p>
        <div className="space-x-1">
          <span className="font-medium uppercase text-muted">LP Count</span>
          <span className="font-semibold text-white">
            {uniqueLPsCount > 0 ? uniqueLPsCount : 'N/A'}
          </span>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <Table
          columns={columns}
          data={tableData}
          headerClassName="bg-black bg-opacity-20"
          loading={loading}
          className="w-full h-full"
          maxHeight="h-full"
          emptyState={<TableEmptyState />}
        />
      </div>
    </div>
  );
};
