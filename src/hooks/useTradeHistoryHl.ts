import { useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

export function useTradeHistoryHl(address: string | undefined) {
  const [fills, setFills] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!address) return;

    const fetchFills = async () => {
      try {
        const response = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'userFills', user: address }),
        });

        if (!response.ok) throw new Error('Failed to fetch fills');

        const data = await response.json();
        setFills(data || []);
        setIsLoading(false);
      } catch (e) {
        console.error('Error fetching trade history:', e);
        setIsLoading(false);
      }
    };

    fetchFills();
    const interval = setInterval(fetchFills, 10000);
    return () => clearInterval(interval);
  }, [address]);

  return { fills, isLoading };
}
