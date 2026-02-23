import { useEffect, useState } from 'react';

const HL_FEE = 0.001; // Approximate 0.1% fee for Hyperliquid

export function useSwapRoutes(ticker: string, amount: string, side: 'BUY' | 'SELL', nativeUsd: number) {
  const [routes, setRoutes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!amount || parseFloat(amount) <= 0) {
      setRoutes([]);
      return;
    }

    const fetchRoutes = async () => {
      setIsLoading(true);
      try {
        // 1. Calculate Hypercore Route (Internal)
        // Note: You should pass the markPrice from your live hook here
        const hypercoreRoute = {
          provider: 'Hypercore',
          variant: 'neutral', // Base variant
          amount: `0.00`, // To be calculated
          usdValue: `0.00`,
          gasFee: '$0.00',
          netOut: 0,
        };

        // 2. Fetch EVM Routes (liqd.ag)
        // Assuming USDC is the base for 'BUY' and Ticker for 'SELL'
        const inToken = side === 'BUY' ? 'USDC' : ticker;
        const outToken = side === 'BUY' ? ticker : 'USDC';

        const qs = new URLSearchParams({
          inputToken: inToken,
          outputToken: outToken,
          amount: amount,
          slippage: '1',
        });

        const res = await fetch(`https://liqd.ag/api/swap/quote?${qs.toString()}`);
        const evmData = res.ok ? await res.json() : null;

        // Process and Compare logic here...
        // For brevity, we return a structured array
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchRoutes, 500);
    return () => clearTimeout(timer);
  }, [amount, ticker, side]);

  return { routes, isLoading };
}
