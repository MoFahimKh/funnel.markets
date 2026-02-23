import { ColumnFilter } from '@/components/common/filter/columnFilter.component';
import { usePrivy } from '@privy-io/react-auth';
import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';

export const USDFilter = ({ filter, onFilterChange }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingRange, setPendingRange] = useState({ min: '', max: '' });

  const handlePresetClick = (min: number | null, max: number | null) => {
    onFilterChange({ min, max });
    setPendingRange({ min: '', max: '' });
    setIsOpen(false);
  };

  const handleConfirm = () => {
    const min = pendingRange.min ? parseFloat(pendingRange.min) * 1000 : null;
    const max = pendingRange.max ? parseFloat(pendingRange.max) * 1000 : null;
    onFilterChange({ min, max });
    setIsOpen(false);
  };

  const handleReset = () => {
    onFilterChange({ min: null, max: null });
    setPendingRange({ min: '', max: '' });
    setIsOpen(false);
  };

  const presets = [
    { label: '>500', min: 500, max: null },
    { label: '>1000', min: 1000, max: null },
    { label: '>5000', min: 5000, max: null },
  ];

  const isActive = filter.min !== null || filter.max !== null;

  return (
    <ColumnFilter
      header="USD VALUE"
      isActive={isActive}
      filterWidth="w-52"
      isOpen={isOpen}
      setIsOpen={setIsOpen}
    >
      <div className="p-2 border-b border-default">
        <p className="text-xs font-medium mb-2 text-muted">Total Value</p>
        <div className="flex flex-col gap-1 text-white">
          {presets.map((preset) => {
            const isSelected =
              filter.min === preset.min && filter.max === preset.max;
            return (
              <button
                key={preset.label}
                onClick={() => handlePresetClick(preset.min, preset.max)}
                className={twMerge(
                  'text-xs font-medium text-center py-1.5 w-full border rounded-default transition-colors',
                  isSelected
                    ? 'border-white bg-white text-black'
                    : 'border-default text-muted hover:border-gray-500 main-bg',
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
                onChange={(e) =>
                  setPendingRange((p) => ({ ...p, min: e.target.value }))
                }
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-transparent py-1.5 outline-none text-xs font-medium"
              />
              <span className="text-xs font-medium text-muted">K</span>
            </div>
            <span className="text-xs font-medium text-muted">to</span>
            <div className="flex items-center justify-between gap-1 w-full main-bg border border-default rounded-default px-2">
              <input
                type="number"
                placeholder="Max"
                value={pendingRange.max}
                onChange={(e) =>
                  setPendingRange((p) => ({ ...p, max: e.target.value }))
                }
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-transparent py-1.5 outline-none text-xs font-medium"
              />
              <span className="text-xs font-medium text-muted">K</span>
            </div>
          </div>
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

export const AddressFilter = ({
  traderAddressFilter,
  onFilterChange,
  header,
}: {
  traderAddressFilter: string;
  onFilterChange: (filter: string) => void;
  header?: string;
}) => {
  const { user } = usePrivy();
  const [open, setOpen] = useState(false);
  const [pendingFilter, setPendingFilter] = useState(traderAddressFilter);

  const selfAddress = useMemo(() => {
    if (!user || !user.wallet) return '';
    return user.wallet.address.toLowerCase();
  }, [user]);

  useEffect(() => {
    setPendingFilter(traderAddressFilter);
  }, [traderAddressFilter]);

  const handleConfirm = () => {
    onFilterChange(pendingFilter);
    setOpen(false);
  };

  const handleReset = () => {
    onFilterChange('');
    setPendingFilter('');
    setOpen(false);
  };

  const handleFilterSelf = () => {
    if (selfAddress) {
      setPendingFilter(selfAddress);
    }
  };

  return (
    <ColumnFilter
      header={header || 'TRADER'}
      isOpen={open}
      setIsOpen={setOpen}
      isActive={traderAddressFilter.trim() !== ''}
      placement="bottom-start"
      filterWidth="w-60"
    >
      <div className="p-2 w-full space-y-2 border-b border-default">
        <input
          type="text"
          placeholder="Enter trader address"
          value={pendingFilter}
          onChange={(e) => setPendingFilter(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="border border-default main-bg outline-none px-2 py-1.5 w-full rounded-default text-xs font-medium text-white"
        />
        <button
          onClick={handleFilterSelf}
          disabled={!selfAddress}
          className="text-xs font-medium bg-white w-full py-1.5 rounded-default text-black hover:bg-gray-200 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          Filter Your Wallet
        </button>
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
