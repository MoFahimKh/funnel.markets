'use client';

import React, { useEffect, useMemo, useState, FC, useRef } from 'react';
import { NetworkStatus, useQuery } from '@apollo/client';
import { Table, TableColumn } from '@/components/common/table.component';

import { GET_ENVIO_POOL_ACTIVITY } from '@/app/graphql/queries';

import { envoiClient } from '@/lib/apolloClient';

import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { useParams } from 'next/navigation';
import { formatAddress } from '@/helper/tokenHelper';

import { TnxFilter, TypeFilter } from './filters/activityTableFilters';
import { USDFilter } from './filters/commonFilters';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { processSwap } from '@/utils/processActivitySwap';
import { useBulkUserIdentity } from '@/hooks/useBulkUserIdentity';
import { Tooltip } from '@/components/common/tooltip';

export type ActivityRow = {
  id: string;
  fullAddress: string;
  userAddress: string;
  tooltipName?: string;
  displayName?: string | null;
  txHash: string;
  txHashRaw: string;
  time: string;
  originalTimestamp: number;
  type: 'BUY' | 'SELL';
  usdValueRaw: number;
  usdValue: string;
  tokenAmount: string;
  price: string;
};

interface ActivityTableProps {
  poolId: string;
}

const POLLING_INTERVAL = 1000 * 5;
const HIGHLIGHT_DURATION = 1500;

