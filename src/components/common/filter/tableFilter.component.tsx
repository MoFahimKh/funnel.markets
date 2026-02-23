'use client';

import { Funnel } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';

type TableFilterProps = {
  options: string[];
  selected: string;
  onChange: (value: string) => void;
  className?: string;
};

export const TableFilter = ({
  options,
  selected,
  onChange,
  className,
}: TableFilterProps) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [open]);

  const handleSelect = (value: string) => {
    onChange(value);
    setOpen(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={twMerge('relative', className)}>
      <Funnel
        fill="#727272"
        className="size-4 cursor-pointer text-[#727272]"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
      />
      {open && (
        <div className="bg-[#0D0D0F] border-default rounded-default absolute right-0 z-50 mt-2 w-32 border shadow-lg">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              className={twMerge(
                'border-default w-full block border-b  px-3 py-1.5 text-left text-xs font-medium uppercase last:border-b-0',
                selected === option ? 'bg-black text-white' : 'text-muted hover:bg-black hover:text-white',
              )}>
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

