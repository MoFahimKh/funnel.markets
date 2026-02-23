// @ts-nocheck
import { useQuery } from '@apollo/client';
import { useEffect, useMemo } from 'react';

import { GET_ENVIO_TRENDING_POOLS } from '@/app/graphql/queries';
import { envoiClient } from '@/lib/apolloClient';

const ONE_DAY_SECS = 86_400;

type DataSource = 'v2' | 'v3' | 'both';
type V3Source = 'both' | 'uni' | 'kitten';

/**
 * Envio-backed trending query hook.
 * We retain the legacy signature so callsites remain unchanged, but all data now comes
 * from the aggregated Envio subgraph regardless of the requested source.
 */
export function useTrendingQuery(
  _dataSource: DataSource = 'both',
  page = 1,
  rowsPerPage = 25,
  _dedupe = true,
  _v3Source: V3Source = 'both',
  _funnelDedupe = true,
) {
  const minDate = useMemo(() => Math.floor(Date.now() / 1000) - ONE_DAY_SECS, []);

  const {
    data: envioData,
    loading,
    error,
  } = useQuery(GET_ENVIO_TRENDING_POOLS, {
    client: envoiClient,
    variables: {
      count: rowsPerPage,
      skip: (page - 1) * rowsPerPage,
      minDate,
    },
    fetchPolicy: 'network-only',
  });

  useEffect(() => {
    console.debug('[Trending] Envio data status', {
      loading,
      error: error ? error.message : null,
      rowCount: envioData?.PoolDayData?.length ?? 0,
    });
  }, [envioData, loading, error]);

  const normalizedRows = useMemo(() => {
    const rows = envioData?.PoolDayData ?? [];
    if (!rows.length) return [];

    return rows.map((row: any) => ({
      ...row,
      _src: 'envio',
      __typename: 'PoolDayData',
      pool: {
        ...row.pool,
        poolHourData: row.pool?.poolHourData ?? [],
        poolFiveMinuteData: row.pool?.poolFiveMinuteData ?? [],
        poolOneMinuteData: row.pool?.poolOneMinuteData ?? [],
      },
    }));
  }, [envioData]);

  return {
    data: normalizedRows.length ? { poolDayDatas: normalizedRows, bundles: envioData?.Bundle ?? [] } : undefined,
    loading,
    error,
  };
}