export const ActivityTable: FC<ActivityTableProps> = ({ poolId }) => {
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isUniV2 = false;
  const [txHashFilter, setTxHashFilter] = useState('');

  const [selectedType, setSelectedType] = useState<'ALL' | 'BUY' | 'SELL'>(
    'ALL',
  );
  const [usdFilter, setUsdFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({
    min: null,
    max: null,
  });
  const [userAddressFilter, setUserAddressFilter] = useState<string>('');
  const [allActivities, setAllActivities] = useState<ActivityRow[]>([]);
  const [highlightedRows, setHighlightedRows] = useState<
    Map<string, 'BUY' | 'SELL'>
  >(new Map());

  const {
    data: queryData,
    loading,
    error,
    refetch,
    networkStatus,
  } = useQuery(GET_ENVIO_POOL_ACTIVITY, {
    client: envoiClient,
    variables: {
      poolId,
      swapLimit: 100,
      txLimit: 50,
    },
    skip: !poolId,
    notifyOnNetworkStatusChange: true,
  });

  const poolMeta = useTokenDetailsStore((s) => s.details[0]);
  const token0 = poolMeta?.token0;
  const token1 = poolMeta?.token1;
  const primaryToken = poolMeta?.primaryToken;
  const primaryIsToken0 =
    primaryToken && token0
      ? primaryToken.id.toLowerCase() === token0.id.toLowerCase()
      : true;

  const activityRefetchCounter = useTokenDetailsStore(
    (s) => s.activityRefetchCounter,
  );
  useEffect(() => {
    if (activityRefetchCounter > 0) refetch();
  }, [activityRefetchCounter, refetch]);

  useEffect(() => {
    if (!poolId) return;

    const intervalId = setInterval(() => {
      refetch();
    }, POLLING_INTERVAL);

    return () => clearInterval(intervalId);
  }, [refetch, poolId]);

  const params = useParams();
  const targetTokenId =
    (params.tokenId as string) || (params.tokenAddress as string) || null;

  useEffect(() => {
    if (!queryData?.Swap) return;

    if (!token0 || !token1 || !primaryToken) {
      return;
    }

    const newProcessedRows =
      (queryData.Swap
        .map((swap: any): ActivityRow | null =>
          processSwap(
            swap,
            isUniV2,
            targetTokenId,
            primaryIsToken0,
            token0,
            token1,
          ),
        )
        .filter((row: any): row is ActivityRow => !!row) as ActivityRow[]) ??
      [];

    setAllActivities((prevActivities) => {
      if (prevActivities.length > 0) {
        const prevActivityIds = new Set(prevActivities.map((a) => a.id));
        const justAddedRows = new Map<string, 'BUY' | 'SELL'>();
        newProcessedRows.forEach((row) => {
          if (!prevActivityIds.has(row.id)) {
            justAddedRows.set(row.id, row.type);
          }
        });

        if (justAddedRows.size > 0) {
          if (highlightTimerRef.current) {
            clearTimeout(highlightTimerRef.current);
          }
          setHighlightedRows(justAddedRows);
          highlightTimerRef.current = setTimeout(() => {
            setHighlightedRows(new Map());
          }, HIGHLIGHT_DURATION);
        }
      }

      const combined = [...prevActivities, ...newProcessedRows];
      const activityMap = new Map<string, ActivityRow>();
      combined.forEach((activity) => activityMap.set(activity.id, activity));
      const uniqueActivities = Array.from(activityMap.values());
      return uniqueActivities.sort(
        (a, b) => b.originalTimestamp - a.originalTimestamp,
      );
    });
  }, [
    queryData,
    isUniV2,
    targetTokenId,
    token0,
    token1,
    primaryToken,
    primaryIsToken0,
  ]);

  const userAddresses = useMemo(() => {
    const addresses = new Set(allActivities.map((a) => a.fullAddress));
    return Array.from(addresses);
  }, [allActivities]);

  const {
    getLabel,
    getTooltip,
    loading: namesLoading,
  } = useBulkUserIdentity(userAddresses);

  const filteredData = useMemo(() => {
    return allActivities
      .map((activity) => {
        const displayName = getLabel(activity.fullAddress.toLowerCase());
        return {
          ...activity,
          displayName: displayName ?? null,
        };
      })
      .filter((r) => {
        if (selectedType === 'ALL') return true;
        return r.type === selectedType;
      })
      .filter((r) => {
        const { min, max } = usdFilter;
        if (min === null && max === null) return true;
        if (min !== null && r.usdValueRaw < min) return false;
        if (max !== null && r.usdValueRaw > max) return false;
        return true;
      })
      .filter((r) => {
        if (!userAddressFilter.trim()) return true;
        const q = userAddressFilter.trim().toLowerCase();
        const addressMatch = r.fullAddress.toLowerCase().includes(q);
        const nameMatch = r.displayName
          ? r.displayName.toLowerCase().includes(q)
          : false;
        const shortMatch = r.userAddress.toLowerCase().includes(q);
        return addressMatch || nameMatch || shortMatch;
      });
  }, [
    allActivities,
    selectedType,
    usdFilter,
    userAddressFilter,
    getLabel,
    getTooltip,
  ]);

  const getRowClassName = (row: ActivityRow): string => {
    const highlightType = highlightedRows.get(row.id);
    if (highlightType === 'BUY') {
      return 'bg-green-500/30 border-y-[0.1px] !border-green-500/50';
    }
    if (highlightType === 'SELL') {
      return 'bg-red-500/30 border-y-[0.1px] !border-red-500/50';
    }
    return '';
  };

  const txIdMap = useMemo(() => {
    if (!queryData) {
      return new Map<string, string>();
    }
    const swaps = queryData.Swap || [];
    const mints = queryData.Mint || [];
    const burns = queryData.Burn || [];
    const allEvents = [...swaps, ...mints, ...burns];
    return new Map(
      allEvents.map((e: any) => {
        const txId = e.transaction?.id || e.transaction_id || '';
        return [formatAddress(txId, 4), txId];
      }),
    );
  }, [queryData]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const columns: TableColumn[] = [
    {
      key: 'time',
      header: 'TIME',
      align: 'center',
      sortable: false,
    },
    {
      key: 'type',
      header: (
        <TypeFilter
          selectedType={selectedType}
          onTypeChange={(t) => setSelectedType(t as 'ALL' | 'BUY' | 'SELL')}
        />
      ),
      align: 'center',
      render: (v: string) => {
        let cls =
          v === 'BUY'
            ? 'bg-[#00ff005c] text-[#00FF00]'
            : 'bg-[#ff00005c] text-[#FF0000]';
        return (
          <span
            className={`px-2 py-1 ${cls} font-medium text-xs rounded-default shrink-0`}
          >
            {v}
          </span>
        );
      },
    },
    {
      key: 'usdValue',
      header: (
        <USDFilter
          filter={usdFilter}
          onFilterChange={setUsdFilter}
          key="activity-usd-filter"
        />
      ),
      align: 'center',
    },
    {
      key: 'tokenAmount',
      header: 'TOKEN AMOUNT',
      align: 'center',
      width: '200px',
    },
    {
      key: 'price',
      header: 'PRICE',
      sortable: false,
      align: 'center',
    },
    {
      key: 'userAddress',
      header: (
        <TnxFilter
          txHash={userAddressFilter}
          onConfirm={setUserAddressFilter}
          onReset={() => setUserAddressFilter('')}
        />
      ),
      align: 'center',
      render: (_: any, row: any) => {
        const tooltipName = getTooltip(row.fullAddress.toLowerCase()) || '';

        // Disabled temporarily HL/Hype names
        // return (
        //   <Tooltip text={tooltipName} placement="left">
        //     <a
        //       href={`https://hyperevmscan.io/address/${row.fullAddress}`}
        //       target="_blank"
        //       rel="noopener noreferrer"
        //       className="underline hover:text-blue-400 text-xs"
        //     >
        //       {namesLoading
        //         ? row.userAddress
        //         : row.displayName || row.userAddress}
        //     </a>
        //   </Tooltip>
        // );
        return (
          <a
            href={`https://hyperevmscan.io/address/${row.fullAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-blue-400 text-xs shrink-0"
          >
            {row.userAddress}
          </a>
        );
      },
    },
    {
      key: 'txHash',
      header: 'TX HASH',
      align: 'center',
      render: (value: string) => {
        const fullTxId = txIdMap.get(value) || '';
        return (
          <a
            href={fullTxId ? `https://hyperevmscan.io/tx/${fullTxId}` : '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-blue-400 text-xs shrink-0"
            title={fullTxId || 'Transaction hash'}
          >
            {value}
          </a>
        );
      },
    },
  ];

  const isQueryLoading = loading && networkStatus !== NetworkStatus.refetch;
  const isComponentLoading = !poolId || isQueryLoading;

  if (error)
    return (
      <div className="text-center py-4 text-red-500">
        Error loading activity: {error.message}
      </div>
    );

  return (
    <Table
      columns={columns}
      data={filteredData}
      headerClassName="bg-black bg-opacity-20"
      className="w-full h-full"
      maxHeight="h-full"
      loading={isComponentLoading}
      emptyState={<TableEmptyState />}
      rowClassName={getRowClassName}
    />
  );
};
