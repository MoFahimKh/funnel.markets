import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';

interface DexPair {
  baseToken: { address: string; symbol: string; name: string };
  quoteToken: { address: string; symbol: string; name: string };
  priceUsd?: string;
  liquidity?: any;
  volume?: any;
  marketCap?: number;
  [key: string]: any;
}

const HYPER_EVM_URL = 'https://api.dexscreener.com/tokens/v1/hyperevm';
const SOLANA_URL = 'https://api.dexscreener.com/tokens/v1/solana';

export const useMultiDexMarketCap = (addresses: string[]) => {
  const [data, setData] = useState<DexPair[]>([]);
  const [marketCaps, setMarketCaps] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!addresses || addresses.length === 0) return;

    try {
      setLoading(true);
      setError(null);

      const url = `${HYPER_EVM_URL}/${addresses.join(',')}`;

      const res = await axios.get(url);

      const pairs: DexPair[] = res.data || [];

      setData(pairs);

      const mcMap: Record<string, number> = {};

      pairs.forEach((pair) => {
        const tokenAddress = pair?.baseToken?.address?.toLowerCase();
        if (tokenAddress && pair.marketCap) {
          mcMap[tokenAddress] = pair.marketCap;
        }
      });

      setMarketCaps(mcMap);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch token data');
    } finally {
      setLoading(false);
    }
  }, [addresses]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    marketCaps,
    loading,
    error,
    refetch: fetchData,
  };
};
