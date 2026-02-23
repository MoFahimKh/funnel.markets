'use client';

import { TableColumn } from '@/components/common/table.component';
import { Sparkles } from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { useLeaderboardReferrals } from '@/hooks/useLeaderboardReferrals';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';
import { TableReferral } from '../common/referralTable.component';

const LeaderboardTable = () => {
  const { data, loading, refetch } = useLeaderboardReferrals();
  const createDone = usePrivyTelegramStore((s) => s.createDone);

  const columns: TableColumn[] = [
    { key: 'rank', header: 'RANK', sortable: true },
    { key: 'referral_code', header: 'USER ID' },
    {
      key: 'totalReferred',
      header: 'TOTAL REFERRALS',
      render: (value: string) => (
        <div className="flex items-center text-sm gap-1 bg-[#242527] rounded-[10px] w-fit border border-[#454545]/50 px-2 py-1">
          <Sparkles size={12} />
          <span>{value}</span>
        </div>
      ),
    },
    // {
    //   key: 'trading',
    //   header: 'TRADING',
    //   render: (value: string) => (
    //     <div className="flex items-center gap-1 text-sm">
    //       <Sparkles size={12} />
    //       <span>{value}</span>
    //     </div>
    //   ),
    // },
    // {
    //   key: 'hypeEarned',
    //   header: 'HYPE EARNED',
    //   render: (value: string) => (
    //     <div className="flex items-center gap-1 text-sm">
    //       <Sparkles size={12} />
    //       <span>{value}</span>
    //     </div>
    //   ),
    // },
  ];

  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(
    null,
  );

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return data;
    const sorted = [...data].sort((a, b) => {
      if (sortKey === 'rank') {
        const rankA = Number(a.rank);
        const rankB = Number(b.rank);
        return sortDirection === 'asc' ? rankA - rankB : rankB - rankA;
      }
      return 0;
    });
    return sorted;
  }, [data, sortKey, sortDirection]);

  const handleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDirection('asc');
    } else if (sortDirection === 'asc') {
      setSortDirection('desc');
    } else if (sortDirection === 'desc') {
      setSortKey(null);
      setSortDirection(null);
    }
  };

  useEffect(() => {
    if (createDone) {
      refetch();
    }
  }, [createDone, refetch]);

  return (
    <div className="main-bg border-b border-solid border-[#454545B2] min-h-[400px]  ">
      <div className="h-12 flex items-center border-b border-default gap-2">
        <span className="text-white uppercase text-lg font-medium px-4">
          Referrals Leaderboard
        </span>
      </div>
      <div className="p-4">
        <TableReferral
          //@ts-expect-error : ignpre type error for now
          columns={columns}
          data={sortedData}
          loading={loading}
          emptyState={
            <div className="flex items-center justify-center min-h-[240px] text-gray-400 text-sm">
              No results found
            </div>
          }
          maxHeight="max-h-[280px]"
          sortKey={sortKey}
          sortDirection={sortDirection as any}
          onSort={handleSort}
        />
      </div>
    </div>
  );
};

export default LeaderboardTable;
