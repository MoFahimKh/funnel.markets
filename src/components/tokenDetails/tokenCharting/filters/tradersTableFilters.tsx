import { ColumnFilter } from '@/components/common/filter/columnFilter.component';
import { usePrivy } from '@privy-io/react-auth';
import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export const TraderFilter = ({
  traderAddressFilter,
  onFilterChange,
}: {
  traderAddressFilter: string;
  onFilterChange: (filter: string) => void;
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
      header="TRADER"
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
