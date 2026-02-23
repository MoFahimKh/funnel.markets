export interface PoolData {
  pair: string;
  token0Id: string;
  token0Symbol: string;
  token1Id: string;
  token1Symbol: string;
  feeTierBps: number;
  poolId: string;
  bestApr: string;
  dailyFeesRaw: number;
  tvlRaw: number;
  volume1dRaw: number;
  volume1dDeltaRaw: number;
  trend: 'up' | 'down';
}

export interface PoolGroup {
  pair: string;
  token0Symbol: string;
  token1Symbol: string;
  bestApr: string;
  dailyFeesRaw: number;
  tvlRaw: number;
  volume1dRaw: number;
  pools: PoolData[];
  src?: string;
}

const feeRateFromBips = (b: number) => b / 1_000_000;

const toNum = (v: any): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const sumBy = <T>(arr: T[], f: (x: T) => number) => arr.reduce((acc, x) => acc + f(x), 0);

function computeFromHourly(pool: any) {
  const feeTierBps = toNum(pool?.feeTier ?? pool?.feeTierBps ?? 0);
  const feeRate = feeRateFromBips(feeTierBps);
  const hours: any[] = Array.isArray(pool?.poolHourData) ? pool.poolHourData : [];

  const now = Math.floor(Date.now() / 1000);
  const oneDayInSec = 86400;
  const twoDaysInSec = 172800;

  const last24 = hours.filter((h) => {
    const age = now - toNum(h?.periodStartUnix);
    return age <= oneDayInSec;
  });

  const prev24 = hours.filter((h) => {
    const age = now - toNum(h?.periodStartUnix);
    return age > oneDayInSec && age <= twoDaysInSec;
  });

  const vol24 = sumBy(last24, (h) => toNum(h?.volumeUSD));
  const volPrev24 = sumBy(prev24, (h) => toNum(h?.volumeUSD));

  const hasFeesField = last24.some((h) => Number.isFinite(Number(h?.feesUSD)));
  const fees24 = hasFeesField ? sumBy(last24, (h) => toNum(h?.feesUSD)) : vol24 * feeRate;

  const latestTVL = toNum(hours[0]?.tvlUSD) || toNum(pool?.totalValueLockedUSD) || toNum(pool?.tvlUSD);

  const aprDecimal = latestTVL > 0 ? (fees24 / latestTVL) * 365 : 0;

  return {
    vol24,
    volPrev24,
    fees24,
    latestTVL,
    aprDecimal,
  };
}

function computeFromDaily(pool: any) {
  const feeTierBps = toNum(pool?.feeTier ?? 0);
  const feeRate = feeRateFromBips(feeTierBps);
  const d0 = pool?.poolDayData?.[0];
  const d1 = pool?.poolDayData?.[1];

  const volToday = toNum(d0?.volumeUSD);
  const volPrev = toNum(d1?.volumeUSD);
  const tvl = toNum(pool?.totalValueLockedUSD) || toNum(d0?.tvlUSD);
  const fees1d = volToday * feeRate;
  const apr = tvl > 0 ? (fees1d / tvl) * 365 : 0;

  return {
    vol24: volToday,
    volPrev24: volPrev,
    fees24: fees1d,
    latestTVL: tvl,
    aprDecimal: apr,
  };
}

export function groupAndProcessPools(pools: any[]): PoolGroup[] {
  const rawPoolsData: PoolData[] = (pools || []).map((p): PoolData => {
    const t0 = { id: p?.token0?.id ?? '', symbol: p?.token0?.symbol ?? 'T0' };
    const t1 = { id: p?.token1?.id ?? '', symbol: p?.token1?.symbol ?? 'T1' };
    const pair = `${t0.symbol}/${t1.symbol}`;

    const hasHourly = Array.isArray(p?.poolHourData) && p.poolHourData.length > 0;
    const calc = hasHourly ? computeFromHourly(p) : computeFromDaily(p);

    const volume1dRaw = calc.vol24;
    const volumePrev1d = calc.volPrev24;
    const dailyFeesRaw = calc.fees24;
    const tvlRaw = calc.latestTVL;
    const aprDecimal = calc.aprDecimal;

    return {
      pair,
      token0Id: t0.id,
      token0Symbol: t0.symbol,
      token1Id: t1.id,
      token1Symbol: t1.symbol,
      feeTierBps: toNum(p?.feeTier ?? 0),
      poolId: p?.id,
      bestApr: `${(aprDecimal * 100).toFixed(2)}%`,
      dailyFeesRaw,
      tvlRaw,
      volume1dRaw,
      volume1dDeltaRaw: volume1dRaw - volumePrev1d,
      trend: volume1dRaw >= volumePrev1d ? 'up' : 'down',
    };
  });

  const groups = new Map<string, PoolData[]>();
  for (const pool of rawPoolsData) {
    if (!groups.has(pool.pair)) groups.set(pool.pair, []);
    groups.get(pool.pair)!.push(pool);
  }

  const result: PoolGroup[] = Array.from(groups.values()).map((poolsInGroup) => {
    poolsInGroup.sort((a, b) => b.tvlRaw - a.tvlRaw);

    const summary = poolsInGroup.reduce(
      (acc, pool) => {
        const aprValue = parseFloat(pool.bestApr);
        if (aprValue > acc.bestAprValue) acc.bestAprValue = aprValue;
        acc.totalDailyFees += pool.dailyFeesRaw;
        acc.totalTvl += pool.tvlRaw;
        acc.totalVolume1d += pool.volume1dRaw;
        return acc;
      },
      { bestAprValue: 0, totalDailyFees: 0, totalTvl: 0, totalVolume1d: 0 },
    );

    const rep = poolsInGroup[0];
    return {
      pair: rep.pair,
      token0Symbol: rep.token0Symbol,
      token1Symbol: rep.token1Symbol,
      bestApr: `${summary.bestAprValue.toFixed(2)}%`,
      dailyFeesRaw: summary.totalDailyFees,
      tvlRaw: summary.totalTvl,
      volume1dRaw: summary.totalVolume1d,
      pools: poolsInGroup,
    };
  });

  result.sort((a, b) => b.tvlRaw - a.tvlRaw);
  return result;
}
