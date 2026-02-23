'use client';

import { DragHandle } from '@/components/coreTerminal/dragHandle.component';
import OrderBookSection from '@/components/coreTerminal/orderBook/orderBookSection.component';
import { RightSideBar } from '@/components/coreTerminal/rightSidebar/rightSideBar.component';
import SendTokenModal from '@/components/coreTerminal/sendTokenModal.component';
import { TableSection } from '@/components/coreTerminal/tableSection.component';
import { TerminalMobileNav } from '@/components/coreTerminal/terminalMobileNav.component';
import { TokenCoreDetails } from '@/components/coreTerminal/tokenCoreDetails.component';
import { useHyperliquidSpotLive } from '@/hooks/useHyperliquidSpot';
import useIsMobile from '@/hooks/useIsMobile';
import { useVerticalSplit } from '@/hooks/useVerticalSplit';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const DEFAULT_TICKER = 'HYPE';

const Page = () => {
  const params = useParams();
  const tokenIdParam = params?.tokenId as string;
  const [sendTokenModal, setSendTokenModal] = useState(false);
  const [isOrderBookExpanded, setIsOrderBookExpanded] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'trade' | 'orderBook' | 'tables'>('trade');
  const isMobile = useIsMobile();
  const ticker = tokenIdParam?.startsWith('0x') ? DEFAULT_TICKER : (tokenIdParam?.toUpperCase() ?? DEFAULT_TICKER);

  const { containerRef, topHeightPercent, isDragging, handleResizeStart } = useVerticalSplit();
  const marketData = useHyperliquidSpotLive(ticker);

  const handleToggleOrderBookExpand = () => {
    setIsOrderBookExpanded((prev) => !prev);
  };

  useEffect(() => {
    if (marketData?.mark) {
      const price = Number(marketData.mark);
      document.title = `${price} | ${marketData?.symbol} | Funnel`;
    } else {
      document.title = `${ticker} | Funnel`;
    }
  }, [marketData?.mark, ticker, marketData?.symbol]);

  return (
    <div className="flex h-full max-h-screen w-full flex-col overflow-hidden md:flex-row">
      <TerminalMobileNav
        selectedTab={selectedTab}
        setSelectedTab={setSelectedTab}
      />
      {!isMobile ? (
        <div className="invisible-scroll hidden h-full min-h-0 w-full overflow-hidden md:flex">
          <div
            ref={containerRef}
            className="grid h-full min-h-0 w-full flex-1 overflow-hidden"
            style={{
              gridTemplateColumns: 'minmax(0, 1fr) max-content',
              transition: isDragging ? 'none' : 'grid-template-rows 0.1s ease',
              gridTemplateRows: `minmax(0, ${topHeightPercent}%) minmax(0, ${100 - topHeightPercent}%)`,
              gridTemplateAreas: isOrderBookExpanded ? '"stats order" "table order"' : '"stats order" "table table"',
            }}>
            <div
              className="relative h-full min-h-0 w-full"
              style={{
                gridArea: 'stats',
                pointerEvents: isDragging ? 'none' : 'auto',
              }}>
              <TokenCoreDetails
                ticker={ticker}
                marketData={marketData}
              />

              <DragHandle onMouseDown={handleResizeStart} />
            </div>

            <div
              className="flex min-h-0 w-full"
              style={{
                gridArea: 'order',
                pointerEvents: isDragging ? 'none' : 'auto',
              }}>
              <OrderBookSection
                ticker={ticker}
                isExpanded={isOrderBookExpanded}
                onToggleExpand={handleToggleOrderBookExpand}
                marketData={marketData}
              />
            </div>

            <div
              className="invisible-scroll h-full min-h-0 w-full"
              style={{
                gridArea: 'table',
                pointerEvents: isDragging ? 'none' : 'auto',
              }}>
              <TableSection />
            </div>
          </div>

          <div className="border-default ml-auto min-h-0 w-full max-w-[18rem] overflow-hidden border-l">
            {ticker && <RightSideBar ticker={ticker} />}
          </div>

          {sendTokenModal && <SendTokenModal onClose={setSendTokenModal} />}

          {isDragging && <div className="fixed inset-0 z-[9999] cursor-row-resize bg-transparent" />}
        </div>
      ) : (
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto md:hidden">
          {selectedTab === 'trade' && (
            <div className="flex min-h-0 w-full flex-1 flex-col">
              <div className="flex w-full">
                <TokenCoreDetails
                  ticker={ticker}
                  marketData={marketData}
                />
              </div>
              <div className="border-t border-[#454545]/50">{ticker && <RightSideBar ticker={ticker} />}</div>
            </div>
          )}

          {selectedTab === 'orderBook' && (
            <div className="min-h-0 w-full flex-1">
              {ticker && (
                <OrderBookSection
                  ticker={ticker}
                  isExpanded={isOrderBookExpanded}
                  onToggleExpand={handleToggleOrderBookExpand}
                  marketData={marketData}
                />
              )}
            </div>
          )}

          {selectedTab === 'tables' && (
            <div className="min-h-0 w-full flex-1 overflow-hidden">
              <TableSection />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Page;
