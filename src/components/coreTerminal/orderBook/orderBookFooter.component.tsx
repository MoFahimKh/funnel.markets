'use client';

import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

interface OrderBookFooterProps {
  setTabLayoutSetting: React.Dispatch<React.SetStateAction<'onlySell' | 'onlyBuy' | 'both'>>;
  grouping: number;
  setGrouping: (val: number) => void;
  baseToken: string;
  quoteToken: string;
  currentDenom: 'base' | 'quote';
  setDenom: (val: 'base' | 'quote') => void;
}

export const OrderBookFooter = ({
  setTabLayoutSetting,
  grouping,
  setGrouping,
  baseToken,
  quoteToken,
  currentDenom,
  setDenom,
}: OrderBookFooterProps) => {
  const [tokenModal, setTokenModal] = useState(false);
  const tokenModalRef = useRef<HTMLDivElement>(null);

  const [groupingModal, setGroupingModal] = useState(false);
  const groupingModalRef = useRef<HTMLDivElement>(null);

  useOnClickOutside(tokenModalRef, () => setTokenModal(false));
  useOnClickOutside(groupingModalRef, () => setGroupingModal(false));

  const groupingOptions = useMemo(() => {
    switch (baseToken) {
      case 'UBTC':
        return [1, 2, 5, 10, 100, 1000];
      case 'UETH':
        return [0.1, 0.2, 0.5, 1, 10, 100];
      case 'USOL':
        return [0.01, 0.02, 0.05, 0.1, 1, 10];
      case 'RUB':
        return [1, 2, 5, 10, 100, 1000];
      case 'XAUT0':
        return [0.1, 0.2, 0.5, 1, 10, 100];
      default:
        return [0.0001, 0.001, 0.01, 0.1, 1];
    }
  }, [baseToken]);

  const displayToken = currentDenom === 'base' ? baseToken : quoteToken;

  return (
    <div className="bg-default flex items-center justify-between px-2 py-2">
      <div className="flex gap-2">
        <button onClick={() => setTabLayoutSetting('both')}>
          <img
            src="/assets/icons/terminal/frame1.svg"
            alt=""
            className="h-4 w-4"
          />
        </button>
        <button onClick={() => setTabLayoutSetting('onlySell')}>
          <img
            src="/assets/icons/terminal/frame2.svg"
            alt=""
            className="h-4 w-4"
          />
        </button>
        <button onClick={() => setTabLayoutSetting('onlyBuy')}>
          <img
            src="/assets/icons/terminal/frame3.svg"
            alt=""
            className="h-4 w-4"
          />
        </button>
      </div>

      <div className="flex gap-2">
        {/* Token Denom Selector */}
        <button
          onClick={() => setTokenModal((p) => !p)}
          className="rounded-default relative flex items-center gap-1 bg-[#2B2B2B] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
          {displayToken}
          <ChevronDown
            size={12}
            fill="white"
          />
          <AnimatePresence>
            {tokenModal && (
              <div
                ref={tokenModalRef}
                className="main-bg rounded-default border-default absolute right-0 bottom-6 z-20 flex w-full flex-col border text-xs tracking-wide shadow-lg">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDenom('base');
                    setTokenModal(false);
                  }}
                  className="border-default border-b px-2 py-1.5 text-left text-white hover:bg-neutral-700">
                  {baseToken}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDenom('quote');
                    setTokenModal(false);
                  }}
                  className="px-2 py-1.5 text-left text-white hover:bg-neutral-700">
                  {quoteToken}
                </button>
              </div>
            )}
          </AnimatePresence>
        </button>

        <button
          onClick={() => setGroupingModal((p) => !p)}
          className="rounded-default relative flex items-center gap-1 bg-[#2B2B2B] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
          {grouping}
          <ChevronDown
            size={12}
            fill="white"
          />
          <AnimatePresence>
            {groupingModal && (
              <div
                ref={groupingModalRef}
                className="main-bg rounded-default border-default absolute right-0 bottom-6 z-20 flex w-16 flex-col border text-xs tracking-wide shadow-lg">
                {groupingOptions.map((val) => (
                  <button
                    key={val}
                    onClick={(e) => {
                      e.stopPropagation();
                      setGrouping(val);
                      setGroupingModal(false);
                    }}
                    className="border-default border-b px-2 py-1.5 text-left text-white last:border-0 hover:bg-neutral-700">
                    {val}
                  </button>
                ))}
              </div>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
};
