import { GET_POOLS_FOR_TOKENS_V2, GET_POOLS_FOR_TOKENS_V3 } from '@/app/graphql/queries';
import { formatAddressShort } from '@/helper/tokenHelper';
import { newClientV2, newClientV3 } from '@/lib/apolloClient';
import { DisplayToken } from '@/types/watchlist.types';

import { useQuery } from '@apollo/client';
import { useMemo } from 'react';

export const useWatchlistData = (
  trendSourceType: 'v2' | 'v3',
  whitelistedTokenIds: string[],
  authenticated: boolean,
  debouncedSearchValue: string,
) => {
  const watchListClient = trendSourceType === 'v3' ? newClientV3 : newClientV2;
  const WATCHLIST_QUERY = trendSourceType === 'v3' ? GET_POOLS_FOR_TOKENS_V3 : GET_POOLS_FOR_TOKENS_V2;
  const dateAfter24H = useMemo(() => Math.floor(Date.now() / 1000) - 24 * 60 * 60, []);

  const {
    data: wlData,
    loading,
    error,
  } = useQuery(WATCHLIST_QUERY, {
    client: watchListClient,
    variables: { ids: whitelistedTokenIds, dateAfter: dateAfter24H },
    skip: !authenticated || whitelistedTokenIds.length === 0,
    fetchPolicy: 'network-only',
  });

  const watchListDisplayTokens: DisplayToken[] = useMemo(() => {
    if (!wlData) return [];

    const whitelistLower = whitelistedTokenIds.map((id) => id.toLowerCase());
    const whitelistSet = new Set(whitelistLower);

    const allPools = [...(wlData.pools0 ?? []), ...(wlData.pools1 ?? [])];
    const poolsByToken = new Map<string, any[]>();
    for (const pool of allPools) {
      const t0 = pool.token0?.id?.toLowerCase();
      const t1 = pool.token1?.id?.toLowerCase();
      if (t0 && whitelistSet.has(t0)) {
        poolsByToken.set(t0, [...(poolsByToken.get(t0) ?? []), pool]);
      }
      if (t1 && whitelistSet.has(t1)) {
        poolsByToken.set(t1, [...(poolsByToken.get(t1) ?? []), pool]);
      }
    }

    const ethBundle = (wlData as any)?.bundles?.[0];
    const ethPriceStr = trendSourceType === 'v3' ? ethBundle?.ethPriceUSD : ethBundle?.ethPrice;
    const ethPrice = parseFloat(ethPriceStr ?? '0');

    return whitelistedTokenIds
      .map((tokenId, idx) => {
        const tokenIdLc = whitelistLower[idx];
        const candidates = poolsByToken.get(tokenIdLc) ?? [];
        if (candidates.length === 0) return null;

        const pick = candidates.reduce(
          (best, pool) =>
            Number(pool.totalValueLockedUSD ?? pool.reserveUSD ?? 0) >
            Number(best?.totalValueLockedUSD ?? best?.reserveUSD ?? 0)
              ? pool
              : best,
          candidates[0],
        );

        const isToken0 = pick.token0.id.toLowerCase() === tokenIdLc;
        const day = pick.day?.[0];

        const priceFields = (() => {
          if (trendSourceType === 'v3') {
            const closeUSD = parseFloat(isToken0 ? (day?.token0CloseUSD ?? '0') : (day?.token1CloseUSD ?? '0'));
            const openUSD = parseFloat(isToken0 ? (day?.token0OpenUSD ?? '0') : (day?.token1OpenUSD ?? '0'));
            return { closeUSD, openUSD };
          }
          const prefix = isToken0 ? 'token0' : 'token1';
          const closeField = (day as any)?.[`${prefix}CloseUsd`] ?? '0';
          const openField = (day as any)?.[`${prefix}OpenUsd`] ?? '0';
          return { closeUSD: parseFloat(closeField), openUSD: parseFloat(openField) };
        })();

        const derivedEth = parseFloat(isToken0 ? (pick.token0.derivedETH ?? '0') : (pick.token1.derivedETH ?? '0'));
        const priceUSD = priceFields.closeUSD || (derivedEth > 0 && ethPrice > 0 ? derivedEth * ethPrice : 0);

        const hasValidOpen = Number.isFinite(priceFields.openUSD) && priceFields.openUSD > 0;
        const changePct = hasValidOpen && priceUSD ? ((priceUSD - priceFields.openUSD) / priceFields.openUSD) * 100 : 0;

        const symbol = isToken0 ? (pick.token0.symbol ?? 'N/A') : (pick.token1.symbol ?? 'N/A');

        const formattedPrice =
          priceUSD > 0
            ? `$${priceUSD.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: priceUSD < 0.01 ? 5 : priceUSD < 1 ? 4 : 2,
              })}`
            : '$0.00';

        return {
          id: pick.id,
          name: symbol,
          baseToken: tokenId,
          symbol,
          price: formattedPrice,
          change: `${changePct.toFixed(2)}%`,
          changeColor: changePct > 0 ? 'text-green-400' : changePct < 0 ? 'text-red-400' : 'text-gray-400',
          imageUrl: null,
          marketCapString: 'N/A',
          holderCountString: 'N/A',
          txCountLastPeriodString: String((day as any)?.txCount ?? 'N/A'),
          buySellRatio: { buy: 1, sell: 1 },
          tokenAddressFull: tokenId,
          addressShort: formatAddressShort(tokenId, 5),
        } as DisplayToken;
      })
      .filter((token): token is DisplayToken => token !== null);
  }, [trendSourceType, wlData, whitelistedTokenIds]);

  const filteredTokens = useMemo(() => {
    if (!debouncedSearchValue.trim()) return watchListDisplayTokens;
    const val = debouncedSearchValue.trim().toLowerCase();
    return watchListDisplayTokens.filter(
      (row) =>
        row.name.toLowerCase().includes(val) ||
        row.symbol.toLowerCase().includes(val) ||
        row.addressShort.toLowerCase().includes(val) ||
        row.tokenAddressFull.toLowerCase().includes(val),
    );
  }, [debouncedSearchValue, watchListDisplayTokens]);

  return { loading, error, tokens: filteredTokens };
};
