import { useCallback, useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

export function useOpenOrders(address: string | undefined) {
  const [openOrders, setOpenOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOpenOrders = useCallback(async () => {
    if (!address) return;
    try {
      const response = await fetch(HL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'openOrders', user: address }),
      });
      const data = await response.json();
      setOpenOrders(data || []);
      setIsLoading(false);
    } catch (e) {
      console.error('Error fetching open orders:', e);
      setIsLoading(false);
    }
  }, [address]);

  useEffect(() => {
    fetchOpenOrders();
    const interval = setInterval(fetchOpenOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOpenOrders]);

  return { openOrders, isLoading, refresh: fetchOpenOrders };
}
