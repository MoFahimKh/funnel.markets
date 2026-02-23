import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Spinner } from './spinner.component';

interface PaginationProps {
  currentPage: number;
  onPageChange: (page: number) => void;
  hasNextPage: boolean;
  totalPages?: number;
  loading?: boolean;
}

export const Pagination = ({
  currentPage,
  onPageChange,
  hasNextPage,
  totalPages,
  loading = false,
}: PaginationProps) => {
  return (
    <div className="flex items-center justify-center my-3 px-2 gap-4">
      <button
        className={`px-2 py-1 rounded text-xs text-white disabled:opacity-50 flex items-center justify-center ${
          currentPage === 1 ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        aria-label="Previous Page"
      >
        <ArrowLeft size={18} />
      </button>
      <span className="text-xs text-muted">
        Page {currentPage}
        {totalPages ? ` of ${totalPages}` : ''}
      </span>
      <button
        className={`px-2 py-1 rounded text-xs text-white disabled:opacity-50 flex items-center justify-center ${
          !hasNextPage || loading ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
        onClick={() => {
          onPageChange(currentPage + 1);
        }}
        disabled={!hasNextPage || loading}
        aria-label="Next Page"
      >
        {loading ? <Spinner size={4} /> : <ArrowRight size={18} />}
      </button>
    </div>
  );
};
