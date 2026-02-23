import { useEffect, useState } from 'react';

interface DexScreenerPair {
  info?: {
    websites?: string[];
    socials?: string[];
  };
}

interface DexScreenerResponse {
  pairs?: DexScreenerPair[];
  error?: string;
}

const cleanAddress = (addr: string) => (addr.includes('-') ? addr.split('-')[1] : addr);

export const useDexPaidStatus = (primaryTokenAddress?: string, chainId: string = 'hyperevm') => {
  const [dexPaid, setDexPaid] = useState<'loading' | true | false | 'error'>('loading');

  useEffect(() => {
    if (!primaryTokenAddress) return;
    setDexPaid('loading');
    fetch(`https://api.dexscreener.com/token-pairs/v1/${chainId}/${cleanAddress(primaryTokenAddress)}`)
      .then((res) => res.json())
      .then((data: DexScreenerResponse | DexScreenerPair[]) => {
        if (Array.isArray(data)) {
          if (data.length > 0) {
            const info = data[0].info;
            if (
              info &&
              ((Array.isArray(info.websites) && info.websites.length > 0) ||
                (Array.isArray(info.socials) && info.socials.length > 0))
            ) {
              setDexPaid(true);
              return;
            }
          }
          setDexPaid(false);
          return;
        }
        if ('error' in data && data.error) {
          console.error('DexScreener API error:', data.error);
          setDexPaid('error');
          return;
        }
        if (Array.isArray(data.pairs) && data.pairs.length > 0) {
          const info = data.pairs[0].info;
          if (
            info &&
            ((Array.isArray(info.websites) && info.websites.length > 0) ||
              (Array.isArray(info.socials) && info.socials.length > 0))
          ) {
            setDexPaid(true);
            return;
          }
        }
        setDexPaid(false);
      })
      .catch((err) => {
        console.error('DexScreener fetch failed:', err);
        setDexPaid('error');
      });
  }, [primaryTokenAddress, chainId]);

  return dexPaid;
};
