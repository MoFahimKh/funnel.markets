import { useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

export function useAccountState(address: string | undefined) {
  const [state, setState] = useState({
    spotValue: 0,
    coreValue: 0,
    evmValue: 0,
    totalEquity: 0,
    isLoading: true,
  });

  useEffect(() => {
    if (!address) return;

    const fetchAccountData = async () => {
      try {
        const clearinghouseRes = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'clearinghouseState', user: address }),
        });
        const clearinghouseData = await clearinghouseRes.json();

        const webDataRes = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'webData2', user: address }),
        });
        const webData = await webDataRes.json();

        const coreValue = parseFloat(clearinghouseData.marginSummary.accountValue);
        const spotValue = webData?.spotState?.balances?.reduce((acc: number, b: any) => acc + parseFloat(b.total), 0);

        setState({
          coreValue,
          spotValue,
          evmValue: parseFloat(webData.evmUserStates?.[0]?.balance || '0'),
          totalEquity: coreValue + spotValue,
          isLoading: false,
        });
      } catch (e) {
        console.error('Error fetching account state', e);
      } finally {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    };

    fetchAccountData();
    const interval = setInterval(fetchAccountData, 10000); // Polling every 10s
    return () => clearInterval(interval);
  }, [address]);

  return state;
}
