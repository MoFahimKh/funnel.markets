'use client';

import React, { useRef, useEffect } from 'react';
import { Filter } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

interface ColumnFilterProps {
  header: React.ReactNode;
  children: React.ReactNode;
  isActive: boolean;
  className?: string;
  filterWidth?: string;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  placement?:
    | 'top'
    | 'bottom'
    | 'left'
    | 'right'
    | 'top-start'
    | 'top-end'
    | 'bottom-start'
    | 'bottom-end';
}

export const ColumnFilter: React.FC<ColumnFilterProps> = ({
  header,
  children,
  isActive,
  className,
  filterWidth,
  isOpen = false,
  setIsOpen,
  placement = 'bottom-end',
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('click', onClickOutside);
    return () => {
      document.removeEventListener('click', onClickOutside);
    };
  }, [setIsOpen]);

  const placementStyles = {
    top: 'bottom-full left-1/2 transform -translate-x-1/2 mb-2',
    'top-start': 'bottom-full left-0 mb-2',
    'top-end': 'bottom-full -right-4 mb-2',
    bottom: 'top-full left-1/2 transform -translate-x-1/2 mt-2',
    'bottom-start': 'top-full left-0 mt-2',
    'bottom-end': 'top-full -right-4 mt-2',
    left: 'right-full top-1/2 transform -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 transform -translate-y-1/2 ml-2',
  };

  return (
    <div className={twMerge('relative', className)} ref={wrapperRef}>
      <div className="flex items-center gap-1.5 cursor-pointer">
        <span>{header}</span>
        <Filter
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          size={12}
          className={twMerge((isOpen || isActive) && 'text-[#00C220]')}
        />
      </div>

      {isOpen && (
        <div
          className={twMerge(
            'absolute z-50 card-bg border border-default rounded-default shadow-lg flex flex-col overflow-hidden',
            filterWidth ? filterWidth : 'w-48',
            placementStyles[placement],
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      )}
    </div>
  );
};
