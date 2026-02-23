'use client';

import { Loader2, Search } from 'lucide-react';
import React from 'react';
import { twMerge } from 'tailwind-merge';

type Props = {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  isLoading?: boolean;
  containerClassName?: string;
  size?: string;
  className?: string;
  label?: string;
};

export const SearchBar: React.FC<Props> = ({
  value,
  onChange,
  onFocus,
  isLoading,
  containerClassName,
  size,
  className,
  label,
}) => {
  return (
    <div className={`relative ${containerClassName ?? ''}`}>
      <label
        className="sr-only"
        htmlFor="global-search">
        {label ?? 'Search tokens'}
      </label>
      <div
        className={twMerge(
          'main-bg relative flex items-center justify-between rounded-md border border-white/10 px-4 py-2',
          size ? `w-[${size}]` : 'w-[25rem]',
          className ?? '',
        )}>
        <input
          id="global-search"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          placeholder="Search by name, address, symbol"
          className="h-full w-full border-none bg-transparent px-2 text-base font-medium capitalize placeholder:tracking-wider placeholder:text-gray-500 placeholder:capitalize focus:outline-none md:text-sm"
          autoComplete="off"
          spellCheck={false}
        />
        {isLoading ? (
          <Loader2
            className="h-4 w-4 animate-spin text-gray-500"
            aria-label="Loading"
          />
        ) : (
          <Search
            className="h-4 w-4 text-gray-500"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
};
