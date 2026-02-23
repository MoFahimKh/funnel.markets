import { useRef, useEffect, useState, useMemo } from 'react';
import type { ApolloClient, DocumentNode } from '@apollo/client';

import {
  GET_TRENDING_TABLE_TOKENS_V3_SEARCH,
  GET_TOP_V3_POOLS_FOR_TOKENS_BATCH,
  GET_TRENDING_TABLE_TOKENS_V2_SEARCH,
  GET_TOP_V2_PAIRS_FOR_TOKENS_BATCH,
  GET_PROJECTX_V3_POOLS_SEARCH,
} from '@/app/graphql/queries';

import {
  hyperSwapV3Client,
  kittenSwapV3Client,
  projectXV3Client,
  uniswapV2Client,
} from '@/lib/apolloClient';

import type {
  TokenDayDataTrending,
  TrendingBundleData,
} from '@/types/trendingTokens';

const ONE_DAY_SECS = 48 * 60 * 60;
const PAGE = 30;

const QUOTE_SYMBOLS = new Set(['WHYPE', 'WETH', 'USDC', 'USDT']);

const isAddressLike = (s: string) => /^0x[0-9a-fA-F]{3,}/.test(s.trim());

const dedupe = <T extends { token?: { id?: string } }>(rows: T[]) => {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const id = r.token?.id?.toLowerCase();
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const buildSearchPromises = ({
  client,
  query,
  baseWhere,
  search,
  src,
}: {
  client: ApolloClient<any>;
  query: DocumentNode;
  baseWhere?: any;
  search: string;
  src: Src;
}) => {
  const promises: Promise<any>[] = [];
  const lower = search.toLowerCase();
  const addr = isAddressLike(search);
  const commonVars = { count: 15, skip: 0 };

  if (src === 'projectXV3') {
    const buildWhere = (field: string, value: string) => ({
      or: [{ token0_: { [field]: value } }, { token1_: { [field]: value } }],
    });
    const projectXCommon = {
      ...commonVars,
      orderBy: 'txCount',
      orderDirection: 'desc',
    };
    if (addr) {
      promises.push(
        client.query({
          query,
          variables: {
            ...projectXCommon,
            where: buildWhere('id_contains', lower),
          },
        }),
      );
      return promises;
    }
    promises.push(
      client.query({
        query,
        variables: {
          ...projectXCommon,
          where: buildWhere('symbol_contains_nocase', lower),
        },
      }),
    );
    if (search.length >= 4) {
      promises.push(
        client.query({
          query,
          variables: {
            ...projectXCommon,
            where: buildWhere('name_contains_nocase', lower),
          },
        }),
      );
    }
    return promises;
  }

  const uniCommon = {
    ...commonVars,
    orderBy: 'totalValueLockedUSD',
    orderDirection: 'desc',
  };
  if (addr) {
    const addressWhere =
      query === GET_TRENDING_TABLE_TOKENS_V2_SEARCH
        ? { token: lower }
        : { token_: { id_contains: lower } };
    promises.push(
      client.query({
        query,
        variables: { ...uniCommon, where: { ...baseWhere, ...addressWhere } },
      }),
    );
    return promises;
  }
  promises.push(
    client.query({
      query,
      variables: {
        ...uniCommon,
        where: {
          ...baseWhere,
          token_: { ...baseWhere.token_, symbol_contains_nocase: lower },
        },
      },
    }),
  );
  if (search.length >= 4) {
    promises.push(
      client.query({
        query,
        variables: {
          ...uniCommon,
          where: {
            ...baseWhere,
            token_: { ...baseWhere.token_, name_contains_nocase: lower },
          },
        },
      }),
    );
  }
  return promises;
};

interface TokenDayDataTrendingWithSrc extends TokenDayDataTrending {
  _src?: 'uniV3' | 'kittenV3' | 'projectXV3' | 'uniV2';
}
type Src = 'uniV3' | 'kittenV3' | 'projectXV3' | 'uniV2';

export function useHeaderTokenSearch(search: string) {
  const [result, setResult] = useState<{
    tokenDayDatas: TokenDayDataTrendingWithSrc[];
    bundles: TrendingBundleData[];
  }>({ tokenDayDatas: [], bundles: [] });
  const [loading, setLoading] = useState(false);
  const [poolObjMap, setPoolObjMap] = useState<Record<string, any>>({});
  const [poolObjLoadingMap, setPoolObjLoading] = useState<
    Record<string, boolean>
  >({});
  const rowsRef = useRef<Record<Src, TokenDayDataTrendingWithSrc[]>>({
    uniV3: [],
    kittenV3: [],
    projectXV3: [],
    uniV2: [],
  });
  const loadRef = useRef<Record<Src, boolean>>({
    uniV3: false,
    kittenV3: false,
    projectXV3: false,
    uniV2: false,
  });
  const bundlesRef = useRef<TrendingBundleData[]>([]);
  const date24hAgo = useMemo(
    () => Math.floor(Date.now() / 1000) - ONE_DAY_SECS,
    [],
  );

  useEffect(() => {
    if (search.trim() === '') {
      setResult({ tokenDayDatas: [], bundles: [] });
      setPoolObjMap({});
      setPoolObjLoading({});
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    rowsRef.current = { uniV3: [], kittenV3: [], projectXV3: [], uniV2: [] };
    loadRef.current = {
      uniV3: true,
      kittenV3: true,
      projectXV3: true,
      uniV2: true,
    };
    bundlesRef.current = [];
    setPoolObjMap({});
    setPoolObjLoading({});
    const baseWhere = { date_gte: date24hAgo };

    const launch = (client: ApolloClient<any>, query: DocumentNode, src: Src) =>
      Promise.all(
        buildSearchPromises({
          client,
          query,
          search,
          src,
          ...(src !== 'projectXV3' && { baseWhere }),
        }),
      ).then((arr) => {
        if (cancelled) return;
        let newRows: TokenDayDataTrendingWithSrc[] = [];
        arr.forEach((res) => {
          if (!res?.data) return;
          let transformed: TokenDayDataTrendingWithSrc[] = [];

          if (src === 'projectXV3' && res.data.pools) {
            const lowerSearch = search.toLowerCase();
            const addr = isAddressLike(search);

            res.data.pools.forEach((pool: any) => {
              const { token0, token1 } = pool;
              if (!token0 || !token1) return;

              const t0isQuote = QUOTE_SYMBOLS.has(
                (token0.symbol ?? '').toUpperCase(),
              );
              const t1isQuote = QUOTE_SYMBOLS.has(
                (token1.symbol ?? '').toUpperCase(),
              );

              const orderedTokens =
                t0isQuote && !t1isQuote ? [token1, token0] : [token0, token1];

              orderedTokens.forEach((token) => {
                const isMatch = addr
                  ? token.id.toLowerCase().includes(lowerSearch)
                  : token.symbol?.toLowerCase().includes(lowerSearch) ||
                    token.name?.toLowerCase().includes(lowerSearch);

                if (isMatch) {
                  transformed.push({
                    id: `${token.id}-${pool.id}`,
                    date: Math.floor(Date.now() / 1000).toString(),
                    _src: src,
                    volumeUSD: pool.volumeUSD,
                    token: { ...token, tokenHourData: pool.poolHourData || [] },
                  });
                }
              });
            });
          } else if (res.data.tokenDayDatas) {
            transformed = res.data.tokenDayDatas.map((r: any) => ({
              ...r,
              _src: src,
            }));
          }

          newRows = newRows.concat(transformed);
          if (!bundlesRef.current.length && res.data.bundles?.length) {
            bundlesRef.current = res.data.bundles;
          }
        });

        newRows = newRows.filter(
          (r) => !QUOTE_SYMBOLS.has((r.token?.symbol ?? '').toUpperCase()),
        );
        newRows = dedupe(newRows);
        newRows = newRows.slice(0, 10);

        if (search.length === 1 && !isAddressLike(search)) {
          const lower = search.toLowerCase();
          newRows = newRows.filter((r) =>
            (r.token?.symbol ?? '').toLowerCase().includes(lower),
          );
        }

        rowsRef.current[src] = newRows;
        loadRef.current[src] = false;

        if (!Object.values(loadRef.current).some(Boolean)) {
          const merged = [
            ...rowsRef.current.uniV3,
            ...rowsRef.current.kittenV3,
            ...rowsRef.current.projectXV3,
            ...rowsRef.current.uniV2,
          ].sort(
            (a: any, b: any) =>
              (+b.token.totalValueLockedUSD || 0) -
              (+a.token.totalValueLockedUSD || 0),
          );
          setResult({ tokenDayDatas: merged, bundles: bundlesRef.current });
          setLoading(false);
        }
      });

    launch(hyperSwapV3Client, GET_TRENDING_TABLE_TOKENS_V3_SEARCH, 'uniV3');
    launch(kittenSwapV3Client, GET_TRENDING_TABLE_TOKENS_V3_SEARCH, 'kittenV3');
    launch(projectXV3Client, GET_PROJECTX_V3_POOLS_SEARCH, 'projectXV3');
    launch(uniswapV2Client, GET_TRENDING_TABLE_TOKENS_V2_SEARCH, 'uniV2');

    return () => {
      cancelled = true;
    };
  }, [search, date24hAgo]);

  useEffect(() => {
    if (!result.tokenDayDatas.length) return;
    const bySrc: Record<Src, string[]> = {
      uniV3: [],
      kittenV3: [],
      projectXV3: [],
      uniV2: [],
    };
    const loadingFlags: Record<string, boolean> = {};
    result.tokenDayDatas.forEach((r) => {
      const id = r.token?.id?.toLowerCase();
      const src = r._src as Src;
      if (!id || !src) return;
      bySrc[src].push(id);
      loadingFlags[`${id}_${src}`] = true;
    });
    setPoolObjLoading(loadingFlags);

    const fetchBatch = async (
      ids: string[],
      src: Src,
      client: ApolloClient<any>,
      query: DocumentNode,
    ) => {
      if (!ids.length) return;
      try {
        const { data } = await client.query({
          query,
          variables: { tokenIds: ids, first: 1000, skip: 0 },
          fetchPolicy: 'network-only',
        });
        const rows = [
          ...(data.poolsAsToken0 ?? data.pairsAsToken0 ?? []),
          ...(data.poolsAsToken1 ?? data.pairsAsToken1 ?? []),
        ];
        const byToken: Record<string, any[]> = {};
        rows.forEach((p: any) => {
          const tvl = parseFloat(p.totalValueLockedUSD ?? p.reserveUSD ?? '0');
          [p.token0?.id, p.token1?.id].forEach((tid) => {
            if (!tid) return;
            const id = tid.toLowerCase();
            (byToken[id] ||= []).push({ ...p, _tvl: tvl });
          });
        });
        ids.forEach((id) => {
          byToken[id] = (byToken[id] ?? []).sort((a, b) => b._tvl - a._tvl);
        });
        setPoolObjMap((prev) => {
          const next = { ...prev };
          ids.forEach((id) => (next[`${id}_${src}`] = byToken[id]));
          return next;
        });
      } catch (err) {
        console.error('pool fetch error', src, ids, err);
      } finally {
        setPoolObjLoading((prev) => {
          const next = { ...prev };
          ids.forEach((id) => (next[`${id}_${src}`] = false));
          return next;
        });
      }
    };

    fetchBatch(
      bySrc.uniV3,
      'uniV3',
      hyperSwapV3Client,
      GET_TOP_V3_POOLS_FOR_TOKENS_BATCH,
    );
    fetchBatch(
      bySrc.kittenV3,
      'kittenV3',
      kittenSwapV3Client,
      GET_TOP_V3_POOLS_FOR_TOKENS_BATCH,
    );
    fetchBatch(
      bySrc.projectXV3,
      'projectXV3',
      projectXV3Client,
      GET_TOP_V3_POOLS_FOR_TOKENS_BATCH,
    );
    fetchBatch(
      bySrc.uniV2,
      'uniV2',
      uniswapV2Client,
      GET_TOP_V2_PAIRS_FOR_TOKENS_BATCH,
    );
  }, [result.tokenDayDatas]);

  return { data: result, loading, poolObjMap, poolObjLoadingMap };
}
