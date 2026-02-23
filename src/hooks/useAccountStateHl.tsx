import { useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';

// Cache for balances: Maps user address -> balance data
const balanceCache: Record<
  string,
  {
    balances: Record<string, { total: number; tokenId: string }>;
    timestamp: number;
  }
> = {};

// Cache for Token Metadata: Maps Coin Symbol (e.g. "USDC") -> TokenId (e.g. "0x...")
let tokenMapCache: Record<string, string> | null = null;

export function useAccountStateHl(address: string | undefined) {
  const [balances, setBalances] = useState<Record<string, { total: number; tokenId: string }>>(
    address && balanceCache[address] ? balanceCache[address].balances : {},
  );

  const [isLoading, setIsLoading] = useState(!address || !balanceCache[address]);

  useEffect(() => {
    if (!address) return;

    const fetchBalances = async () => {
      try {
        // 1. Fetch Metadata if not cached (needed to map Symbol -> TokenId)
        if (!tokenMapCache) {
          const metaRes = await fetch(HL_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'spotMeta' }),
          });
          const metaData = await metaRes.json();

          tokenMapCache = {};
          if (metaData && metaData.tokens) {
            metaData.tokens.forEach((t: any) => {
              // Map symbol (name) to tokenId
              tokenMapCache![t.name] = t.tokenId;
            });
          }
        }

        // 2. Fetch User Balances
        const response = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotClearinghouseState', user: address }),
        });
        const data = await response.json();

        // 3. Merge Balance with TokenId
        const balanceMap = data.balances.reduce((acc: any, item: any) => {
          // item.coin is the symbol (e.g. "HYPE", "USDC")
          // item.token is the integer index
          const tokenId = tokenMapCache?.[item.coin] || '';

          acc[item.coin] = {
            total: parseFloat(item.total),
            tokenId: tokenId,
          };
          return acc;
        }, {});

        // 4. Update Cache and State
        balanceCache[address] = {
          balances: balanceMap,
          timestamp: Date.now(),
        };

        setBalances(balanceMap);
      } catch (e) {
        console.error('Error fetching spot balances', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBalances();

    const interval = setInterval(fetchBalances, 5000);
    return () => clearInterval(interval);
  }, [address]);

  return { balances, isLoading };
}
