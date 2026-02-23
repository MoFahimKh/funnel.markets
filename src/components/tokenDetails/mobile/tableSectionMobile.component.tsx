import React, { useEffect, useMemo, useState } from 'react';
import { TradeInfo } from '../tokenCharting/TradeInfo.component';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { PoolSrc } from '@/hooks/useHeaderDisplayRows';
import { useParams } from 'next/navigation';

const TableSectionMobile = ({ poolId }: { poolId: string }) => {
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
    <div className="overflow-hidden flex-1">
      <TradeInfo
        poolId={poolId}
        poolType={'v3'}
        primaryTokenSymbolRef={primaryTokenSymbolRef}
      />
    </div>
  );
};

export default TableSectionMobile;
