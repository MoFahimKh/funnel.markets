'use client';

import React, { useMemo } from 'react';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import {
  formatAddress,
  formatBigNumberForDisplay,
  formatBigIntToNumber,
} from '@/helper/tokenHelper';
import { formatTokenValue } from '@/utils/formatNumbers';

export const LiquidityInfo = () => {
  const details: any = useTokenDetailsStore((state) => state.details[0]);

  const displayData = useMemo(() => {
    if (!details) return null;

    const {
      currentLiqToken0Raw,
      currentLiqToken1Raw,
      initialMint,
      token0Decimals,
      token1Decimals,
    } = details;

    const currentLiqToken0 = formatBigIntToNumber(
      currentLiqToken0Raw,
      token0Decimals,
    );
    const currentLiqToken1 = formatBigIntToNumber(
      currentLiqToken1Raw,
      token1Decimals,
    );
    const initialLiqToken0 = initialMint
      ? formatBigIntToNumber(initialMint.amount0, token0Decimals)
      : 0;
    const initialLiqToken1 = initialMint
      ? formatBigIntToNumber(initialMint.amount1, token1Decimals)
      : 0;

    const liqInitialPercentToken0 =
      initialLiqToken0 > 0
        ? `${formatTokenValue(
            (currentLiqToken0 / initialLiqToken0) * 100,
            '0.00',
            2,
          )}%`
        : 'N/A';

    const liqInitialPercentToken1 =
      initialLiqToken1 > 0
        ? `${formatTokenValue(
            (currentLiqToken1 / initialLiqToken1) * 100,
            '0.00',
            2,
          )}%`
        : 'N/A';

    return {
      liqInitialPercentToken0,
      liqInitialPercentToken1,
    };
  }, [details]);

  if (!details || !displayData) {
    return (
      <div className="grid grid-cols-[1fr_3fr_1fr] gap-2 animate-pulse px-2 pt-2 pb-4">
        <div className="text-start">
          <div className="h-3 w-12 bg-[#2a2a2a] rounded mb-2" />
          <div className="h-4 w-16 bg-[#2a2a2a] rounded mb-1" />
          <div className="h-4 w-16 bg-[#2a2a2a] rounded" />
        </div>
        <div className="text-center">
          <div className="h-3 w-20 bg-[#2a2a2a] rounded mb-2 mx-auto" />
          <div className="h-4 w-32 bg-[#2a2a2a] rounded mb-1 mx-auto" />
          <div className="h-4 w-32 bg-[#2a2a2a] rounded mx-auto" />
        </div>
        <div className="text-end">
          <div className="h-3 w-12 bg-[#2a2a2a] rounded mb-2 ml-auto" />
          <div className="h-4 w-20 bg-[#2a2a2a] rounded mb-1 ml-auto" />
          <div className="h-4 w-20 bg-[#2a2a2a] rounded ml-auto" />
        </div>
      </div>
    );
  }

  const {
    token0,
    token1,
    token0Decimals,
    token1Decimals,
    currentLiqToken0Raw,
    currentLiqToken1Raw,
    initialMint,
    valueInPoolToken0USD,
    valueInPoolToken1USD,
  } = details;

  const { liqInitialPercentToken0, liqInitialPercentToken1 } = displayData;

  return (
    <div className="grid grid-cols-[1fr_3fr_1fr] px-2 pt-2 pb-4 border-b border-default">
      <div className="text-start">
        <h1 className="uppercase font-medium text-xs text-muted mb-1.5">
          Pairs
        </h1>
        <p className="font-semibold text-xxs">
          {token0.symbol || formatAddress(token0.id, 4)}
        </p>
        <p className="font-semibold text-xxs">
          {token1.symbol || formatAddress(token1.id, 4)}
        </p>
      </div>

      <div className="text-center">
        <h1 className="uppercase font-medium text-xs text-muted mb-1.5">
          LIQ/INITIAL
        </h1>
        <p className="font-semibold text-xxs">
          {formatBigNumberForDisplay(
            currentLiqToken0Raw,
            token0Decimals,
            2,
            true,
          )}
          <span className="text-muted">
            /
            {formatBigNumberForDisplay(
              initialMint?.amount0,
              token0Decimals,
              2,
              true,
            )}
            ({liqInitialPercentToken0})
          </span>
        </p>
        <p className="font-semibold text-xxs">
          {formatBigNumberForDisplay(
            currentLiqToken1Raw,
            token1Decimals,
            2,
            true,
          )}
          <span className="text-muted">
            /
            {formatBigNumberForDisplay(
              initialMint?.amount1,
              token1Decimals,
              2,
              true,
            )}
            ({liqInitialPercentToken1})
          </span>
        </p>
      </div>

      <div className="text-end">
        <h1 className="uppercase font-medium text-xs text-muted mb-1.5">
          Value
        </h1>
        <p className="font-semibold text-xxs">{valueInPoolToken0USD}</p>
        <p className="font-semibold text-xxs">{valueInPoolToken1USD}</p>
      </div>
    </div>
  );
};
