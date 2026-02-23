import React from 'react';
import { PeriodBasedTokenInfo } from '../tokenMetaDatas/periodBasedTokenInfo.component';
import { TokenPoolInfo } from '../tokenMetaDatas/tokenPoolInfo.component';
import { TokenPricingInfo } from '../tokenMetaDatas/tokenPricingInfo.component';

const PoolInfoSectionMobile = ({
  poolId,
  primaryTokenSymbolRef,
  poolType,
}: {
  poolId: string;
  primaryTokenSymbolRef: string | undefined;
  poolType: 'v2' | 'v3';
}) => {
  return (
    <div className="max-h-[calc(100vh-107px)] overflow-y-auto mx-auto invisible-scroll">
      <TokenPricingInfo
        poolId={poolId}
        primaryTokenRef={primaryTokenSymbolRef}
        showLowerSectionOnly={true}
      />
      <PeriodBasedTokenInfo poolType={poolType} poolId={poolId} />
      <TokenPoolInfo />
    </div>
  );
};

export default PoolInfoSectionMobile;
