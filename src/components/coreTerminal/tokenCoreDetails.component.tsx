'use client';

import { truncateAddress } from '@/config/truncateAddress';
import useIsMobile from '@/hooks/useIsMobile';
import type { HyperliquidSpotLiveData } from '@/hooks/useHyperliquidSpot';
import { formatTokenValue } from '@/utils/formatNumbers';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ComponentLoader } from '../common/loader.component';
import { TerminalTokenInfoSkeleton } from '../common/loadingSkeletons/terminalTokenInfoSkeleton.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { TokenIcon } from '../common/tokenIcon.component';
import TVChartWidget from '../tradingview/hlTradingView.component';
import { TokenSelectionModal } from './tokenSelectionModal';

type TokenCoreDetailsProps = {
  ticker: string;
  marketData: HyperliquidSpotLiveData;
};

export const TokenCoreDetails = ({ ticker, marketData }: TokenCoreDetailsProps) => {
  const [tokenSelectionModal, setTokenSelectionModal] = useState(false);
  const [isDetailsCollapsed, setIsDetailsCollapsed] = useState(false);
  const isLoading = !marketData || !marketData.pairId || !ticker;
  const isMobile = useIsMobile();

  const infoSectionClass = useMemo(
    () =>
      [
        'flex w-full flex-col gap-2 px-4 transition-all duration-300 ease-in-out md:flex-row md:gap-3 overflow-hidden',
        isDetailsCollapsed ? 'max-h-0 py-0 opacity-0 pointer-events-none' : 'max-h-[500px] py-3 opacity-100',
      ].join(' '),
    [isDetailsCollapsed],
  );

  return (
    <div className="border-default flex h-full min-h-0 w-full flex-1 flex-col md:border-r">
      {isLoading ? (
        <TerminalTokenInfoSkeleton />
      ) : (
        <div className="relative pb-4">
          <div
            className={infoSectionClass}
            aria-hidden={isDetailsCollapsed}>
            <div className="flex shrink-0 items-center gap-2">
              <TokenIcon
                symbol={ticker}
                size={10}
              />
              <div
                onClick={() => setTokenSelectionModal(true)}
                className="flex flex-col">
                <button className="flex cursor-pointer items-center gap-1">
                  <p className="text-md font-medium tracking-wide text-white uppercase">{marketData.symbol}</p>
                  <ChevronDown
                    size={13}
                    fill="white"
                  />
                </button>
              </div>
            </div>

            <div className="flex w-full flex-col justify-between gap-2 md:flex-row md:flex-nowrap md:items-center md:justify-start md:gap-6">
              <div className="flex w-full items-center justify-between gap-4 md:contents">
                <div className="flex flex-col">
                  <span className="text-muted text-[10px] font-bold uppercase">Price</span>
                  <p className="text-sm font-medium text-white">{marketData.mark.toLocaleString()}</p>
                </div>

                <div className="flex flex-col">
                  <span className="text-muted text-[10px] font-bold uppercase">24H Change</span>
                  <p className={`text-sm font-medium ${marketData.changePct >= 0 ? 'text-[#00FF26]' : 'text-red-500'}`}>
                    {marketData.changePct >= 0 ? '+' : ''}
                    {marketData.changePct.toFixed(2)}%
                  </p>
                </div>

                <div className="flex flex-col">
                  <span className="text-muted text-[10px] font-bold uppercase">24H Volume</span>
                  <p className="text-sm font-medium text-white">${formatTokenValue(marketData.volume24h, '0.00a')}</p>
                </div>
              </div>

              <div className="flex w-full items-center justify-between gap-4 md:contents">
                <div className="flex flex-col">
                  <span className="text-muted text-[10px] font-bold uppercase">Market Cap</span>
                  <p className="text-sm font-medium text-white">${formatTokenValue(marketData.marketCap, '0.00a')}</p>
                </div>

                <div className="flex flex-col">
                  <span className="text-muted text-[10px] font-bold uppercase">Contract</span>
                  <div className="flex items-center justify-center gap-2">
                    <p className="text-sm font-medium text-white">{truncateAddress(marketData?.tokenId)}</p>
                    <CopyWithFeedback
                      textToCopy={marketData?.tokenId}
                      className="mt-1"
                      showMessage={false}
                    />
                    <a
                      href={`https://app.hyperliquid.xyz/explorer/token/${marketData?.tokenId}`}
                      target="_blank"
                      rel="noreferrer">
                      <ExternalLink
                        size={13}
                        className="cursor-pointer text-white/50 transition-colors hover:text-white"
                      />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {!isMobile && (
            <CollapseToggle
              isCollapsed={isDetailsCollapsed}
              onClick={() => setIsDetailsCollapsed((prev) => !prev)}
            />
          )}
        </div>
      )}
      {tokenSelectionModal && <TokenSelectionModal onClose={() => setTokenSelectionModal(false)} />}

      <div className="border-default relative min-h-[320px] flex-1 border-t md:min-h-0">
        {isLoading ? (
          <ComponentLoader
            width={100}
            height={100}
          />
        ) : (
          <TVChartWidget
            tokenSymbol={marketData.pairId}
            ticker={ticker}
          />
        )}
      </div>
    </div>
  );
};

const CollapseToggle = ({
  isCollapsed,
  onClick,
}: {
  isCollapsed: boolean;
  onClick: () => void;
}) => {
  const label = isCollapsed ? 'Expand pool stats' : 'Collapse pool stats';

  return (
    <button
      type="button"
      aria-pressed={!isCollapsed}
      aria-label={label}
      onClick={onClick}
      className="border-default card-bg absolute -bottom-2 left-4 z-50 flex h-3.5 w-14 cursor-pointer items-center justify-center rounded-b-md border-x border-b text-neutral-400 transition-colors duration-150 hover:text-white">
      <svg
        width="24"
        height="8"
        viewBox="0 0 24 8"
        fill="none"
        className={`overflow-visible transition-transform duration-200 ${!isCollapsed ? 'rotate-180' : ''}`}>
        <line
          x1="6"
          y1="4"
          x2="12"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"></line>
        <line
          x1="12"
          y1="6"
          x2="18"
          y2="4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"></line>
      </svg>
    </button>
  );
};
