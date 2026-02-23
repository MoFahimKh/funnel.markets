import { GET_POOL_HISTORY_BATCH, GET_TRENDING_LIST } from '@/app/graphql/discoverPage.queries';
import { envioClientNew } from '@/lib/apolloClient';
import { useQuery } from '@apollo/client';
import { useMemo } from 'react';

const ONE_DAY_SECS = 86_400;

const FUNNEL_FACTORY = '0x881a87925d80fbed9618873d7e2dd34cb9006595'.toLowerCase();

const FACTORY_TO_SOURCE: Record<string, string> = {
  [FUNNEL_FACTORY]: 'funnelv3',
  '0xb1c0fa0b789320044a6f623cfe5ebda9562602e3': 'hyperswapv3',
  '0xff7b3e8c00e57ea31477c32a5b52a58eea47b072': 'projectxv3',
};

const FEE_TIER_ENFORCEMENTS: Record<string, Set<string>> = {
  '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a': new Set(['10000']),
};

const EMPTY_ARRAY: any[] = [];

const stripChainPrefix = (value?: string | null) => {
  if (!value) return '';
  return String(value).replace(/^[0-9]+-/, '');
};

const toPoolAddress = (value?: string | null) => {
  const stripped = stripChainPrefix(value);
  if (!stripped) return '';
  const [addr] = stripped.split('-');
  return addr?.toLowerCase() ?? '';
};

const normalizeTokenId = (value?: string | null) => {
  const stripped = stripChainPrefix(value);
  return stripped ? stripped.toLowerCase() : '';
};

function enforceFeeTierRules<T extends { pool?: any }>(rows: T[]): T[] {
  if (!rows?.length) return rows || [];
  return rows.filter((r) => {
    const p = r?.pool;
    const fee = String(p?.feeTier ?? '');
    const t0 = (p?.token0?.id ?? '').toLowerCase();
    const t1 = (p?.token1?.id ?? '').toLowerCase();
    for (const [tokenAddr, allowedSet] of Object.entries(FEE_TIER_ENFORCEMENTS)) {
      if (t0 === tokenAddr || t1 === tokenAddr) {
        return allowedSet.has(fee);
      }
    }
    return true;
  });
}

const poolKey = (row: any) => toPoolAddress(row?.pool?.id ?? row?.pool_id ?? row?.id);

function mergeByTvl(...sources: any[][]) {
  const map = new Map<string, any>();

  for (const src of sources.filter(Boolean)) {
    for (const row of src) {
      const key = poolKey(row);
      if (!key) continue;

      const current = map.get(key);
      const rowTvl = parseFloat(row.tvlUSD || '0');
      const currentTvl = parseFloat(current?.tvlUSD || '0');

      if (!current || rowTvl > currentTvl) {
        map.set(key, row);
      }
    }
  }
  return [...map.values()];
}

function mapSnapshots(snaps?: any[]) {
  if (!Array.isArray(snaps)) return [];
  return snaps.map((snap) => {
    const open = snap?.open ?? snap?.openPrice ?? '0';
    const close = snap?.close ?? snap?.closePrice ?? '0';
    return {
      ...snap,
      id: stripChainPrefix(snap?.id) || snap?.id,
      open,
      openPrice: snap?.openPrice ?? open,
      close,
      closePrice: snap?.closePrice ?? close,
    };
  });
}

function normalizeEnvioRow(row: any, fallbackDate: number, historyMap?: Record<string, any>) {
  if (!row) return null;
  const date = Number(row?.date ?? fallbackDate);
  const pool = row?.pool ?? null;
  const poolAddress = toPoolAddress(row?.pool_id ?? pool?.id ?? row?.id);
  const poolDayId = stripChainPrefix(row?.id) || `${poolAddress}-${date}`;
  const factory = (pool?.factoryAddress ?? '').toLowerCase();
  const source = FACTORY_TO_SOURCE[factory] || 'uniV3';

  const history = historyMap?.[pool?.id] || {};

  return {
    id: poolAddress || poolDayId,
    rawPoolId: pool?.id,
    poolDayId,
    date,
    volumeUSD: row?.volumeUSD ?? '0',
    txCount: row?.txCount ?? '0',
    tvlUSD: row?.tvlUSD ?? '0',
    pool: pool
      ? {
          ...pool,
          id: poolAddress || stripChainPrefix(pool?.id) || '',
          poolId: poolAddress || '',
          poolHourData: mapSnapshots(history.poolHourData),
          poolFiveMinuteData: mapSnapshots(history.poolFiveMinuteData),
          poolOneMinuteData: mapSnapshots(history.poolOneMinuteData),
          _historyLoaded: !!historyMap,
          token0: pool.token0 ? { ...pool.token0, id: normalizeTokenId(pool.token0.id) } : null,
          token1: pool.token1 ? { ...pool.token1, id: normalizeTokenId(pool.token1.id) } : null,
        }
      : null,
    _src: source,
    __typename: 'PoolDayData',
  };
}

