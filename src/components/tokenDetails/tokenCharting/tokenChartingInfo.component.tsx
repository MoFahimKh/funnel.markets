'use client';

import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { ComponentLoader } from '@/components/common/loader.component';
import TVChartWidget from '@/components/tradingview/tradingView.component';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { TokenInfoHeader } from './tokenInfoHeader.component';
import { TradeInfo } from './TradeInfo.component';

interface TokenDetailSimple {
  id: string;
  symbol?: string;
  name?: string;
  derivedETH?: string;
}

interface TokenInfo {
  token0: TokenDetailSimple;
  token1: TokenDetailSimple;
  id: string;
  feeTier: string;
  totalValueLockedUSD: string;
}

type PoolSrc = 'v2' | 'v3';

export const TokenChartingInfo = ({ poolId }: { poolId: string }) => {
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
    if (!tokenInfo[0] || !tokenInfo[0].token0 || !tokenInfo[0].token1 || !featuredTokenId) {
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
    <div className="flex h-full flex-col">
      <TokenInfoHeader
        poolId={poolId ?? ''}
        poolType={dataSource ?? 'v3'}
        primaryTokenSymbolRef={primaryTokenSymbolRef}
      />
      <div className="border-default relative h-[370px] w-full flex-1 border-y">
        {featuredTokenId && featuredTokenSymbol && poolId ? (
          <TVChartWidget
            poolAddress={poolId ?? ''}
            tokenId={featuredTokenId}
            tokenSymbol={featuredTokenSymbol}
            dataSourceType={dataSource}
          />
        ) : (
          <ComponentLoader
            height={100}
            width={100}
          />
        )}
      </div>
      <div className="flex-1 overflow-hidden">
        <TradeInfo
          poolId={poolId}
          poolType={'v3'}
          primaryTokenSymbolRef={primaryTokenSymbolRef}
        />
      </div>
    </div>
  );
};
