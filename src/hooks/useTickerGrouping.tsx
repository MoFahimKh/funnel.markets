import { useEffect, useState } from 'react';

const GROUPING_PRESETS: Record<string, number> = {
  RUB: 1,
  UBTC: 1,
  UETH: 0.1,
  USOL: 0.01,
  XAUT0: 0.1,
};

const getGroupingPreset = (ticker: string, fallback: number) => GROUPING_PRESETS[ticker] ?? fallback;

export const useTickerGrouping = (ticker: string, fallback = 0.01) => {
  const [grouping, setGrouping] = useState(() => getGroupingPreset(ticker, fallback));

  useEffect(() => {
    setGrouping((prev) => {
      const preset = getGroupingPreset(ticker, fallback);
      return prev === preset ? prev : preset;
    });
  }, [ticker, fallback]);

  return [grouping, setGrouping] as const;
};
