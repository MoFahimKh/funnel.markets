'use client';

import Slider from '@/components/common/ui/sliderWithGradient.component';
import { useAccountStateHl } from '@/hooks/useAccountStateHl';
import { useHyperliquidSpotLive } from '@/hooks/useHyperliquidSpot';
import { formatPriceWithSubscript } from '@/utils/formatNumbers';
import { useWallets } from '@privy-io/react-auth';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

export const MarketBuySection = ({ ticker, amount, setAmount, selectedOption, limit, setLimit }: any) => {
  const [mode, setMode] = useState<'Market' | 'Limit'>('Market');
  const isBuy = selectedOption === 'BUY';
  const searchParams = useSearchParams();
  const quote = (searchParams?.get('quote') || 'USDC').toUpperCase();

  const [localTickerText, setLocalTickerText] = useState(amount || '');
  const [localQuoteText, setLocalQuoteText] = useState('');

  const isInternalChange = useRef(false);
  const hasInitializedLimit = useRef(false);

  const marketData = useHyperliquidSpotLive(ticker);
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(
    () => wallets.find((w) => w.walletClientType === 'external') || wallets[0],
    [wallets],
  );
  const evmAddress = activeEvmWallet?.address ?? '';
  const { balances, isLoading } = useAccountStateHl(evmAddress);

  const baseBalance = balances?.[ticker]?.total || 0;
  const quoteBalance = balances?.[quote]?.total || 0;
  const activeBalance = isBuy ? quoteBalance : baseBalance;

  useEffect(() => {
    if (marketData?.mark && !hasInitializedLimit.current) {
      if (!limit || limit === '') {
        setLimit(marketData.mark.toString());
      }
      hasInitializedLimit.current = true;
    }
  }, [marketData?.mark, limit, setLimit]);

  useEffect(() => {
    if (isInternalChange.current) return;

    setLocalTickerText(amount);

    if (amount && marketData?.mark) {
      setLocalQuoteText((parseFloat(amount) * marketData.mark).toFixed(6));
    } else if (!amount) {
      setLocalQuoteText('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount]);

  const onTickerInput = (val: string) => {
    isInternalChange.current = true;
    const sanitized = val.replace(/[^0-9.]/g, '');
    setLocalTickerText(sanitized);

    if (sanitized === '' || sanitized === '.') {
      setAmount('');
      setLocalQuoteText('');
    } else {
      const numeric = parseFloat(sanitized);
      setAmount(sanitized);
      if (marketData?.mark) {
        setLocalQuoteText((numeric * marketData.mark).toFixed(6));
      }
    }
    setTimeout(() => {
      isInternalChange.current = false;
    }, 0);
  };

  const onQuoteInput = (val: string) => {
    isInternalChange.current = true;
    const sanitized = val.replace(/[^0-9.]/g, '');
    setLocalQuoteText(sanitized);

    if (sanitized === '' || sanitized === '.') {
      setAmount('');
      setLocalTickerText('');
    } else {
      const numericQuote = parseFloat(sanitized);
      if (marketData?.mark && marketData.mark > 0) {
        const calcBase = (numericQuote / marketData.mark).toFixed(8);
        setAmount(calcBase);
        setLocalTickerText(calcBase);
      }
    }
    setTimeout(() => {
      isInternalChange.current = false;
    }, 0);
  };

  const sliderPercentage = useMemo(() => {
    if (!amount || !marketData?.mark || activeBalance <= 0) return 0;
    const currentBase = parseFloat(amount);
    let pct = 0;

    if (isBuy) {
      const currentQuoteCost = currentBase * marketData.mark;
      pct = (currentQuoteCost / quoteBalance) * 100;
    } else {
      pct = (currentBase / baseBalance) * 100;
    }
    return Math.min(Math.round(pct), 100);
  }, [amount, marketData?.mark, activeBalance, isBuy, quoteBalance, baseBalance]);

  return (
    <div className="border-default border-b">
      <div className="border-default flex items-center justify-between border-b p-2">
        <div className="flex items-center gap-2">
          {(['Market', 'Limit'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-default px-1.5 py-1 text-xs font-bold transition-colors ${
                mode === m ? 'bg-[#2B2B2B] text-white' : 'text-neutral-500'
              }`}>
              {m}
            </button>
          ))}
        </div>

        <p className="text-muted text-[11px] font-bold tracking-wide uppercase">
          Bal :{' '}
          <span className="text-white">
            {isLoading ? '...' : `${formatPriceWithSubscript(activeBalance, '0.00')} ${isBuy ? quote : ticker}`}
          </span>
        </p>
      </div>

      <div className="space-y-2 p-2">
        {mode === 'Limit' && (
          <div className="border-default rounded-default flex h-8 items-center justify-between border bg-[#171717] px-3">
            <p className="text-[10px] font-bold text-white/40 uppercase">Price ({quote})</p>
            <input
              type="text"
              placeholder="0.0"
              value={limit}
              className="w-1/2 bg-transparent text-right text-sm font-bold tracking-wide text-white outline-none"
              onChange={(e) => setLimit(e.target.value)}
            />
          </div>
        )}

        <div className="flex items-center gap-1">
          {/* Amount Input */}
          <div className="border-default rounded-default flex h-8 w-full items-center justify-between gap-2 border bg-[#171717] px-2.5 focus-within:border-white/30">
            <input
              type="text"
              inputMode="decimal"
              value={localTickerText}
              onChange={(e) => onTickerInput(e.target.value)}
              placeholder="0.0"
              className="w-full bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/20"
            />
            <p className="text-[10px] font-bold text-white/30 uppercase">{ticker}</p>
          </div>

          {/* Quote Input */}
          <div className="border-default rounded-default flex h-8 w-full items-center justify-between gap-2 border bg-[#171717] px-2.5 focus-within:border-white/30">
            <input
              type="text"
              inputMode="decimal"
              value={localQuoteText}
              onChange={(e) => onQuoteInput(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/20"
            />
            <p className="text-[10px] font-bold text-white/30 uppercase">{quote}</p>
          </div>
        </div>
      </div>

      <div className="px-3 pb-3">
        <Slider
          // FIX 3: Use a static key. Dynamic keys cause remounts on every price tick.
          key="amount-slider"
          initialValue={sliderPercentage}
          onChange={(val) => {
            if (!marketData?.mark) return;
            isInternalChange.current = false;

            if (isBuy) {
              const buyBase = (quoteBalance * (val / 100)) / marketData.mark;
              setAmount(buyBase > 0 ? buyBase.toFixed(8) : '');
            } else {
              const sellBase = baseBalance * (val / 100);
              setAmount(sellBase > 0 ? sellBase.toFixed(8) : '');
            }
          }}
        />
      </div>
    </div>
  );
};
