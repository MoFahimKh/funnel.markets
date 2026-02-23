import { useEffect, useState } from 'react';

export function useSpotMeta() {
  const [pairMap, setPairMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const response = await fetch('https://api-ui.hyperliquid.xyz/info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotMeta' }),
        });
        const data = await response.json();
        const tokenIndexToName: Record<number, string> = {};
        data.tokens.forEach((t: any) => {
          tokenIndexToName[t.index] = t.name;
        });

        const newPairMap: Record<string, string> = {};
        data.universe.forEach((pair: any) => {
          const baseTokenIndex = pair.tokens[0]; // The first token is the base (e.g., 150)
          const baseTokenName = tokenIndexToName[baseTokenIndex];
          newPairMap[`@${pair.index}`] = baseTokenName || pair.name;
        });

        setPairMap(newPairMap);
      } catch (e) {
        console.error('Meta mapping failed', e);
      }
    };
    fetchMeta();
  }, []);

  return pairMap;
}
