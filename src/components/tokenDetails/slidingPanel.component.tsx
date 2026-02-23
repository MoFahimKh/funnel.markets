'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

interface SlidingPanelProps {
  side: 'left' | 'right';
  isVisible: boolean;
  onToggle: () => void;
  width: number;
  children: React.ReactNode;
}

export const SlidingPanel: React.FC<SlidingPanelProps> = ({
  side,
  isVisible,
  onToggle,
  width,
  children,
}) => {
  const isLeft = side === 'left';
  const CloseIcon = isLeft ? ChevronLeft : ChevronRight;
  const OpenIcon = isLeft ? ChevronRight : ChevronLeft;

  const closeButtonPositionClass = isLeft
    ? '-right-0 rounded-bl-md rounded-tl-md border-r-0'
    : '-left-0 rounded-br-md rounded-tr-md border-l-0';

  const openButtonPositionClass = isLeft
    ? 'left-0 rounded-br-md rounded-tr-md border-l-0'
    : 'right-0 rounded-bl-md rounded-tl-md border-r-0';

  return (
    <>
      <motion.div
        key={`${side}-panel`}
        initial={{ width: isVisible ? width : 0 }}
        animate={{
          width: isVisible ? width : 0,
          opacity: isVisible ? 1 : 0,
        }}
        transition={{ type: 'spring', stiffness: 200, damping: 30 }}
        className={twMerge(
          'main-bg relative h-full min-h-0 overflow-hidden border-default',
          isLeft ? 'border-r' : 'border-l',
        )}
      >
        <div style={{ width: `${width}px` }} className="h-full overflow-hidden">
          {children}
        </div>

        <AnimatePresence>
          {isVisible && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                onClick={onToggle}
                className={twMerge(
                  'flex items-center justify-center absolute z-10 top-2 card-bg border border-default w-3 h-6 cursor-pointer',
                  closeButtonPositionClass,
                )}
              >
                <button
                  className="hover:text-white/50 transition-colors duration-200"
                  aria-label={`Close ${side} panel`}
                >
                  <CloseIcon className="w-2 h-2" strokeWidth={5} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {!isVisible && (
          <motion.div
            key={`${side}-open-button`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.1 }}
            className={twMerge(
              'flex items-center justify-center absolute z-10 top-2 card-bg border border-default w-3 h-6 cursor-pointer',
              openButtonPositionClass,
            )}
            onClick={onToggle}
          >
            <button
              className="hover:text-white/50 transition-colors duration-200"
              aria-label={`Open ${side} panel`}
            >
              <OpenIcon className="w-2 h-2" strokeWidth={5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
