import React from 'react';

interface TableSkeletonColumn {
  key: string;
  width?: string;
  align?: string;
  skeletonType?: 'token' | 'action' | 'default';
}

interface TableSkeletonProps {
  columns: TableSkeletonColumn[];
  rows?: number;
  className?: string;
  maxHeight?: string;
  variant?: 'default' | 'trending';
}

const SkeletonBox: React.FC<{
  width?: string;
  height?: string;
  className?: string;
}> = ({ width = 'w-full', height = 'h-4', className = '' }) => (
  <div
    className={`${width} ${height} bg-[#2a2a2a] rounded animate-pulse mx-10 ${className}`}
  />
);

const renderTokenCell = () => (
  <div className="flex items-center ml-3 gap-2">
    <div className="w-9 h-9 rounded-full bg-[#2a2a2a] animate-pulse" />
    <div className="flex flex-col justify-center items-start gap-1">
      <div className="flex items-center gap-2">
        <SkeletonBox width="w-16" height="h-3" />
        <SkeletonBox width="w-8" height="h-3" />
        <div className="flex gap-1">
          <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
          <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
          <div className="w-2.5 h-2.5 bg-[#2a2a2a] rounded animate-pulse" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SkeletonBox width="w-20" height="h-2" />
        <div className="w-3 h-3 bg-[#2a2a2a] rounded animate-pulse" />
        <div className="w-3 h-3 bg-[#2a2a2a] rounded animate-pulse" />
      </div>
    </div>
  </div>
);

const renderActionCell = () => (
  <div className="flex items-center justify-end mr-6">
    <div className="inline-flex items-center gap-2 px-2 py-1 bg-[#2a2a2a] rounded-default animate-pulse">
      <div className="w-4 h-4 bg-gray-600 rounded animate-pulse" />
      <SkeletonBox width="w-8" height="h-3" />
    </div>
  </div>
);

const renderMiddleCell = () => (
  <div className="flex justify-center">
    <SkeletonBox width="w-8" height="h-3" />
  </div>
);

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  columns,
  rows = 10,
  className = '',
  maxHeight = 'calc(100vh - 200px)',
  variant = 'default',
}) => {
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="overflow-y-scroll invisible-scroll" style={{ maxHeight }}>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            className="grid border-b border-default py-3 items-center"
            style={{
              gridTemplateColumns: columns
                .map((col) => col.width || '1fr')
                .join(' '),
            }}
          >
            {columns.map((column, colIndex) => {
              // Per-column override
              if (column.skeletonType === 'token')
                return <div key={colIndex}>{renderTokenCell()}</div>;
              if (column.skeletonType === 'action')
                return <div key={colIndex}>{renderActionCell()}</div>;
              if (column.skeletonType === 'default')
                return <div key={colIndex}>{renderMiddleCell()}</div>;
              // Variant-based fallback
              if (variant === 'trending') {
                if (colIndex === 0)
                  return <div key={colIndex}>{renderTokenCell()}</div>;
                if (colIndex === columns.length - 1)
                  return <div key={colIndex}>{renderActionCell()}</div>;
                return <div key={colIndex}>{renderMiddleCell()}</div>;
              }
              // Default: all middle
              return <div key={colIndex}>{renderMiddleCell()}</div>;
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
