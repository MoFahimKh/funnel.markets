'use client';

import { TOKABU_EVM } from '@/constants/constants';
import { useMemo } from 'react';

export type PoolSrc = 'v2' | 'v3';

export type EnvioRow = {
  token: {
    id: string;
    symbol?: string | null;
    name?: string | null;
    decimals?: string | number | null;
    totalSupply?: string | null;
  };
  pool: any | null;
  _src: 'v2' | 'v3' | string;
};

type PoolStatsMap = Record<string, any>;

type Options = {
  excludedDexNames?: string[];
};

export function useDisplayRows(
  envioRows: EnvioRow[] | undefined | null,
  poolStatsMap: PoolStatsMap,
  opts: Options = {},
) {
  const { excludedDexNames = ['kittenswapV2'] } = opts;

  const { displayRows, hasTokabu } = useMemo(() => {
    type R = {
      token: EnvioRow['token'];
      pool: any | null;
      liqLoading: boolean;
      _src: PoolSrc;
      isKitten: boolean;
      isProjectX: boolean;
      isFunnel: boolean;
    };

    const rows: R[] = [];
    const seenPoolIds = new Set<string>();

    (envioRows || []).forEach((r: any) => {
      const pid = r.pool?.id?.toLowerCase?.();
      if (!pid || seenPoolIds.has(pid)) return;
      seenPoolIds.add(pid);

      const stat = poolStatsMap[pid];
      const poolData = stat
        ? {
            ...r.pool,
            ...stat,
            token0: { ...(r.pool?.token0 ?? {}), ...(stat?.token0 ?? {}) },
            token1: { ...(r.pool?.token1 ?? {}), ...(stat?.token1 ?? {}) },
            _day: { ...(r.pool?._day ?? {}), ...(stat?._day ?? {}) },
          }
        : (r.pool ?? null);

      if (excludedDexNames.includes(poolData?.dexName)) return;

      const dexNameLc = String(r.pool?.dexName || '').toLowerCase();
      rows.push({
        token: r.token,
        pool: poolData,
        liqLoading: !stat,
        _src: r._src === 'v2' ? 'v2' : 'v3',
        isKitten: dexNameLc.includes('kitten'),
        isProjectX: dexNameLc.includes('project'),
        isFunnel: dexNameLc.includes('fundex'),
      });
    });

    const score = (x: R) => {
      if (x.liqLoading || !x.pool) return -1;
      const liq = x._src === 'v2' ? +(x.pool?.reserveUSD || 0) : +(x.pool?.totalValueLockedUSD || 0);
      const vol = +(x.pool?._day?.volumeUSD ?? x.pool?.volumeUSD ?? 0);
      return liq || vol || 0;
    };

    rows.sort((a, b) => score(b) - score(a));

    const hasTokabu = rows.some((r) => r.token?.id?.toLowerCase?.() === TOKABU_EVM);

    return { displayRows: rows, hasTokabu };
  }, [envioRows, poolStatsMap, excludedDexNames]);

  return { displayRows, hasTokabu } as const;
}
