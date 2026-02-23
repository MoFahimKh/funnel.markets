import { useState, useEffect } from 'react';
import { twMerge } from 'tailwind-merge';
import { RotateCcw } from 'lucide-react';
import { ColumnFilter } from './columnFilter.component';

type Preset = {
  label: string;
  min: number | null;
  max: number | null;
};

interface RangeFilterProps {
  filter: { min: number | null; max: number | null };
  onFilterChange: (range: { min: number | null; max: number | null }) => void;
  header: string;
  title: string;
  presets: Preset[];
  unit?: string;
}

export const RangeFilter = ({
  filter,
  onFilterChange,
  header,
  title,
  presets,
  unit,
}: RangeFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingRange, setPendingRange] = useState({ min: '', max: '' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (filter.min === null && filter.max === null) {
      setPendingRange({ min: '', max: '' });
    }
  }, [filter]);

  const handleInputChange = (field: 'min' | 'max', value: string) => {
    if (error) setError(null);
    setPendingRange((p) => ({ ...p, [field]: value }));
  };

  const handlePresetClick = (min: number | null, max: number | null) => {
    setError(null);
    onFilterChange({ min, max });
    setPendingRange({ min: '', max: '' });
    setIsOpen(false);
  };

  const handleConfirm = () => {
    const multiplier = unit === 'M' ? 1000000 : unit === 'K' ? 1000 : 1;
    const minVal = pendingRange.min
      ? parseFloat(pendingRange.min) * multiplier
      : null;
    const maxVal = pendingRange.max
      ? parseFloat(pendingRange.max) * multiplier
      : null;

    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setError('Invalid Range');
      return;
    }

    setError(null);
    onFilterChange({ min: minVal, max: maxVal });
    setIsOpen(false);
  };

  const handleReset = () => {
    setError(null);
    onFilterChange({ min: null, max: null });
    setPendingRange({ min: '', max: '' });
    setIsOpen(false);
  };

  const isActive = filter.min !== null || filter.max !== null;

  return (
    <ColumnFilter
      header={header}
      isActive={isActive}
      filterWidth="w-48"
      isOpen={isOpen}
      setIsOpen={setIsOpen}
    >
      <div className="p-2 border-b border-default">
        <p className="text-xs font-medium mb-2 text-muted">{title}</p>
        <div className="flex flex-col gap-1 text-white">
          {presets.map((preset) => {
            const isSelected =
              filter.min === preset.min && filter.max === preset.max;
            return (
              <button
                key={preset.label}
                onClick={() => handlePresetClick(preset.min, preset.max)}
                className={twMerge(
                  'text-xs font-semibold text-center py-1.5 w-full border rounded-default transition-colors',
                  isSelected
                    ? 'border-white bg-white text-black'
                    : 'border-default text-white hover:border-gray-500 main-bg',
                )}
              >
                {preset.label}
              </button>
            );
          })}
          <div className="flex justify-between items-center gap-1.5 mt-1">
            <div className="flex items-center justify-between gap-1 w-full main-bg border border-default rounded-default px-2">
              <input
                type="number"
                placeholder="Min"
                value={pendingRange.min}
                onChange={(e) => handleInputChange('min', e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-transparent py-1.5 outline-none text-xs font-medium"
              />
              {unit && (
                <span className="text-xs font-medium text-white">{unit}</span>
              )}
            </div>
            <span className="text-xs font-medium text-muted">to</span>
            <div className="flex items-center justify-between gap-1 w-full main-bg border border-default rounded-default px-2">
              <input
                type="number"
                placeholder="Max"
                value={pendingRange.max}
                onChange={(e) => handleInputChange('max', e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-transparent py-1.5 outline-none text-xs font-medium"
              />
              {unit && (
                <span className="text-xs font-medium text-white">{unit}</span>
              )}
            </div>
          </div>
          {error && (
            <p className="text-red-500 text-xxs mt-2 text-center px-1">
              {error}
            </p>
          )}
        </div>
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
