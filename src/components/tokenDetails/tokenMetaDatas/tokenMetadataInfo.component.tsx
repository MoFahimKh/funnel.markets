import { PeriodBasedTokenInfo } from './periodBasedTokenInfo.component';
import { TokenBuySell } from './tokenBuySell.component';
import { TokenPoolInfo } from './tokenPoolInfo.component';
import { TokenPricingInfo } from './tokenPricingInfo.component';

export const TokenMetadataInfo = ({ poolId, primaryTokenSymbolRef, poolType }: any) => {
  return (
    <div className="invisible-scroll mx-auto max-h-[calc(100vh)] min-w-[350px] overflow-y-auto">
      <TokenPricingInfo
        poolId={poolId}
        primaryTokenRef={primaryTokenSymbolRef}
      />
      {poolId && (
        <PeriodBasedTokenInfo
          poolType={poolType}
          poolId={poolId}
        />
      )}

      {poolId && (
        <TokenBuySell
          poolType={poolType}
          poolId={poolId}
        />
      )}

      <TokenPoolInfo />
    </div>
  );
};
