import { useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

export function useOrderHistory(address: string | undefined) {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!address) return;

    const fetchOrderHistory = async () => {
      try {
        const response = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'historicalOrders', user: address }),
        });
        const data = await response.json();

        // Hyperliquid returns orders in a list; we map them for our table
        setOrders(data || []);
        setIsLoading(false);
      } catch (e) {
        console.error('Error fetching order history', e);
        setIsLoading(false);
      }
    };

    fetchOrderHistory();
    const interval = setInterval(fetchOrderHistory, 10000);
    return () => clearInterval(interval);
  }, [address]);

  return { orders, isLoading };
}
