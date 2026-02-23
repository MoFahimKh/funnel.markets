import useIsMobile from '@/hooks/useIsMobile';
import { ArrowLeft, ArrowRight, Filter, MoveDown, MoveUp } from 'lucide-react';
import React, { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { TableSkeleton } from './loadingSkeletons/tableSkeleton.component';

const DEFAULT_SKELETON_ROWS = 50;

export type TableColumn<TData = any> = {
  key: string;
  header: string | ReactNode;
  align?: 'left' | 'center' | 'right' | 'partiallyLeft' | 'partiallyRight' | 'mildlyLeft';
  width?: string;
  minWidth?: string;
  render?: (value: any, row: TData) => ReactNode;
  filterable?: boolean;
  sortable?: boolean;
  sorter?: (a: TData, b: TData) => number;
  headerIcon?: ReactNode;
};

export type TableProps<TData = any> = {
  columns: TableColumn<TData>[];
  data: TData[];
  loading?: boolean;
  className?: string;
  headerClassName?: string;
  rowClassName?: string | ((row: TData) => string);
  emptyState?: ReactNode;
  maxHeight?: string;
  onRowClick?: (row: TData, index: number) => void;
  rowsPerPage?: number;
  paginationEnabled?: boolean;
  skeletonVariant?: 'default' | 'trending';
};

export const Table = ({
  columns,
  data,
  loading = false,
  className = '',
  headerClassName = '',
  rowClassName = '',
  emptyState,
  maxHeight = 'max-h-[15rem]',
  onRowClick,
  rowsPerPage,
  paginationEnabled = false,
  skeletonVariant = 'default',
}: TableProps) => {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const isMobile = useIsMobile();

  const handleSort = useCallback(
    (key: string) => {
      if (sortKey === key) {
        if (sortDirection === 'asc') {
          setSortKey(null);
          setSortDirection('desc');
        } else {
          setSortDirection('asc');
        }
      } else {
        setSortKey(key);
        setSortDirection('desc');
      }
    },
    [sortKey, sortDirection],
  );

  const _rowsPerPage = typeof rowsPerPage === 'number' ? rowsPerPage : 9;

  useEffect(() => {
    setCurrentPage(1);
  }, [data, _rowsPerPage, paginationEnabled]);

  const sortedData = useMemo(() => {
    if (!sortKey) {
      return data;
    }
    const sortColumn = columns.find((col) => col.key === sortKey);
    if (!sortColumn || !sortColumn.sorter) {
      return data;
    }

    const sorted = [...data].sort(sortColumn.sorter);

    if (sortDirection === 'desc') {
      sorted.reverse();
    }

    return sorted;
  }, [data, columns, sortKey, sortDirection]);

  const paginatedData = useMemo(() => {
    if (!paginationEnabled || sortedData.length <= _rowsPerPage) return sortedData;
    const startIdx = (currentPage - 1) * _rowsPerPage;
    return sortedData.slice(startIdx, startIdx + _rowsPerPage);
  }, [sortedData, currentPage, _rowsPerPage, paginationEnabled]);

  const totalPages = Math.ceil(sortedData.length / _rowsPerPage) || 1;

  const gridTemplateColumns = useMemo(() => {
    if (isMobile) {
      return columns.map((col) => col.width || `minmax(${col.minWidth || '150px'}, 1fr)`).join(' ');
    }
    return columns.map((col) => col.width || '1fr').join(' ');
  }, [columns, isMobile]);

  return (
    <div className={`flex flex-col ${className}`}>
      <TableLayout isMobile={isMobile}>
        <div
          className={`border-default sticky top-0 right-0 left-0 z-10 grid border-b ${headerClassName}`}
          style={{ gridTemplateColumns }}>
          {columns.map((column) => (
            <div
              key={column.key}
              className={`flex shrink-0 items-center gap-1 py-2 whitespace-nowrap text-[#727272] uppercase hover:text-white ${
                column.align === 'center'
                  ? 'justify-center'
                  : column.align === 'right'
                    ? 'justify-end'
                    : column.align === 'partiallyLeft'
                      ? 'ml-6 justify-start'
                      : column.align === 'partiallyRight'
                        ? 'mr-6 justify-end'
                        : column.align === 'mildlyLeft'
                          ? 'ml-15 justify-start'
                          : 'justify-start'
              }`}
              style={{ cursor: column.sortable ? 'pointer' : 'default' }}>
              <div className="text-xs font-semibold">
                <div onClick={() => column.sortable && handleSort(column.key)}>{column.header}</div>
              </div>
              {column.filterable && (
                <Filter
                  className="text-[#727272] hover:scale-105 hover:text-green-400"
                  size={12}
                />
              )}
              {column.sortable && (
                <div
                  onClick={() => column.sortable && handleSort(column.key)}
                  className="relative right-1">
                  {sortKey === column.key ? (
                    <div className="flex items-center">
                      <MoveUp
                        className={twMerge(
                          'relative -right-1',
                          sortDirection === 'asc' ? 'text-green-400' : 'text-[#727272]',
                        )}
                        strokeWidth={3}
                        size={11}
                      />
                      <MoveDown
                        className={twMerge(
                          'relative -left-0.5',
                          sortDirection === 'desc' ? 'text-green-400' : 'text-[#727272]',
                        )}
                        strokeWidth={3}
                        size={11}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <MoveUp
                        className={twMerge('relative -right-1')}
                        strokeWidth={3}
                        size={11}
                      />
                      <MoveDown
                        className={twMerge('relative -left-0.5')}
                        strokeWidth={3}
                        size={11}
                      />
                    </div>
                  )}
                </div>
              )}
              {column.headerIcon && column.headerIcon}
            </div>
          ))}
        </div>

        <div
          className={twMerge(
            loading ? 'overflow-hidden' : 'invisible-scroll overflow-y-scroll',
            maxHeight ? maxHeight : 'max-h-[15rem]',
          )}>
          {loading ? (
            <TableSkeleton
              columns={columns}
              rows={rowsPerPage || DEFAULT_SKELETON_ROWS}
              className="h-full w-full"
              maxHeight={maxHeight}
              variant={skeletonVariant}
            />
          ) : data.length === 0 && emptyState ? (
            emptyState
          ) : (
            <>
              {paginatedData.map((row, index) => {
                const dynamicRowClass = typeof rowClassName === 'function' ? rowClassName(row) : rowClassName;
                return (
                  <div
                    key={(row as any).id ?? index}
                    className={twMerge(
                      `border-default grid cursor-pointer items-center border-b py-3 transition hover:bg-white/5`,
                      dynamicRowClass,
                    )}
                    style={{ gridTemplateColumns }}
                    onClick={onRowClick ? () => onRowClick(row, index) : undefined}>
                    {columns.map((column) => (
                      <div
                        key={column.key}
                        className={`${
                          column.align === 'center'
                            ? 'text-center'
                            : column.align === 'right'
                              ? 'text-right'
                              : column.align === 'partiallyLeft'
                                ? 'pl-6 text-left'
                                : column.align === 'partiallyRight'
                                  ? 'pr-6 text-right'
                                  : 'text-left'
                        }`}>
                        {column.render ? (
                          column.render((row as Record<string, unknown>)[column.key], row)
                        ) : (
                          <p className="text-xs font-medium">
                            {(row as Record<string, unknown>)[column.key] as React.ReactNode}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {paginationEnabled && !loading && data.length > _rowsPerPage && (
          <div className="my-3 flex items-center justify-center gap-4 px-2">
            <button
              className={`flex items-center justify-center rounded px-2 py-1 text-xs text-white disabled:opacity-50 ${
                currentPage === 1 ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              aria-label="Previous Page">
              <ArrowLeft size={18} />
            </button>
            <span className="text-muted text-xs">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className={`flex items-center justify-center rounded px-2 py-1 text-xs text-white disabled:opacity-50 ${
                currentPage === totalPages ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              aria-label="Next Page">
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </TableLayout>
    </div>
  );
};

const TableLayout = ({ children, isMobile }: { children: React.ReactNode; isMobile: boolean }) => {
  if (isMobile) {
    return (
      <div className="invisible-scroll overflow-x-auto">
        <div className="flex w-full min-w-max flex-col md:min-w-0">{children}</div>
      </div>
    );
  }

  return <>{children}</>;
};
