'use client';

import React, { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { ColumnFilter } from '@/components/common/filter/columnFilter.component';
import { twMerge } from 'tailwind-merge';

type TimeframeOption = '1M' | '5M' | '1H';

interface TimeframeFilterProps {
  selectedTimeframe: TimeframeOption;
  onTimeframeChange: (timeframe: TimeframeOption) => void;
}

export const TimeframeFilter: React.FC<TimeframeFilterProps> = ({
  selectedTimeframe,
  onTimeframeChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingTimeframe, setPendingTimeframe] =
    useState<TimeframeOption>(selectedTimeframe);

  useEffect(() => {
    if (!isOpen) {
      setPendingTimeframe(selectedTimeframe);
    }
  }, [selectedTimeframe, isOpen]);

  const handleConfirm = () => {
    onTimeframeChange(pendingTimeframe);
    setIsOpen(false);
  };

  const handleReset = () => {
    setPendingTimeframe('1M');
    onTimeframeChange('1M');
    setIsOpen(false);
  };

  const options: TimeframeOption[] = ['1M', '5M', '1H'];

  return (
    <ColumnFilter
      header={<span>{selectedTimeframe}%</span>}
      isActive={selectedTimeframe !== '1M'}
      filterWidth="w-40"
      isOpen={isOpen}
      setIsOpen={setIsOpen}
    >
      <div className="grid grid-cols-1 gap-2 border-b border-default p-2">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => setPendingTimeframe(opt)}
            className={twMerge(
              'rounded-md py-1.5 text-xs font-semibold transition-colors border',
              pendingTimeframe === opt
                ? 'bg-white text-black border-white'
                : 'main-bg text-white border-[#3A3A3A] hover:bg-gray-700',
            )}
          >
            {opt}%
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 p-2">
        <button
          onClick={handleReset}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xxs font-semibold bg-[#2B2B2B] text-white hover:bg-[#3A3A3A] transition-colors"
        >
          <RotateCcw size={13} />
          RESET
        </button>
        <button
          onClick={handleConfirm}
          className="flex-1 rounded-md py-1.5 text-xxs font-semibold bg-white text-black hover:bg-gray-200 transition-colors"
        >
          CONFIRM
        </button>
      </div>
    </ColumnFilter>
  );
};
