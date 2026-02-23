'use client';

import { useCallback, useEffect, useState } from 'react';

const DEFAULT_URL = 'https://api.dexscreener.com/latest/dex/pairs/solana/ekv9hdumwqnxzgq5g6ge6bk1zrhkxyc2wnsfl94sqmlj';

type Options = {
  enabled: boolean;
  url?: string;
};

type DexCapResponse =
  | { pair?: { marketCap?: number | string } }
  | { pairs?: Array<{ marketCap?: number | string }> }
  | Record<string, unknown>;

export function useDexMarketCap({ enabled, url = DEFAULT_URL }: Options) {
  const [dexMarketCap, setDexMarketCap] = useState<number | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [change24h, setChange24h] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCap = useCallback(async () => {
    if (!enabled) {
      setDexMarketCap(null);
      setPrice(null);
      setChange24h(null);
      return;
    }
    setLoading(true);
    setError(null);
    let cancelled = false;

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`DexScreener ${res.status}`);
      const data = (await res.json()) as DexCapResponse;

      const raw =
        (data as any)?.pair?.marketCap ??
        (Array.isArray((data as any)?.pairs) ? (data as any).pairs[0]?.marketCap : null);

      const num = typeof raw === 'string' ? Number(raw) : (raw as number | null);

      if (!cancelled) {
        setDexMarketCap(Number.isFinite(num as number) ? (num as number) : null);
        setPrice((data as any)?.pair?.priceUsd ?? null);
        setChange24h((data as any)?.pair?.priceChange?.h24 ?? null);
      }
    } catch (e: any) {
      if (!cancelled) {
        setError(e instanceof Error ? e : new Error('Failed to fetch market cap'));
        setDexMarketCap(null);
        setPrice(null);
        setChange24h(null);
      }
    } finally {
      if (!cancelled) setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [enabled, url]);

  useEffect(() => {
    let cleanup: any;
    (async () => {
      cleanup = await fetchCap();
    })();
    return () => {
      if (typeof cleanup === 'function') cleanup();
    };
  }, [fetchCap]);

  return { dexMarketCap, price, change24h, loading, error, refresh: fetchCap } as const;
}
