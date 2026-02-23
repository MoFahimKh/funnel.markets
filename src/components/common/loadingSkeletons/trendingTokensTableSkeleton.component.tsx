import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
}

const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width = 'w-full',
  height = 'h-4',
}) => (
  <div
    className={`${width} ${height} bg-[#2a2a2a] rounded animate-pulse ${className}`}
  />
);

interface TrendingTokensTableSkeletonProps {
  rows?: number;
  className?: string;
  headerClassName?: string;
  maxHeight?: string;
}

export const TrendingTokensTableSkeleton: React.FC<
  TrendingTokensTableSkeletonProps
> = ({
  rows = 10,
  className = '',
  headerClassName = '',
  maxHeight = 'calc(100vh - 200px)',
}) => {
  const columns = [
    { key: 'token', width: '2.3fr', align: 'partiallyLeft' },
    { key: 'liq', width: '1fr', align: 'center' },
    { key: 'mcap', width: '1fr', align: 'center' },
    { key: 'holders', width: '1fr', align: 'center' },
    { key: 'tx24h', width: '1fr', align: 'right' },
    { key: 'vol24h', width: '1fr', align: 'center' },
    { key: 'price', width: '1fr', align: 'center' },
    { key: 'pct1M', width: '0.8fr', align: 'center' },
    { key: 'pct5M', width: '0.8fr', align: 'center' },
    { key: 'pct1H', width: '0.8fr', align: 'center' },
    { key: 'action', width: '1fr', align: 'partiallyRight' },
  ];

  const renderTokenCell = () => (
    <div className="flex items-center ml-3 gap-2">
      {/* Token icon skeleton */}
      <div className="w-9 h-9 rounded-full bg-[#2a2a2a] animate-pulse" />
      <div className="flex flex-col justify-center items-start gap-1">
        {/* Token name and symbol */}
        <div className="flex items-center gap-2">
          <Skeleton width="w-16" height="h-3" />
          <Skeleton width="w-8" height="h-3" />
          {/* Small icons */}
          <div className="flex gap-1">
            <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
            <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
            <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
          </div>
        </div>
        {/* Address and copy/star icons */}
        <div className="flex items-center gap-2">
          <Skeleton width="w-20" height="h-2" />
          <div className="w-3 h-3 bg-[#2a2a2a] rounded animate-pulse" />
          <div className="w-3 h-3 bg-[#2a2a2a] rounded animate-pulse" />
        </div>
      </div>
    </div>
  );

  const renderCenterCell = (widthClass = 'w-12') => (
    <div className="flex justify-center">
      <Skeleton width={widthClass} height="h-3" />
    </div>
  );

  const renderRightCell = () => (
    <div className="flex flex-col items-end text-xs gap-1 mr-2">
      <Skeleton width="w-10" height="h-3" />
    </div>
  );

  const renderActionCell = () => (
    <div className="flex items-center justify-end mr-6">
      <div className="inline-flex items-center gap-2 px-2 py-1 bg-[#2a2a2a] rounded-default animate-pulse">
        <div className="w-4 h-4 bg-gray-600 rounded animate-pulse" />
        <Skeleton width="w-8" height="h-3" />
      </div>
    </div>
  );

  const renderCell = (columnKey: string, align: string) => {
    switch (columnKey) {
      case 'token':
        return renderTokenCell();
      case 'tx24h':
        return renderRightCell();
      case 'action':
        return renderActionCell();
      case 'pct1M':
      case 'pct5M':
      case 'pct1H':
        return renderCenterCell('w-8');
      default:
        return renderCenterCell();
    }
  };

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Header Skeleton */}
      <div
        className={`grid border-b border-default ${headerClassName}`}
        style={{
          gridTemplateColumns: columns.map((col) => col.width).join(' '),
        }}
      >
        {columns.map((column, index) => (
          <div
            key={index}
            className={`flex items-center gap-2 py-2 ${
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
          >
            <Skeleton width="w-12" height="h-3" />
            <div className="w-3.5 h-3.5 bg-[#2a2a2a] rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Rows Skeleton */}
      <div className="overflow-y-scroll invisible-scroll" style={{ maxHeight }}>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid border-b border-default py-3 items-center"
            style={{
              gridTemplateColumns: columns.map((col) => col.width).join(' '),
            }}
          >
            {columns.map((column, colIndex) => (
              <div key={colIndex}>{renderCell(column.key, column.align)}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const TrendingTokensTableShimmerSkeleton: React.FC<
  TrendingTokensTableSkeletonProps
> = (props) => {
  return (
    <div className="relative">
      <TrendingTokensTableSkeleton {...props} />
      <div className="absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
    </div>
  );
};

/* Skeletons */
function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`bg-white/10 rounded ${className} animate-pulse`} />;
}
function SkeletonCircle({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-white/10 rounded-full ${className} animate-pulse`} />
  );
}

function SkeletonRow() {
  return (
    <div className="flex flex-col justify-center px-4 py-2 border border-default rounded-lg main-bg">
      {/* top: icon + name/symbol + tag */}
      <div className="flex items-center gap-3">
        <SkeletonCircle className="w-10 h-10 shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <SkeletonLine className="h-3 w-32" />
            <SkeletonLine className="h-2 w-10" />
          </div>

          <div className="flex items-center justify-start gap-2 pr-2 mt-2">
            <SkeletonLine className="h-2 w-24" /> {/* poolAddressShort */}
            <SkeletonCircle className="w-4 h-4" /> {/* copy icon spot */}
            <SkeletonCircle className="w-4 h-4" /> {/* star spot */}
            <SkeletonLine className="h-4 w-16 rounded-full" /> {/* src badge */}
          </div>
        </div>
      </div>

      {/* bottom: LIQ / mCap / holders / BUY */}
      <div className="flex items-center justify-between mt-3">
        <div>
          <SkeletonLine className="h-2 w-8 mb-1" />
          <SkeletonLine className="h-3 w-14" />
        </div>
        <div>
          <SkeletonLine className="h-2 w-10 mb-1" />
          <SkeletonLine className="h-3 w-16" />
        </div>
        <div>
          <SkeletonLine className="h-2 w-12 mb-1" />
          <SkeletonLine className="h-3 w-10" />
        </div>
        <SkeletonLine className="h-7 w-28 rounded-default" /> {/* BUY button */}
      </div>
    </div>
  );
}

export function SkeletonTrendingListMobo({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  );
}
