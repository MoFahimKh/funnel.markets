import { GET_V3_POOL_HEADER_STATS_BY_ID } from '@/app/graphql/header.queries';
import { GET_V2_PAIR_HEADER_STATS_BY_ID } from '@/app/graphql/queries';
import { envioClientNew, newClientV2 } from '@/lib/apolloClient';
import { useEffect, useMemo, useRef, useState } from 'react';

type PoolSrc = 'v3' | 'v2';
type InputPool = { id: string; src: PoolSrc; dex?: string };

export function usePoolHeaderStatsBatch(pools: InputPool[]) {
  const [loading, setLoading] = useState(false);
  const [statsMap, setStatsMap] = useState<Record<string, any>>({});
  const cancelRef = useRef(false);

  const { v3HyperIds, v3KittenIds, v3ProjectXIds, v2Ids, v3FunIds, v3FunNewIds } = useMemo(() => {
    const v3h: string[] = [];
    const v3k: string[] = [];
    const v3f: string[] = [];
    const v3fn: string[] = [];
    const v3x: string[] = [];
    const v2: string[] = [];

    pools.forEach(({ id, src, dex }) => {
      const key = id.toLowerCase();
      if (src === 'v3') {
        const d = (dex || '').toLowerCase();
        if (d.includes('kitten')) v3k.push(key);
        else if (d.includes('fundexv3hip1')) v3fn.push(key);
        else if (d.includes('fundexv3')) v3f.push(key);
        else if (d.includes('projectx') || d.includes('project x') || d.includes('project-x') || d === 'px')
          v3x.push(key);
        else v3h.push(key);
      } else {
        v2.push(key);
      }
    });

    const uniq = (arr: string[]) => Array.from(new Set(arr));
    return {
      v3HyperIds: uniq(v3h),
      v3FunIds: uniq(v3f),
      v3KittenIds: uniq(v3k),
      v3ProjectXIds: uniq(v3x),
      v3FunNewIds: uniq(v3fn),
      v2Ids: uniq(v2),
    };
  }, [pools]);

  useEffect(() => {
    if (
      !v3HyperIds.length &&
      !v3KittenIds.length &&
      !v3ProjectXIds.length &&
      !v3FunIds.length &&
      !v3FunNewIds.length &&
      !v2Ids.length
    ) {
      setStatsMap({});
      setLoading(false);
      return;
    }
    cancelRef.current = false;
    setLoading(true);

    (async () => {
      try {
        const promises: Promise<any>[] = [];

        if (v3HyperIds.length) {
          promises.push(
            envioClientNew.query({
              query: GET_V3_POOL_HEADER_STATS_BY_ID,
              variables: { ids: v3HyperIds },
              fetchPolicy: 'network-only',
            }),
          );
        }

        if (v3KittenIds.length) {
          promises.push(
            envioClientNew.query({
              query: GET_V3_POOL_HEADER_STATS_BY_ID,
              variables: { ids: v3KittenIds },
              fetchPolicy: 'network-only',
            }),
          );
        }

        if (v3ProjectXIds.length) {
          promises.push(
            envioClientNew.query({
              query: GET_V3_POOL_HEADER_STATS_BY_ID,
              variables: { ids: v3ProjectXIds },
              fetchPolicy: 'network-only',
            }),
          );
        }

        if (v3FunIds.length) {
          promises.push(
            envioClientNew.query({
              query: GET_V3_POOL_HEADER_STATS_BY_ID,
              variables: { ids: v3FunIds },
              fetchPolicy: 'network-only',
            }),
          );
        }

        if (v3FunNewIds.length) {
          promises.push(
            envioClientNew.query({
              query: GET_V3_POOL_HEADER_STATS_BY_ID,
              variables: { ids: v3FunNewIds },
              fetchPolicy: 'network-only',
            }),
          );
        }

        if (v2Ids.length) {
          promises.push(
            newClientV2.query({
              query: GET_V2_PAIR_HEADER_STATS_BY_ID,
              variables: { ids: v2Ids },
              fetchPolicy: 'network-only',
            }),
          );
        }

        const res = await Promise.all(promises);
        if (cancelRef.current) return;

        const out: Record<string, any> = {};
        res.forEach(({ data }) => {
          if (data?.Pool) {
            data.Pool.forEach((p: any) => {
              const d = p.poolDayData?.[0];
              const key = p.id.toLowerCase();
              out[key] = {
                ...p,
                _src: 'v3',
                _day: d
                  ? {
                      date: d.date,
                      tvlUSD: d.tvlUSD,
                      volumeUSD: d.volumeUSD,
                      token0OpenUSD: d.token0OpenUSD,
                      token1OpenUSD: d.token1OpenUSD,
                      token0CloseUSD: d.token0CloseUSD,
                      token1CloseUSD: d.token1CloseUSD,
                    }
                  : undefined,
              };
            });
          }
          if (data?.pairs) {
            data.pairs.forEach((p: any) => {
              const d = p.pairDayData?.[0];
              const key = p.id.toLowerCase();
              out[key] = {
                ...p,
                _src: 'v2',
                _day: d
                  ? {
                      date: d.date,
                      tvlUSD: d.reserveUSD,
                      volumeUSD: d.dailyVolumeUSD,
                      token0OpenUsd: d.token0OpenUsd,
                      token1OpenUsd: d.token1OpenUsd,
                      token0CloseUsd: d.token0CloseUsd,
                      token1CloseUsd: d.token1CloseUsd,
                    }
                  : undefined,
              };
            });
          }
        });

        setStatsMap(out);
      } catch {
        setStatsMap({});
      } finally {
        if (!cancelRef.current) setLoading(false);
      }
    })();

    return () => {
      cancelRef.current = true;
    };
  }, [
    v3HyperIds.join(','),
    v3KittenIds.join(','),
    v3ProjectXIds.join(','),
    v3FunIds.join(','),
    v2Ids.join(','),
    v3FunNewIds.join(','),
  ]);

  return { statsMap, loading };
}
