'use client';

import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { Dropdown } from '../common/dropdown.component';
import { twMerge } from 'tailwind-merge';
import { AnimatePresence, motion } from 'framer-motion';
import { ClientPortal } from './ClientPortal';
import useIsMobile from '@/hooks/useIsMobile';

interface Column {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  width?: string;
  render?: (row: any) => React.ReactNode;
}

interface Option {
  value: string;
  label: string;
  icon: string;
  color?: string;
}

interface TradeHistoryProps {
  title: string;
  columns: Column[];
  rows: any[];
  loading: boolean;
  error: any;
  page: number;
  setPage: (p: number | ((prev: number) => number)) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedChain: string;
  setSelectedChain: (c: string) => void;
  selectedStatus: string;
  setSelectedStatus: (s: string) => void;
  chainOptions: Option[];
  statusOptions: Option[];
  searchPlaceholder?: string;
  emptyMessage?: string;
  hasNextPage?: boolean;
  orderHistoryOpen: boolean;
  setOrderHistoryOpen: (open: boolean) => void;
}

export function TradeHistoryComponent({
  title,
  columns,
  rows,
  loading,
  error,
  page,
  setPage,
  searchQuery,
  setSearchQuery,
  selectedChain,
  setSelectedChain,
  selectedStatus,
  setSelectedStatus,
  chainOptions,
  hasNextPage = false,
  statusOptions,
  searchPlaceholder = 'Search',
  emptyMessage = 'No records found',
  orderHistoryOpen,
  setOrderHistoryOpen,
}: TradeHistoryProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const isMobile = useIsMobile();

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localSearch);
      setPage(0);
    }, 1500);

    return () => clearTimeout(timer);
  }, [localSearch, setSearchQuery, setPage]);

  const drawerVariants = {
    hidden: { y: '100%' },
    visible: { y: 0 },
    exit: { y: '100%' },
  };

  const modalVariants = {
    hidden: { scale: 0.9, opacity: 0 },
    visible: { scale: 1, opacity: 1 },
    exit: { scale: 0.9, opacity: 0 },
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {orderHistoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex md:items-center items-end md:justify-center"
            onClick={() => setOrderHistoryOpen(false)}
          >
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={
                isMobile ? drawerVariants.visible : modalVariants.visible
              }
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              className={`bg-[#0D0D0F] text-white border border-default overflow-hidden
              ${
                isMobile
                  ? 'w-full rounded-t-xl max-h-[85svh] pb-safe'
                  : 'rounded-md w-full max-w-4xl max-h-[90vh] mx-4'
              }`}
            >
              <div className="flex justify-between items-center border-b border-default py-3 md:py-4">
                <h2 className="ml-4 font-semibold text-sm md:text-base">
                  {title}
                </h2>
                <div className="md:flex gap-2 items-center hidden">
                  <Dropdown
                    options={statusOptions}
                    selected={selectedStatus}
                    placeholder="Status"
                    onSelect={setSelectedStatus}
                    width="w-32"
                  />
                  <div className="flex mr-4 items-center border border-default card-bg rounded w-[294px] h-[31px] px-3 py-1">
                    <input
                      value={localSearch}
                      disabled={loading}
                      onChange={(e) => setLocalSearch(e.target.value)}
                      placeholder={searchPlaceholder}
                      className="flex-1 bg-transparent text-[12px] outline-none disabled:cursor-not-allowed truncate"
                    />
                    {loading ? (
                      <div className="h-3 w-3 animate-spin border-2 border-white/80 border-t-transparent rounded-full ml-2" />
                    ) : (
                      <Search className="h-3 w-3 text-gray-400 ml-2" />
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setOrderHistoryOpen(false)}
                  className="md:w-8 md:h-8 h-6 w-6 rounded-full bg-white/10 flex md:hidden items-center justify-center hover:bg-white/20 transition-colors mr-4"
                >
                  <X size={isMobile ? 15 : 18} className="text-white" />
                </button>
              </div>

              <div className="px-4 py-3 border-b border-default flex flex-col gap-2 md:hidden">
                <div className="flex gap-2 justify-between items-center">
                  {chainOptions.length > 0 && (
                    <Dropdown
                      options={chainOptions}
                      selected={selectedChain}
                      onSelect={setSelectedChain}
                      placeholder="Chains"
                      width="w-full"
                    />
                  )}
                  <Dropdown
                    options={statusOptions}
                    selected={selectedStatus}
                    onSelect={setSelectedStatus}
                    placeholder="Status"
                    width="w-full"
                  />
                </div>
                <div className="flex items-center card-bg border border-default rounded-default px-3 py-2 w-full">
                  <input
                    value={localSearch}
                    disabled={loading}
                    onChange={(e) => setLocalSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="flex-1 bg-transparent text-xs md:text-sm outline-none disabled:cursor-not-allowed text-white placeholder:text-[#727272]"
                  />
                  {loading ? (
                    <div className="h-3 w-3 animate-spin border-2 border-white/80 border-t-transparent rounded-full ml-2" />
                  ) : (
                    <Search className="h-4 w-4 text-gray-400 ml-2" />
                  )}
                </div>
              </div>

              <div
                className={`invisible-scroll  
              ${
                isMobile
                  ? 'max-h-[calc(85svh-250px)]'
                  : 'max-h-[calc(90svh-180px)]'
              }`}
              >
                <table className="w-full text-sm min-w-[800px] overflow-x-auto overflow-y-auto">
                  <thead className="border-b border-default h-8 text-xs text-white/50">
                    <tr>
                      {columns.map((col, idx) => (
                        <th
                          key={col.key}
                          className={`py-2 ${
                            col.align === 'right'
                              ? 'pr-4 text-right'
                              : 'pl-4 text-left'
                          }`}
                          style={{ width: col.width }}
                        >
                          <span
                            className={twMerge(idx === 0 && 'relative left-7')}
                          >
                            {col.label}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    {loading &&
                      Array.from({ length: 5 }).map((_, idx) => (
                        <tr key={idx} className="h-20 animate-pulse">
                          {columns.map((col) => (
                            <td key={col.key} className="py-3 px-4">
                              <div className="bg-[var(--color-card-secondary)] h-4 w-20 rounded" />
                            </td>
                          ))}
                        </tr>
                      ))}
                    {!loading &&
                      !error &&
                      rows &&
                      rows.map((row, idx) => (
                        <tr
                          key={row.id || idx}
                          className="h-20 border-b border-default hover:bg-[#1A1A1E] transition-all duration-150"
                        >
                          {columns.map((col) => (
                            <td
                              key={col.key}
                              className={`py-3 ${
                                col.align === 'right'
                                  ? 'pr-4 text-right'
                                  : 'pl-4 text-left'
                              }`}
                            >
                              {col.render ? col.render(row) : row[col.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    {error && (
                      <tr>
                        <td
                          colSpan={columns.length}
                          className="text-center py-6 text-red-500 text-sm border-b border-default"
                        >
                          Error loading data: {error.message}
                        </td>
                      </tr>
                    )}
                    {!loading && !error && rows.length === 0 && (
                      <tr>
                        <td
                          colSpan={columns.length}
                          className="text-center py-6 text-gray-400 text-sm border-b border-default h-36"
                        >
                          {emptyMessage}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center px-4 py-2 text-sm">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1 rounded bg-neutral-800 disabled:opacity-50 text-xs font-medium"
                >
                  Prev
                </button>
                <span className="font-medium text-gray-300">
                  Page {page + 1}
                </span>
                <button
                  disabled={!hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded bg-neutral-800 disabled:opacity-50 text-xs font-medium"
                >
                  Next
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
}
