'use client';

import Flywheel from '@/components/landingPage/flywheel.component';
import { useFlywheelPoolContext } from '@/hooks/useFlywheelPoolContext';
import { FlywheelType } from '@/types/flywheel';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { TrendingMarkets } from './trendingMarkets/trendingMarkets.component';

interface LeftSidebarProps {
  trendSourceType: 'v2' | 'v3';
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ trendSourceType }) => {
  const searchParams = useSearchParams();
  const poolSource = searchParams.get('src')?.toLowerCase();
  const ctx = useFlywheelPoolContext();

  const activeType: FlywheelType = (ctx.flywheelType as FlywheelType) || 'burn';
  const showFlywheel = useMemo(() => {
    // if (
    //   (poolSource === 'funnelv3' || poolSource === 'funnelv3hip1') &&
    //   targetTokenId !== '0xfd739d4e423301ce9385c1fb8850539d657c296d'
    // ) {
    //   return true;
    // }
    // return false;
    return true;
  }, [poolSource, activeType]);

  return (
    <div className="mx-auto grid h-full min-h-0 min-w-[245px] grid-rows-[35%_65%]">
      <Flywheel type={activeType} />
      <TrendingMarkets trendSourceType={trendSourceType} />
    </div>
  );
};