export function useEnvioTrendingTokensQuery(rowsPerPage = 30) {
  const startTime = useMemo(() => Math.floor(Date.now() / 1000) - ONE_DAY_SECS * 30, []);
  const cutoffDate = useMemo(() => Math.floor(Date.now() / 1000) - ONE_DAY_SECS, []);

  const {
    data: listData,
    loading: listLoading,
    error: listError,
  } = useQuery(GET_TRENDING_LIST, {
    client: envioClientNew,
    variables: { funnelFactory: FUNNEL_FACTORY, startTime },
    fetchPolicy: 'cache-first',
  });

  const { topRows, poolIdsToFetch } = useMemo(() => {
    const funnelRaw = listData?.FunnelPools ?? EMPTY_ARRAY;
    const otherRaw = listData?.OtherPools ?? EMPTY_ARRAY;

    const funnelNorm = funnelRaw.map((r: any) => normalizeEnvioRow(r, cutoffDate)).filter(Boolean);
    const otherNorm = otherRaw.map((r: any) => normalizeEnvioRow(r, cutoffDate)).filter(Boolean);

    const funnelFiltered = enforceFeeTierRules(funnelNorm);
    const otherFiltered = enforceFeeTierRules(otherNorm);
    const combinedUnique = mergeByTvl(funnelFiltered, otherFiltered);

    const funnelFinal = [];
    const otherFinal = [];
    for (const row of combinedUnique) {
      if (row._src === 'funnelv3' || row._src === 'funnelv3hip1') funnelFinal.push(row);
      else otherFinal.push(row);
    }
    funnelFinal.sort((a, b) => (+b.tvlUSD || 0) - (+a.tvlUSD || 0));
    otherFinal.sort((a, b) => (+b.tvlUSD || 0) - (+a.tvlUSD || 0));

    const slice = [...funnelFinal, ...otherFinal].slice(0, rowsPerPage);

    const ids = slice.map((r) => r.rawPoolId).filter(Boolean);

    return { topRows: slice, poolIdsToFetch: ids };
  }, [listData, cutoffDate, rowsPerPage]);

  const { data: historyData } = useQuery(GET_POOL_HISTORY_BATCH, {
    client: envioClientNew,
    variables: { poolIds: poolIdsToFetch },
    skip: poolIdsToFetch.length === 0,
    fetchPolicy: 'cache-first',
  });

  const finalRows = useMemo(() => {
    const historyMap = (historyData?.Pool ?? []).reduce((acc: any, pool: any) => {
      acc[pool.id] = pool;
      return acc;
    }, {});

    const hasHistory = !!historyData;

    return topRows.map((row) => {
      const history = historyMap[row.rawPoolId];
      if (!history) return { ...row, _historyLoading: !hasHistory };

      return {
        ...row,
        pool: {
          ...row.pool,
          poolHourData: mapSnapshots(history.poolHourData),
          poolFiveMinuteData: mapSnapshots(history.poolFiveMinuteData),
          poolOneMinuteData: mapSnapshots(history.poolOneMinuteData),
          _historyLoaded: true,
        },
        _historyLoading: false,
      };
    });
  }, [topRows, historyData]);

  const bundle = listData?.Bundle?.[0];

  return {
    data: finalRows.length ? { poolDayDatas: finalRows, bundles: bundle ? [bundle] : [] } : undefined,
    loading: listLoading,
    error: listError,
  };
}
