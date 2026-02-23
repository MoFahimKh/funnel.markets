'use client';

import { useTrendNavStore } from '@/app/stores/hipNavStore';
import useIsMobile from '@/hooks/useIsMobile';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { ArrowUpNarrowWide, ChevronDown, Funnel } from 'lucide-react';
import { useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';

const dropDownOptions = [
  { value: '1', label: 'All', icon: '/assets/icons/tokens/all.svg' },
  { value: '2', label: 'HyperEVM', icon: '/assets/icons/tokens/wsthype.png' },
  { value: '3', label: 'BSC', icon: '/assets/icons/tokens/bnb.svg' },
  { value: '4', label: 'Solana', icon: '/assets/icons/tokens/sol.svg' },
] as const;

const sortOptions = [
  { value: '0', label: 'Trending' },
  { value: '1', label: 'Progress' },
  { value: '2', label: 'Market Cap' },
  { value: '3', label: 'TVL' },
] as const;

export const HipTokensNavFilters = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useOnClickOutside(dropdownRef as any, () => setIsOpen(false));
  useOnClickOutside(sortDropdownRef as any, () => setIsSortOpen(false));

  const selectedFilter = useTrendNavStore((s) => s.selectedFilter);
  const selectedSort = useTrendNavStore((s) => s.selectedSort);
  const setSelectedFilter = useTrendNavStore((s) => s.setSelectedFilter);
  const setSelectedSort = useTrendNavStore((s) => s.setSelectedSort);

  const selectedOption = dropDownOptions.find((opt) => opt.value === selectedFilter);
  const selectedSortOption = sortOptions.find((opt) => opt.value === selectedSort);

  return (
    <div className="flex items-center gap-6">
      <div className="flex items-center gap-2">
        <Funnel size={16} />
        <p className="font-semibold">Filter</p>

        <div
          ref={dropdownRef}
          className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="border-default flex min-w-[120px] items-center gap-2 rounded border bg-[#0D0D0F]/50 px-3 py-1 backdrop-blur-sm transition-colors hover:bg-[#1b1b1b]/50">
            {selectedOption?.icon && (
              <img
                src={selectedOption.icon}
                alt={selectedOption.label}
                className="h-5 w-5 rounded-full"
              />
            )}

            <span className="flex-1 text-left text-sm font-medium">{selectedOption?.label}</span>

            <ChevronDown
              size={16}
              className={twMerge('transition-transform', isOpen && 'rotate-180')}
            />
          </button>

          {isOpen && (
            <div className="border-default absolute top-full left-0 z-50 mt-2 w-full overflow-hidden rounded border bg-[#0D0D0F] shadow-lg">
              {dropDownOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setSelectedFilter(option.value as any);
                    setIsOpen(false);
                  }}
                  className={twMerge(
                    'flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-[#1b1b1b]',
                    selectedFilter === option.value && 'bg-[#1b1b1b]',
                  )}>
                  {option.icon && (
                    <img
                      src={option.icon}
                      alt={option.label}
                      className="h-5 w-5 rounded-full"
                    />
                  )}
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ArrowUpNarrowWide size={18} />
        {!isMobile && <p className="font-semibold">Sort By</p>}

        <div
          ref={sortDropdownRef}
          className="relative">
          <button
            onClick={() => setIsSortOpen(!isSortOpen)}
            className="border-default flex min-w-[120px] items-center gap-2 rounded border bg-[#0D0D0F]/50 px-3 py-1 backdrop-blur-sm transition-colors hover:bg-[#1b1b1b]/50">
            <span className="flex-1 text-left text-sm font-medium">{selectedSortOption?.label}</span>
            <ChevronDown
              size={16}
              className={twMerge('transition-transform', isSortOpen && 'rotate-180')}
            />
          </button>

          {isSortOpen && (
            <div className="border-default absolute top-full left-0 z-50 mt-2 w-full overflow-hidden rounded border bg-[#0D0D0F] shadow-lg">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setSelectedSort(option.value as any);
                    setIsSortOpen(false);
                  }}
                  className={twMerge(
                    'flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-[#1b1b1b]',
                    selectedSort === option.value && 'bg-[#1b1b1b]',
                  )}>
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
