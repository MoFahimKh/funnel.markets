'use client';

import { useState } from 'react';

import { usePrivy } from '@privy-io/react-auth';
import { twMerge } from 'tailwind-merge';
import { AccountInfo } from './accountInfo.component';
import { MarketBuySection } from './marketBuySection.component';
import { RouteInfo } from './routeInfo.component';

const TokenBuySelButtons = ({
  setSelectedOption,
  selectedOption,
  className,
}: {
  setSelectedOption: (value: 'BUY' | 'SELL') => void;
  selectedOption: 'BUY' | 'SELL';
  className?: string;
}) => {
  return (
    <div className={twMerge('grid grid-cols-2 font-medium', className)}>
      <button
        onClick={() => setSelectedOption('BUY')}
        className={twMerge(
          'cursor-pointer py-2 text-center text-xs leading-0 font-bold',
          selectedOption === 'BUY' ? 'bg-[#00c22063] text-[#00FF26]' : 'text-muted',
        )}>
        BUY
      </button>
      <button
        onClick={() => setSelectedOption('SELL')}
        className={twMerge(
          'cursor-pointer py-2 text-center text-xs font-bold',
          selectedOption === 'SELL' ? 'bg-[#ff000063] text-[#FF0000]' : 'text-muted',
        )}>
        SELL
      </button>
    </div>
  );
};

export const RightSideBar = ({ ticker }: any) => {
  const [selectedOption, setSelectedOption] = useState<'BUY' | 'SELL'>('BUY');
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState('');
  const { authenticated, login } = usePrivy();

  return (
    <div className="invisible-scroll flex h-full min-h-0 flex-col overflow-y-auto">
      <div className="sticky top-0 z-10 bg-[#121212]">
        <TokenBuySelButtons
          selectedOption={selectedOption}
          setSelectedOption={setSelectedOption}
          className="border-default border-b"
        />
      </div>
      <div className="flex flex-col">
        {ticker && (
          <MarketBuySection
            ticker={ticker}
            amount={amount}
            limit={limit}
            setLimit={setLimit}
            setAmount={setAmount}
            selectedOption={selectedOption}
          />
        )}
        <RouteInfo
          ticker={ticker}
          amountIn={amount}
          selectedOption={selectedOption}
          authenticated={authenticated}
          login={login}
        />
        <AccountInfo />
      </div>
    </div>
  );
};
