'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { twMerge } from 'tailwind-merge';
import { DashCheckbox } from './customCheckbox.component';

export interface CheckDropdownOption {
  value: string;
  label: string;
  color?: string;
}

interface CheckDropdownProps {
  options: CheckDropdownOption[];
  selected: string[];
  placeholder: string;
  onChange: (values: string[]) => void;
  width?: string;
}

export function CheckDropdown({
  options,
  selected,
  placeholder,
  onChange,
  width = 'w-28',
}: CheckDropdownProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useOnClickOutside(dropdownRef as React.RefObject<HTMLElement>, () =>
    setOpen(false),
  );

  const label = useMemo(() => {
    if (!selected || selected.length === 0) return placeholder;
    if (selected.length === 1) {
      const opt = options.find((o) => o.value === selected[0]);
      return opt?.label ?? placeholder;
    }
    return `${placeholder} (${selected.length})`;
  }, [selected, options, placeholder]);

  const isSelected = (value: string) => selected?.includes(value);

  const toggleValue = (value: string) => {
    // Special-case: value "" treated as All -> clears selection
    if (value === '') {
      onChange([]);
      setOpen(false);
      return;
    }
    const next = isSelected(value)
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    onChange(next);
  };

  const isDefaultState = selected.length === 0;

  return (
    <div ref={dropdownRef} className={`relative ${width}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="sm:border sm:border-default border-default flex items-center justify-between w-full card-bg sm:card-bg px-3 py-[6px] sm:py-1 rounded-[6.4px] sm:rounded text-sm font-medium"
      >
        <span className={isDefaultState ? 'text-muted' : 'text-white'}>
          {label}
        </span>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="flex items-center justify-center"
        >
          <ChevronDown
            className={`size-3 ${isDefaultState ? 'text-muted' : 'text-white'}`}
            strokeWidth={1.5}
          />
        </motion.div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute w-full bg-[#0D0D0F] rounded shadow-lg border border-default z-50 flex flex-col gap-[2px] mt-1 overflow-hidden"
          >
            {options.map((o) => {
              const checked = isSelected(o.value);
              return (
                <motion.button
                  key={o.value}
                  whileHover={{
                    backgroundColor: '#1b1b1b',
                    scale: 1.02,
                    transition: { duration: 0.15 },
                  }}
                  whileTap={{
                    scale: 0.98,
                    transition: { duration: 0.1 },
                  }}
                  onClick={() => toggleValue(o.value)}
                  className="flex items-center justify-between gap-2 w-full px-2 py-1 text-sm text-left rounded-sm"
                >
                  <span
                    className={twMerge(
                      'flex items-center gap-2 font-medium',
                      o.color ? `text-[${o.color}]` : 'text-white',
                    )}
                  >
                    {o.label}
                  </span>
                  {o.value !== '' && (
                    <DashCheckbox
                      checked={checked}
                      colors={{
                        bg: '#1b1b1b',
                        border: '#d1d6ee99',
                        borderActive: '#fffff',
                        borderHover: '#bbc1e1',
                      }}
                      size={0.65}
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
