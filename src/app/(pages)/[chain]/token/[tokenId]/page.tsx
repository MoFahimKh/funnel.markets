'use client';

import { ComponentLoader } from '@/components/common/loader.component';
import { LeftSidebar, TokenChartingInfo, TokenMetadataInfo } from '@/components/tokenDetails';
import PoolInfoSectionMobile from '@/components/tokenDetails/mobile/poolInfoSectionMobile.component';
import TableSectionMobile from '@/components/tokenDetails/mobile/tableSectionMobile.component';
import TradeSectionMobile from '@/components/tokenDetails/mobile/tradeSectionMobile.component';
import { SlidingPanel } from '@/components/tokenDetails/slidingPanel.component';
import { usePoolContext } from '@/hooks/usePoolContext';
import { ChartNoAxesColumn, FileText, Server } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';

const TradingDashboard: React.FC = () => {
  const [leftPanelVisible, setLeftPanelVisible] = useState(true);
  const [rightPanelVisible, setRightPanelVisible] = useState(true);
  const [selectedPanelMobile, setSelectedPanelMobile] = useState<'trade' | 'poolInfo' | 'tables'>('trade');

  const searchParams = useSearchParams();
  const spKey = searchParams.toString();

  const { isLoading, error, activePoolId, primaryTokenSymbol } = usePoolContext();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const raw = searchParams.get('src')?.toLowerCase();

    let value = 'uniV3';
    if (raw === 'kittenswapv3') value = 'kittenV3';
    if (raw === 'projectxv3') value = 'projectXV3';
    if (raw === 'funnelv3') value = 'funnelv3';
    if (raw === 'funnelv3hip1') value = 'funnelv3Hip';
    else if (raw === 'hyperswapv2') value = 'uniV2';

    localStorage.setItem('ACTIVE_POOL_SRC', value);
  }, [searchParams]);

  return (
    <>
      <div className="main-bg relative hidden h-full max-h-screen text-white md:flex">
        <SlidingPanel
          side="left"
          isVisible={leftPanelVisible}
          onToggle={() => setLeftPanelVisible(!leftPanelVisible)}
          width={250}>
          <LeftSidebar trendSourceType="v3" />
        </SlidingPanel>

        <div className="relative flex flex-1 flex-col overflow-hidden">
          {isLoading ? (
            <ComponentLoader
              width={120}
              height={120}
            />
          ) : error ? (
            <div className="flex flex-grow items-center justify-center text-red-500">{error}</div>
          ) : activePoolId ? (
            <TokenChartingInfo
              key={activePoolId}
              poolId={activePoolId}
            />
          ) : (
            <div className="text-muted flex flex-grow items-center justify-center">Please select a token or pool.</div>
          )}
        </div>

        <SlidingPanel
          side="right"
          isVisible={rightPanelVisible}
          onToggle={() => setRightPanelVisible(!rightPanelVisible)}
          width={350}>
          {isLoading ? (
            <ComponentLoader
              width={120}
              height={120}
            />
          ) : activePoolId ? (
            <TokenMetadataInfo
              key={spKey}
              poolId={activePoolId}
              poolType="v3"
              primaryTokenSymbolRef={primaryTokenSymbol}
            />
          ) : (
            <div className="text-muted p-4 text-center">No pool selected for metadata.</div>
          )}
        </SlidingPanel>
      </div>
      <div className="main-bg relative flex h-full max-h-screen flex-col text-white md:hidden">
        <div className="border-default grid h-12 shrink-0 grid-cols-3 border-b">
          <button
            onClick={() => setSelectedPanelMobile('trade')}
            className={twMerge(
              'border-default flex items-center justify-center gap-1.5 border-r',
              selectedPanelMobile === 'trade' && 'card-bg',
            )}>
            <ChartNoAxesColumn
              size={16}
              strokeWidth={3}
            />
            <p className="text-sm font-medium text-white uppercase">Trade</p>
          </button>
          <button
            onClick={() => setSelectedPanelMobile('poolInfo')}
            className={twMerge(
              'border-default flex items-center justify-center gap-2 border-r',
              selectedPanelMobile === 'poolInfo' && 'card-bg',
            )}>
            <FileText size={16} />
            <p className="text-sm font-medium text-white uppercase">pool info</p>
          </button>
          <button
            onClick={() => setSelectedPanelMobile('tables')}
            className={twMerge(
              'flex items-center justify-center gap-2',
              selectedPanelMobile === 'tables' && 'card-bg',
            )}>
            <Server size={16} />
            <p className="text-sm font-medium text-white uppercase">tables</p>
          </button>
        </div>
        <div className="invisible-scroll h-full flex-1 overflow-y-auto">
          {selectedPanelMobile === 'trade' ? (
            isLoading ? (
              <div className="flex flex-grow items-center justify-center p-4">
                <ComponentLoader
                  width={80}
                  height={80}
                />
              </div>
            ) : error ? (
              <div className="flex flex-grow items-center justify-center p-4 text-red-500">{error}</div>
            ) : activePoolId ? (
              <TradeSectionMobile
                key={activePoolId}
                poolId={activePoolId}
              />
            ) : (
              <div className="text-muted flex flex-grow items-center justify-center p-4">
                Please select a token or pool.
              </div>
            )
          ) : selectedPanelMobile === 'poolInfo' ? (
            isLoading ? (
              <div className="flex flex-grow items-center justify-center p-4">
                <ComponentLoader
                  width={80}
                  height={80}
                />
              </div>
            ) : activePoolId ? (
              <PoolInfoSectionMobile
                poolId={activePoolId}
                primaryTokenSymbolRef={primaryTokenSymbol}
                poolType="v3"
              />
            ) : (
              <div className="text-muted p-4 text-center">No pool selected for metadata.</div>
            )
          ) : (
            activePoolId && <TableSectionMobile poolId={activePoolId} />
          )}
        </div>
      </div>
    </>
  );
};

export default TradingDashboard;
