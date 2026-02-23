'use client';

import { useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

let cachedTokens: any[] | null = null;
let fetchPromise: Promise<any[]> | null = null;
let lastFetchTime = 0;
const CACHE_DURATION = 60000;

export function useHyperliquidTokens() {
  const [tokens, setTokens] = useState<any[]>(cachedTokens || []);
  const [isLoading, setIsLoading] = useState(!cachedTokens);

  useEffect(() => {
    const fetchTokens = async () => {
      const now = Date.now();

      if (fetchPromise) {
        try {
          const data = await fetchPromise;
          setTokens(data);
        } catch (e) {
          console.error(e);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      if (cachedTokens && now - lastFetchTime < CACHE_DURATION) {
        setIsLoading(false);
        return;
      }

      fetchPromise = (async () => {
        const response = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
        });

        const [meta, contexts] = await response.json();

        const mappedTokens = meta.universe.map((pair: any) => {
          const ctx = contexts.find((c: any) => c.coin === pair.name || c.coin === `@${pair.index}`);
          const baseToken = meta.tokens[pair.tokens[0]];
          const quoteToken = meta.tokens[pair.tokens[1]];

          const mark = parseFloat(ctx?.markPx || '0');
          const prevDay = parseFloat(ctx?.prevDayPx || '0');
          const changePct = prevDay !== 0 ? ((mark - prevDay) / prevDay) * 100 : 0;
          const circulatingSupply = parseFloat(ctx?.circulatingSupply || '0');

          const baseSymbol = baseToken?.name ?? 'UNKNOWN';
          const quoteSymbol = quoteToken?.name ?? 'USDC';

          return {
            id: pair.index,
            symbol: baseSymbol,
            quoteSymbol,
            market: `${baseSymbol}/${quoteSymbol}`,
            lastPrice: mark.toFixed(mark < 1 ? 4 : 2),
            changePct,
            changeDisplay: `${changePct >= 0 ? '+' : ''}${changePct.toFixed(2)}%`,
            volume: parseFloat(ctx?.dayNtlVlm || '0'),
            marketCap: mark * circulatingSupply,
          };
        });

        return mappedTokens.sort((a: any, b: any) => b.volume - a.volume);
      })();

      try {
        const data = await fetchPromise;
        cachedTokens = data;
        lastFetchTime = Date.now();
        setTokens(data);
      } catch (e) {
        console.error('Error fetching HL tokens:', e);
      } finally {
        fetchPromise = null;
        setIsLoading(false);
      }
    };

    fetchTokens();
  }, []);

  return { tokens, isLoading };
}
