import { ColumnFilter } from '@/components/common/filter/columnFilter.component';
import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';

export const TypeFilter = ({
  selectedType,
  onTypeChange,
}: {
  selectedType: string;
  onTypeChange: (type: string) => void;
}) => {
  const [open, setOpen] = useState(false);

  const handleTypeClick = (type: string) => {
    onTypeChange(type);
    setOpen(false);
  };

  return (
    <ColumnFilter
      header="Type"
      isOpen={open}
      setIsOpen={setOpen}
      isActive={selectedType !== 'ALL'}
      filterWidth="w-28"
    >
      <div className="flex flex-col items-start justify-center">
        {['ALL', 'BUY', 'SELL'].map((type, index) => (
          <p
            key={type}
            onClick={() => handleTypeClick(type)}
            className={twMerge(
              'p-2 border-b border-default w-full text-left hover:bg-black text-xs cursor-pointer font-medium uppercase',
              index === 2 && 'border-b-0',
              selectedType === type
                ? 'bg-black text-white'
                : 'text-muted hover:text-white',
            )}
          >
            {type}
          </p>
        ))}
      </div>
    </ColumnFilter>
  );
};

export const TnxFilter = ({ txHash, onConfirm, onReset }: any) => {
  const [open, setOpen] = useState(false);
  const [pendingTxHash, setPendingTxHash] = useState(txHash);

  useEffect(() => {
    setPendingTxHash(txHash);
  }, [txHash]);

  const handleConfirm = () => {
    onConfirm(pendingTxHash);
    setOpen(false);
  };

  const handleReset = () => {
    setPendingTxHash('');
    onReset();
    setOpen(false);
  };

  return (
    <ColumnFilter
      header="USER"
      isActive={txHash !== ''}
      isOpen={open}
      setIsOpen={setOpen}
      filterWidth="w-48"
    >
      <div className="p-2 mx-auto w-full border-b border-default">
        <input
          type="text"
          placeholder="Enter user address..."
          value={pendingTxHash}
          onChange={(e) => setPendingTxHash(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="main-bg px-2 py-1.5 w-full text-xs font-medium text-white border border-default rounded-default outline-none"
        />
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
