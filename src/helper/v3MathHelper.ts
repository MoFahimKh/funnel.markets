export const sqrtRatioAtTick = (tick: number) =>
  Math.sqrt(Math.pow(1.0001, tick));

export function amountsFromLiquidity(params: {
  L: bigint | number;
  tickLower: number;
  tickUpper: number;
  tickCurrent: number;
  dec0: number;
  dec1: number;
}) {
  const { L: Lraw, tickLower, tickUpper, tickCurrent, dec0, dec1 } = params;
  const L = Number(Lraw);

  if (!Number.isFinite(L) || L <= 0) {
    return { amt0: 0, amt1: 0 };
  }

  const pl = sqrtRatioAtTick(tickLower);
  const pu = sqrtRatioAtTick(tickUpper);
  const pc = sqrtRatioAtTick(tickCurrent);

  let amt0raw = 0;
  let amt1raw = 0;

  if (tickCurrent < tickLower) {
    amt0raw = L * ((pu - pl) / (pl * pu));
    amt1raw = 0;
  } else if (tickCurrent >= tickUpper) {
    amt0raw = 0;
    amt1raw = L * (pu - pl);
  } else {
    amt0raw = L * ((pu - pc) / (pc * pu));
    amt1raw = L * (pc - pl);
  }

  const amt0 = amt0raw / Math.pow(10, dec0);
  const amt1 = amt1raw / Math.pow(10, dec1);

  return {
    amt0: Math.max(0, amt0),
    amt1: Math.max(0, amt1),
  };
}

export function usdPerTokenFromPool(pool: any, ethUsd: number) {
  const dec0 = Number(pool.token0.decimals ?? 18);
  const dec1 = Number(pool.token1.decimals ?? 18);
  const tick = Number(pool.tick ?? 0);

  const price1Per0 = Math.pow(1.0001, tick) * Math.pow(10, dec0 - dec1);

  let usd0 = Number(pool.token0.derivedETH ?? 0) * ethUsd;
  let usd1 = Number(pool.token1.derivedETH ?? 0) * ethUsd;

  const isStable = (sym?: string) =>
    !!sym &&
    /^(?:USD|USDT|USDC|DAI|USDe|USDB|USDS|TUSD|FDUSD)$/i.test(
      sym.replace(/[^A-Za-z0-9]/g, ''),
    );

  if (!usd0 && isStable(pool.token0.symbol)) usd0 = 1;
  if (!usd1 && isStable(pool.token1.symbol)) usd1 = 1;

  if (!usd0 && usd1 && isFinite(price1Per0)) usd0 = usd1 * price1Per0;
  if (!usd1 && usd0 && isFinite(price1Per0) && price1Per0 !== 0)
    usd1 = usd0 / price1Per0;

  return { usd0: isFinite(usd0) ? usd0 : 0, usd1: isFinite(usd1) ? usd1 : 0 };
}
