'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { useMyReferrals } from '@/hooks/useMyReferrals';
import { useState, useMemo, useEffect } from 'react';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';
import { TableReferral } from '../common/referralTable.component';

interface ReferralsTableProps {
  privyId?: string;
}

const ReferralsTable = ({ privyId }: ReferralsTableProps) => {
  const columns: TableColumn[] = [
    { key: 'display', header: 'WALLET/EMAIL' },
    { key: 'date', header: 'DATE JOINED', sortable: true },
    { key: 'type', header: 'TYPE' },
    { key: 'numReferred', header: 'REFERRALS' },
    // { key: 'points', header: 'POINTS EARNED' },
    // { key: 'sol', header: 'HYPE EARNED' },
  ];

  const { data, loading, refetch } = useMyReferrals(privyId);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(
    null,
  );
  const createDone = usePrivyTelegramStore((s) => s.createDone);

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return data;
    const sorted = [...data].sort((a, b) => {
      if (sortKey === 'date') {
        const dateA = new Date(a.joinedAt ?? a.date).getTime();
        const dateB = new Date(b.joinedAt ?? b.date).getTime();
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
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
    <div className="main-bg border-r border-b border-solid border-[#454545B2] min-h-[400px]">
      <div className="h-12 flex items-center border-b border-default gap-2">
        <span className="text-white uppercase text-lg font-medium px-4">
          My Referrals
        </span>
      </div>
      <div className="p-4">
        <TableReferral
          //@ts-expect-error : ignore type error for now
          columns={columns}
          data={sortedData}
          loading={loading}
          maxHeight="max-h-[280px]"
          sortKey={sortKey}
          sortDirection={sortDirection as any}
          onSort={handleSort}
          emptyState={
            <div className="flex items-center justify-center min-h-[240px] text-gray-400 text-sm">
              No results found
            </div>
          }
        />
      </div>
    </div>
  );
};

export default ReferralsTable;
