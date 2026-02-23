import { useEffect, useState } from 'react';

type SpotDeployStateResponse = {
  gasAuction: {
    startTimeSeconds: number;
    durationSeconds: number;
    startGas: string | null;
    currentGas: string | null;
    endGas: string | null;
  };
};

export const useFetchHipTargetHype = () => {
  const [targetHype, setTargetHype] = useState<number>(0);

  useEffect(() => {
    let cancel = false;

    const fetchHipTargetHype = async (): Promise<number> => {
      const ZERO = '0x0000000000000000000000000000000000000000';
      try {
        const resp = await fetch('https://api.hyperliquid.xyz/info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotDeployState', user: ZERO }),
        });
        if (!resp.ok) throw new Error(`spotDeployState HTTP ${resp.status}`);
        const json: SpotDeployStateResponse = await resp.json();

        const toNum = (v: string | null) => (v == null ? null : Number(v));
        const current = toNum(json?.gasAuction?.currentGas);
        const end = toNum(json?.gasAuction?.endGas);

        if (current !== null && Number.isFinite(current)) return current;
        if (end !== null && Number.isFinite(end)) return end * 2;
        return 0;
      } catch (error) {
        console.error('Error fetching HIP target:', error);
        return 0;
      }
    };

    (async () => {
      try {
        const hype = await fetchHipTargetHype();
        if (!cancel) setTargetHype(hype);
      } catch {
        if (!cancel) setTargetHype(0);
      }
    })();

    return () => {
      cancel = true;
    };
  }, []);

  return targetHype;
};
