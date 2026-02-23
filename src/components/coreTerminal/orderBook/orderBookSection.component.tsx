'use client';

import ExpandButton from '@/components/common/expandButton.component';
import { useHyperliquidMarketData } from '@/hooks/useHyperliquidMarketData';
import type { HyperliquidSpotLiveData } from '@/hooks/useHyperliquidSpot';
import { useTickerGrouping } from '@/hooks/useTickerGrouping';
import { useEffect, useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { OrderBookContent, OrderBookContentProps, TradeHistoryContent } from './orderBookContent.component';
import { OrderBookHeader } from './orderbookHeader.component';

export type LayoutType = 'tab' | 'stacked' | 'large';

type OrderBookSectionProps = {
  ticker: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  marketData: HyperliquidSpotLiveData;
};

type Denom = 'base' | 'quote';
type TabView = 'orderBook' | 'traders';

export default function OrderBookSection({ ticker, isExpanded, onToggleExpand, marketData }: OrderBookSectionProps) {
  const quoteToken = marketData?.quoteSymbol ?? 'USDC';

  const [grouping, setGrouping] = useTickerGrouping(ticker);
  const [denom, setDenom] = useState<Denom>('base');
  const currentPrice = marketData?.mark || 25;

  const {
    asks,
    bids,
    trades: tradeHistory,
    spread,
    spreadPercent,
  } = useHyperliquidMarketData(marketData?.pairId, grouping, currentPrice, denom);

  const [currentTab, setCurrentTab] = useState<TabView>('orderBook');
  const [currentOrderbookLayout, setCurrentOrderbookLayout] = useState<LayoutType>('tab');
  const [tabLayoutSetting, setTabLayoutSetting] = useState<'onlySell' | 'onlyBuy' | 'both'>('both');

  const sellScrollRef = useRef<HTMLDivElement | null>(null);
  const hasSnappedRef = useRef(false);

  const isTabLayout = currentOrderbookLayout === 'tab';
  const isStackedLayout = currentOrderbookLayout === 'stacked';
  const isLargeLayout = currentOrderbookLayout === 'large';
  const showSellSide = tabLayoutSetting !== 'onlyBuy';
  const showBuySide = tabLayoutSetting !== 'onlySell';
  const showSpread = showSellSide && showBuySide;

  useEffect(() => {
    hasSnappedRef.current = false;
  }, [ticker, grouping, denom, currentTab, currentOrderbookLayout, tabLayoutSetting]);

  useEffect(() => {
    if (!showSellSide) return;
    if (asks.length > 0 && !hasSnappedRef.current) {
      const el = sellScrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
        hasSnappedRef.current = true;
      }
    }
  }, [asks.length, showSellSide]);

  const amountLabel = denom === 'base' ? `AMOUNT(${ticker})` : `SIZE(${quoteToken})`;
  const totalLabel = denom === 'base' ? `TOTAL(${ticker})` : `TOTAL(${quoteToken})`;

  const orderBookContentProps: OrderBookContentProps = {
    asks,
    bids,
    showSellSide,
    showBuySide,
    showSpread,
    isStackedLayout,
    sellScrollRef,
    spread,
    spreadPercent,
    grouping,
    setGrouping,
    baseToken: ticker,
    quoteToken,
    denom,
    setDenom,
    setTabLayoutSetting,
  };

  return (
    <div
      className={twMerge(
        'border-default relative flex h-full min-h-0 w-full shrink-0 flex-col overflow-hidden border-b transition-[max-height] duration-300 ease-in-out md:border-b-0 md:border-l md:overflow-hidden',
        isLargeLayout ? 'md:w-[35rem]' : 'md:w-[18rem]',
      )}>
      <OrderBookHeader
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentOrderbookLayout={currentOrderbookLayout}
        setCurrentOrderbookLayout={setCurrentOrderbookLayout}
        settableLayoutSetting={setTabLayoutSetting}
        isTabLayout={isTabLayout}
        isLargeLayout={isLargeLayout}
      />
      <div className="min-h-0 flex-1 overflow-hidden">
        {isTabLayout && (
          <div className="flex h-full min-h-0 flex-col">
            <ColumnHeader
              view={currentTab}
              amountLabel={amountLabel}
              totalLabel={totalLabel}
              ticker={ticker}
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {currentTab === 'orderBook' ? (
                <OrderBookContent {...orderBookContentProps} />
              ) : (
                <TradeHistoryContent tradeHistory={tradeHistory} />
              )}
            </div>
          </div>
        )}
        {isStackedLayout && (
          <div className="flex h-full min-h-0 flex-col">
            <ColumnHeader
              view="orderBook"
              amountLabel={amountLabel}
              totalLabel={totalLabel}
              ticker={ticker}
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <OrderBookContent {...orderBookContentProps} />
            </div>
            <ColumnHeader
              view="traders"
              amountLabel={amountLabel}
              totalLabel={totalLabel}
              ticker={ticker}
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <TradeHistoryContent tradeHistory={tradeHistory} />
            </div>
          </div>
        )}
        {isLargeLayout && (
          <div className="flex h-full min-h-0">
            <div className="flex min-h-0 flex-1 flex-col">
              <ColumnHeader
                view="orderBook"
                amountLabel={amountLabel}
                totalLabel={totalLabel}
                ticker={ticker}
              />
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <OrderBookContent {...orderBookContentProps} />
              </div>
            </div>
            <div className="flex min-h-0 flex-[0.85] flex-col">
              <ColumnHeader
                view="traders"
                amountLabel={amountLabel}
                totalLabel={totalLabel}
                ticker={ticker}
              />
              <div className="border-default flex min-h-0 flex-1 flex-col overflow-hidden border-l">
                <TradeHistoryContent tradeHistory={tradeHistory} />
              </div>
            </div>
          </div>
        )}
      </div>
      <ExpandButton
        onClick={onToggleExpand}
        isExpanded={isExpanded}
        isLargeLayout={isLargeLayout}
      />
    </div>
  );
}

type ColumnHeaderProps = {
  view: TabView;
  amountLabel: string;
  totalLabel: string;
  ticker: string;
};

const ColumnHeader = ({ view, amountLabel, totalLabel, ticker }: ColumnHeaderProps) => (
  <div className="border-default z-[10] grid grid-cols-[0.7fr_1fr_1fr] border-b bg-[#0D0D0E] text-xs font-bold text-neutral-500 uppercase">
    <span className="w-full px-2 py-1.5 text-left text-[11px]">PRICE</span>
    <span className="ml-7 w-full py-1.5 text-left text-[11px]">
      {view === 'orderBook' ? amountLabel : `Size(${ticker})`}
    </span>
    <span className="w-full px-2 py-1.5 text-right text-[11px]">{view === 'orderBook' ? totalLabel : 'Time'}</span>
  </div>
);
