import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import React from 'react';
import { ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import dynamic from 'next/dynamic';
import acc8LoadingAnimation from '../../../public/assets/animations/Acc8 Loading.json';
import { TableSkeleton } from './loadingSkeletons/tableSkeleton.component';
const Lottie = dynamic(() => import('lottie-react'), { ssr: false });

export type TableColumn<TData = any> = {
  key: string;
  header: string | ReactNode;
  align?: 'left' | 'center' | 'right' | 'partiallyLeft' | 'partiallyRight';
  width?: string;
  render?: (value: any, row: TData) => ReactNode;
  filterable?: boolean;
  sortable?: boolean;
  headerIcon?: ReactNode;
};

export type TableProps<TData = any> = {
  columns: TableColumn<TData>[];
  data: TData[];
  loading?: boolean;
  className?: string;
  headerClassName?: string;
  rowClassName?: string;
  emptyState?: ReactNode;
  maxHeight?: string;
  sortKey?: string | null;
  sortDirection?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  onRowClick?: (row: TData, index: number) => void;
  // loadingLottieSize?: number;
  rowsPerPage?: number;
  skeletonVariant?: 'default' | 'trending';
};

export const TableReferral = ({
  columns,
  data,
  loading = false,
  className = '',
  headerClassName = '',
  rowClassName = '',
  emptyState,
  maxHeight = 'max-h-[15rem]',
  sortKey,
  sortDirection,
  onSort,
  onRowClick,
  // loadingLottieSize = 150,
  rowsPerPage,
  skeletonVariant = 'default',
}: TableProps) => {
  const [currentPage, setCurrentPage] = React.useState(1);
  const _rowsPerPage = typeof rowsPerPage === 'number' ? rowsPerPage : 9;
  const totalPages = Math.ceil(data.length / _rowsPerPage) || 1;
  React.useEffect(() => {
    setCurrentPage(1);
  }, [data, _rowsPerPage]);
  const paginatedData = React.useMemo(() => {
    if (data.length <= _rowsPerPage) return data;
    const startIdx = (currentPage - 1) * _rowsPerPage;
    return data.slice(startIdx, startIdx + _rowsPerPage);
  }, [data, currentPage, _rowsPerPage]);

  return (
    <div className={`flex flex-col ${className}`}>
      <div
        className={`grid border-b border-default ${headerClassName}`}
        style={{
          gridTemplateColumns: columns
            .map((col) => col.width || '1fr')
            .join(' '),
        }}
      >
        {columns.map((column) => (
          <div
            key={column.key}
            className={`flex items-center gap-2 py-2 uppercase text-[#727272] hover:text-white ${
              column.align === 'center'
                ? 'justify-center'
                : column.align === 'right'
                ? 'justify-end'
                : column.align === 'partiallyLeft'
                ? 'justify-start ml-6'
                : column.align === 'partiallyRight'
                ? 'justify-end mr-6'
                : 'justify-start'
            }`}
            onClick={() => column.sortable && onSort && onSort(column.key)}
            style={{ cursor: column.sortable ? 'pointer' : 'default' }}
          >
            <div className="text-xs font-medium">{column.header}</div>
            {column.filterable && (
              <Filter
                className="text-[#727272] hover:scale-105 hover:text-green-400"
                size={12}
              />
            )}
            {column.sortable && (
              <span>
                {sortKey === column.key ? (
                  sortDirection === 'asc' ? (
                    <ArrowUp className="text-green-400 ml-1" size={14} />
                  ) : (
                    <ArrowDown className="text-green-400 ml-1" size={14} />
                  )
                ) : (
                  <ArrowUpDown className="text-[#727272] ml-1" size={14} />
                )}
              </span>
            )}
            {column.headerIcon && column.headerIcon}
          </div>
        ))}
      </div>

      <div
        className={twMerge(
          loading ? 'overflow-hidden' : 'overflow-y-scroll invisible-scroll',
          maxHeight ? maxHeight : 'max-h-[15rem]',
        )}
      >
        {loading ? (
          <TableSkeleton
            columns={columns}
            rows={rowsPerPage || 10}
            className="w-full h-full"
            maxHeight={maxHeight}
            variant={skeletonVariant}
          />
        ) : data.length === 0 && emptyState ? (
          emptyState
        ) : (
          <>
            {paginatedData.map((row, index) => (
              <div
                key={(row as any).id ?? index}
                className={twMerge(
                  `grid border-b border-default py-3 items-center cursor-pointer hover:bg-white/5 transition`,
                  rowClassName,
                )}
                style={{
                  gridTemplateColumns: columns
                    .map((col) => col.width || '1fr')
                    .join(' '),
                }}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
              >
                {columns.map((column) => (
                  <div
                    key={column.key}
                    className={`${
                      column.align === 'center'
                        ? 'text-center'
                        : column.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {column.render ? (
                      column.render(
                        (row as Record<string, unknown>)[column.key],
                        row,
                      )
                    ) : (
                      <p className="font-medium text-xs">
                        {
                          (row as Record<string, unknown>)[
                            column.key
                          ] as React.ReactNode
                        }
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </>
        )}
      </div>
      {data.length > _rowsPerPage && (
        <div className="flex items-center justify-center my-3 px-2 gap-4">
          <button
            className={`px-2 py-1 rounded text-xs text-white disabled:opacity-50 flex items-center justify-center ${
              currentPage === 1 ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            aria-label="Previous Page"
          >
            <ArrowLeft size={18} />
          </button>
          <span className="text-xs text-muted">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className={`px-2 py-1 rounded text-xs text-white disabled:opacity-50 flex items-center justify-center ${
              currentPage === totalPages
                ? 'cursor-not-allowed'
                : 'cursor-pointer'
            }`}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            aria-label="Next Page"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
};