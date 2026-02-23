import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import React, { useEffect, useMemo, useState } from 'react';
import { TokenInfoHeader } from '../tokenCharting/tokenInfoHeader.component';
import { PoolSrc } from '@/hooks/useHeaderDisplayRows';
import { useParams } from 'next/navigation';
import TVChartWidget from '@/components/tradingview/tradingView.component';
import { TokenBuySell } from '../tokenMetaDatas/tokenBuySell.component';

const TradeSectionMobile = ({ poolId }: { poolId: string }) => {
  const tokenInfo = useTokenDetailsStore((state) => state.details) as any;
  const params = useParams();

  const featuredTokenId = (params.tokenId as string)?.toLowerCase();

  const [dataSource, setDataSource] = useState<PoolSrc>('v3');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const src = localStorage.getItem('ACTIVE_POOL_SRC');
    if (src === 'uniV2') setDataSource('v2');
    else setDataSource('v3');
  }, []);

  // Find the symbol for the featured token ID.
  const featuredTokenSymbol = useMemo(() => {
    if (
      !tokenInfo[0] ||
      !tokenInfo[0].token0 ||
      !tokenInfo[0].token1 ||
      !featuredTokenId
    ) {
      return undefined;
    }

    const { token0, token1 } = tokenInfo[0];

    if (token0.id.toLowerCase() === featuredTokenId) {
      return token0.symbol;
    }
    if (token1.id.toLowerCase() === featuredTokenId) {
      return token1.symbol;
    }

    return undefined;
  }, [tokenInfo, featuredTokenId]);

  const primaryTokenSymbolRef = featuredTokenSymbol;

  return (
    <div className="h-full flex flex-col">
      <TokenInfoHeader
        poolId={poolId ?? ''}
        poolType={dataSource ?? 'v3'}
        primaryTokenSymbolRef={primaryTokenSymbolRef}
      />
      <div className="min-h-[300px] h-full shrink-0 flex-1 w-full relative">
        <TVChartWidget
          poolAddress={poolId ?? ''}
          tokenId={featuredTokenId}
          tokenSymbol={featuredTokenSymbol}
          dataSourceType={dataSource}
        />
      </div>

      <TokenBuySell poolType={'v3'} poolId={poolId} />
    </div>
  );
};

export default TradeSectionMobile;
