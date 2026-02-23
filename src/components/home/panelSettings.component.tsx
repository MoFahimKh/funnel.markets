import { Check, Filter, Search, X } from 'lucide-react';
import { useState } from 'react';
import { twMerge } from 'tailwind-merge';

export const PanelSettings = ({
  section,
  onClose,
}: {
  section: string;
  onClose: () => void;
}) => {
  const [checkedPads, setCheckedPads] = useState<Record<string, boolean>>({});
  const [filters, setFilters] = useState<
    Record<string, { min: string; max: string; error: string }>
  >({});

  const pads = [
    'Pumpfun',
    'Believe',
    'Bonk',
    'Boop',
    'Dynamic BC',
    'Launchlab',
    'Moonshot',
  ];

  const filterItems = [
    'Status',
    'MKT CAP',
    '1H TXS',
    'TOTAL HOLDERS',
    'NUMBER OF SNIPERS',
    'VOLUME',
    'AGE',
    'RUG',
    'BUNDLERS',
  ];

  const handlePadChange = (pad: string) => {
    setCheckedPads((prev) => ({
      ...prev,
      [pad]: !prev[pad],
    }));
  };

  const handleFilterChange = (
    item: string,
    field: 'min' | 'max',
    value: string,
  ) => {
    setFilters((prev) => {
      const current = prev[item] || { min: '', max: '', error: '' };
      const updated = { ...current, [field]: value };

      let error = '';
      const minVal = parseFloat(updated.min);
      const maxVal = parseFloat(updated.max);

      if (updated.min && isNaN(minVal)) {
        error = 'Invalid minimum value';
      } else if (updated.max && isNaN(maxVal)) {
        error = 'Invalid maximum value';
      } else if (updated.min && updated.max && minVal >= maxVal) {
        error = 'Minimum must be less than maximum';
      }

      return {
        ...prev,
        [item]: { ...updated, error },
      };
    });
  };

  const handleApply = () => {
    const hasErrors = Object.values(filters).some((filter) => filter.error);
    if (hasErrors) {
      return;
    }
    console.log('Filters applied:', filters);
    console.log('Selected pads:', checkedPads);
  };

  const handleReset = () => {
    setCheckedPads({});
    setFilters({});
  };

  return (
    <div className="bg-[#141417] border border-default rounded-default absolute w-[300px] top-12 z-20 right-3 shadow-2xl">
      <div className="space-y-3 p-4">
        <h3 className="text-xs font-medium text-gray-300 uppercase tracking-wide">
          Launch Pads
        </h3>
        <div className="grid grid-cols-2 gap-y-2 gap-x-2">
          {pads.map((pad) => (
            <label
              key={pad}
              className="flex items-center gap-2 text-sm cursor-pointer group p-1 rounded transition-colors"
            >
              <div className="relative">
                <input
                  type="checkbox"
                  checked={checkedPads[pad] || false}
                  onChange={() => handlePadChange(pad)}
                  className="sr-only"
                />
                <div
                  className={`w-3.5 h-3.5 border-2 transition-all duration-200 ${
                    checkedPads[pad]
                      ? 'bg-white border-white'
                      : 'bg-black border-gray-500 group-hover:border-gray-400'
                  }`}
                >
                  {checkedPads[pad] && (
                    <div className="w-full h-full flex items-center justify-center">
                      <Check strokeWidth={4} color="black" />
                    </div>
                  )}
                </div>
              </div>
              <span className="text-gray-300 group-hover:text-white transition-colors text-xs">
                {pad}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="w-full border-b border-default"></div>

      <div className="space-y-4 max-h-[25rem] overflow-y-auto overflow-x-hidden px-4 py-4">
        {filterItems.map((item, idx) => {
          const filterData = filters[item] || { min: '', max: '', error: '' };
          const hasError = Boolean(filterData.error);

          return (
            <div key={idx} className="space-y-2">
              <h4 className="text-xxs font-medium text-gray-200">{item}</h4>
              <div className="flex items-center justify-between gap-2">
                <div className="w-full">
                  <div
                    className={`flex items-center justify-between gap-2 bg-[#0D0D0F] border rounded-default transition-colors ${
                      hasError
                        ? 'border-red-500'
                        : 'border-white/10 focus-within:border-gray-400'
                    } px-2 py-1`}
                  >
                    <input
                      type="number"
                      value={filterData.min}
                      onChange={(e) =>
                        handleFilterChange(item, 'min', e.target.value)
                      }
                      placeholder="Min"
                      className="w-full px-1 font-medium text-xs border-none outline-none bg-transparent text-white placeholder-gray-500"
                    />
                    <span className="text-xs text-gray-400">%</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-gray-400 px-1">
                  TO
                </span>
                <div className="w-full">
                  <div
                    className={`flex items-center justify-between gap-2 bg-[#0D0D0F] border rounded-default transition-colors ${
                      hasError
                        ? 'border-red-500'
                        : 'border-white/10 focus-within:border-gray-400'
                    } px-2 py-1`}
                  >
                    <input
                      type="number"
                      value={filterData.max}
                      onChange={(e) =>
                        handleFilterChange(item, 'max', e.target.value)
                      }
                      placeholder="Max"
                      className="w-full px-1 font-medium text-xs border-none outline-none bg-transparent text-white placeholder-gray-500"
                    />
                    <span className="text-xs text-gray-400">%</span>
                  </div>
                </div>
              </div>
              {hasError && (
                <p className="text-xxs text-red-400 mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 flex items-center justify-center text-white text-xxs">
                    !
                  </span>
                  {filterData.error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex">
        <button
          onClick={handleApply}
          disabled={Object.values(filters).some((filter) => filter.error)}
          className={twMerge(
            'w-full card-bg text-white px-4 py-2 border-t border-r border-default text-sm  transition-all duration-200',
            Object.values(filters).some((filter) => filter.error) &&
              ' text-gray-500 cursor-not-allowed',
          )}
        >
          Apply
        </button>
        <button
          onClick={handleReset}
          className="w-full bg-[#2B2B2B] text-white px-4 py-2 border-t border-default text-sm transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
};
