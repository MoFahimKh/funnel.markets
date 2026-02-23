import { ColumnFilter } from '@/components/common/filter/columnFilter.component';
import { useState } from 'react';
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

  const filterOptions = ['ALL', 'ADD LP', 'REMOVE LP'];

  return (
    <ColumnFilter
      header="Type"
      isOpen={open}
      setIsOpen={setOpen}
      isActive={selectedType !== 'ALL'}
      filterWidth="w-32"
    >
      <div className="main-bg">
        <p className="text-muted font-medium text-xs px-2 pt-2 pb-1 ">Type</p>
        <div className="flex flex-col items-start justify-center text-white">
          {filterOptions.map((type, index) => (
            <div
              key={type}
              className="flex items-center gap-2 p-2 border-b border-default w-full hover:bg-black/50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedType === type}
                onChange={() => handleTypeClick(type)}
                className="cursor-pointer"
              />
              <p
                onClick={() => handleTypeClick(type)}
                className={twMerge(
                  ' text-left text-xs font-semibold text-white uppercase',
                  index === 2 && 'border-b-0',
                  selectedType === type
                    ? 'bg-black text-white'
                    : 'text-muted hover:text-white',
                )}
              >
                {type}
              </p>
            </div>
          ))}
        </div>
      </div>
    </ColumnFilter>
  );
};
