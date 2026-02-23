'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { twMerge } from 'tailwind-merge';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: string;
  color?: string;
}

interface DropdownProps {
  options: DropdownOption[];
  selected: string | null;
  placeholder: string;
  onSelect: (value: string) => void;
  width?: string;
  height?: string;
}

export function Dropdown({
  options,
  selected,
  placeholder,
  onSelect,
  width = 'w-28',
  height,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useOnClickOutside(dropdownRef as React.RefObject<HTMLElement>, () =>
    setOpen(false),
  );

  const current = options.find((o) => o.value === selected);

  return (
    <div ref={dropdownRef} className={`relative ${width} `}>
      <button
        onClick={() => setOpen(!open)}
        className="border border-default flex items-center justify-between w-full card-bg px-3 py-1 rounded text-sm font-medium"
      >
        <div className="flex items-center gap-2">
          {current ? (
            <>
              {current.icon && (
                <img
                  src={current.icon}
                  alt="token_image"
                  className="w-4 h-4 rounded-full"
                />
              )}
              <span style={{ color: current.color || 'white' }}>
                {current.label}
              </span>
            </>
          ) : (
            <span className="text-muted">{placeholder}</span>
          )}
        </div>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="flex items-center justify-center"
        >
          <ChevronDown
            className="pointer-events-none w-3 h-3"
            color="gray"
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
            className={twMerge(
              'absolute bg-[#0D0D0F] rounded shadow-lg border border-default z-50 flex flex-col gap-[2px] mt-1',
              width,
            )}
          >
            {options.map((o) => (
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
                onClick={() => {
                  if (selected === o.value) {
                    onSelect('');
                  } else {
                    onSelect(o.value);
                  }
                  setOpen(false);
                }}
                className="flex items-center gap-2 w-full px-2 py-1 text-sm text-left rounded-sm whitespace-nowrap"
              >
                {o.icon && (
                  <img src={o.icon} alt="" className="w-4 h-4 rounded-full" />
                )}
                <span style={{ color: o.color || 'white' }}>{o.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
