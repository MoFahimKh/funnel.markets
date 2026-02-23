import { useHyperliquidMarketData } from '@/hooks/useHyperliquidMarketData';
import { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { twMerge } from 'tailwind-merge';
import { BuyOrderCard, SellOrderCard, TradeHistoryCard } from './orderBookCards.component';
import { OrderBookFooter } from './orderBookFooter.component';

type MarketSnapshot = ReturnType<typeof useHyperliquidMarketData>;
type OrderSideLevels = MarketSnapshot['asks'];
type SpreadValue = MarketSnapshot['spread'];
type SpreadPercentValue = MarketSnapshot['spreadPercent'];
type TradeHistoryEntries = MarketSnapshot['trades'];
type Denom = 'base' | 'quote';

export type OrderBookContentProps = {
  asks: OrderSideLevels;
  bids: OrderSideLevels;
  showSellSide: boolean;
  showBuySide: boolean;
  showSpread: boolean;
  isStackedLayout: boolean;
  sellScrollRef: MutableRefObject<HTMLDivElement | null>;
  spread: SpreadValue;
  spreadPercent: SpreadPercentValue;
  grouping: number;
  setGrouping: Dispatch<SetStateAction<number>>;
  baseToken: string;
  quoteToken: string;
  denom: Denom;
  setDenom: Dispatch<SetStateAction<Denom>>;
  setTabLayoutSetting: Dispatch<SetStateAction<'onlySell' | 'onlyBuy' | 'both'>>;
};

type SpreadRowProps = {
  spread: SpreadValue;
  spreadPercent: SpreadPercentValue;
};

const SpreadRow = ({ spread, spreadPercent }: SpreadRowProps) => (
  <div className="border-default grid grid-cols-3 border-t border-b px-4 py-1.5 text-xs font-bold text-neutral-200">
    <span className="text-[11px]">Spread</span>
    <span className="text-center text-[11px]">{spread}</span>
    <span className="text-right text-[11px]">{spreadPercent}</span>
  </div>
);

type TradeHistoryContentProps = {
  tradeHistory: TradeHistoryEntries;
};

export const TradeHistoryContent = ({ tradeHistory }: TradeHistoryContentProps) => (
  <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
    <div className="invisible-scroll min-h-0 flex-1 overflow-y-auto">
      <TradeHistoryCard tradeHistory={tradeHistory} />
    </div>
  </div>
);

export const OrderBookContent = ({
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
  baseToken,
  quoteToken,
  denom,
  setDenom,
  setTabLayoutSetting,
}: OrderBookContentProps) => (
  <div className="flex h-full min-h-0 flex-col">
    {showSellSide && (
      <div
        ref={sellScrollRef}
        className={twMerge('invisible-scroll min-h-0 flex-1 overflow-y-auto')}>
        <div className="flex min-h-full flex-col justify-end">
          <SellOrderCard asks={asks} />
        </div>
      </div>
    )}
    {showSpread && (
      <div className="shrink-0">
        <SpreadRow
          spread={spread}
          spreadPercent={spreadPercent}
        />
      </div>
    )}
    {showBuySide && (
      <div className={twMerge('invisible-scroll min-h-0 flex-1 overflow-y-auto')}>
        <BuyOrderCard bids={bids} />
      </div>
    )}
    {!isStackedLayout && (
      <div className="shrink-0">
        <OrderBookFooter
          setTabLayoutSetting={setTabLayoutSetting}
          grouping={grouping}
          setGrouping={setGrouping}
          baseToken={baseToken}
          quoteToken={quoteToken}
          currentDenom={denom}
          setDenom={setDenom}
        />
      </div>
    )}
  </div>
);
