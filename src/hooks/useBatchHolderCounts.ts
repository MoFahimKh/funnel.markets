import { GET_HOLDER_COUNTS } from '@/app/graphql/queries';
import { erc20Client } from '@/lib/apolloClient';
import { ApolloError, useLazyQuery } from '@apollo/client';
import { useCallback, useEffect, useRef, useState } from 'react';

type TotalSupply = { value: string; valueExact: string };

interface Erc20Contract {
  id: string;
  totalSupply?: TotalSupply;
}

interface UseBatchHolderCountsOptions<Row = any> {
  getTokenId?: (row: Row) => string | undefined | null;
  batchSize?: number;
  enabled?: boolean;
}

const DEFAULT_GET_TOKEN_ID = (r: any): string | undefined => r?.token?.id;

export function useBatchHolderCounts<Row = any>(
  rows: Row[] | undefined,
  opts: UseBatchHolderCountsOptions<Row> = {},
) {
  const {
    getTokenId = DEFAULT_GET_TOKEN_ID,
    batchSize = 40,
    enabled = true,
  } = opts;

  const [totalSupplyMap, setTotalSupplyMap] = useState<
    Record<string, TotalSupply>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApolloError | null>(null);

  const fetchedIdsRef = useRef<Set<string>>(new Set());
  const abortRef = useRef({ aborted: false });

  const [fetchHolderCounts] = useLazyQuery<{ erc20Contracts: Erc20Contract[] }>(
    GET_HOLDER_COUNTS,
    {
      client: erc20Client,
      fetchPolicy: 'network-only',
    },
  );

  const reset = useCallback(() => {
    fetchedIdsRef.current.clear();
    setTotalSupplyMap({});
    setError(null);
  }, []);

  useEffect(() => {
    abortRef.current.aborted = true;
    const nextAbort = { aborted: false };
    abortRef.current = nextAbort;

    if (!enabled) return;
    const list = rows ?? [];

    if (list.length === 0) {
      reset();
      return;
    }

    const idsToFetch: string[] = [];
    for (const r of list) {
      const raw = getTokenId(r);
      const id = raw?.toLowerCase();
      if (!id) continue;
      if (fetchedIdsRef.current.has(id)) continue;
      fetchedIdsRef.current.add(id);
      idsToFetch.push(id);
    }

    if (idsToFetch.length === 0) return;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        for (let i = 0; i < idsToFetch.length; i += batchSize) {
          if (nextAbort.aborted) break;
          const batch = idsToFetch.slice(i, i + batchSize);

          const { data } = await fetchHolderCounts({
            variables: { tokenIds: batch },
          });
          if (!data?.erc20Contracts?.length) continue;

          const nextMap: Record<string, TotalSupply> = {};
          for (const c of data.erc20Contracts) {
            if (c.totalSupply) {
              nextMap[c.id.toLowerCase()] = c.totalSupply;
            }
          }

          if (Object.keys(nextMap).length) {
            setTotalSupplyMap((prev) => ({ ...prev, ...nextMap }));
          }
        }
      } catch (e) {
        setError(e as ApolloError);
      } finally {
        if (!nextAbort.aborted) setLoading(false);
      }
    })();

    return () => {
      nextAbort.aborted = true;
    };
  }, [rows, enabled, getTokenId, batchSize, fetchHolderCounts, reset]);

  return {
    totalSupplyMap,
    loading,
    error,
    reset,
    hasFetched: fetchedIdsRef.current.size > 0,
  };
}
