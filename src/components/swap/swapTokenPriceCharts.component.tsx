'use client';

import { GET_BEST_POOLS_FOR_SELECTED_TOKENS, GET_POOL_DAY_BARS, GET_POOL_HOUR_BARS } from '@/app/graphql/swap';
import TokenSparklineCard, {
  TokenSparklineCardProps,
  TokenSparklinePoint,
} from '@/components/common/tokenSparklineCard.component';
import { HYPE_ADDRESS, HYPE_TOKEN_ADDRESS } from '@/constants/constants';
import { print } from 'graphql';
import React, { useEffect, useMemo, useState } from 'react';

type SwapTokenPriceChartsProps = {
  poolId?: string | null;
  tokenIn?: SwapTokenLike | null;
  tokenOut?: SwapTokenLike | null;
  priceInUsd?: number | null;
  priceOutUsd?: number | null;
};

type SwapTokenLike = {
  id: any;
  name: string;
  symbol: string;
  image: string;
  address?: `0x${string}` | string;
  decimals?: number;
};

type PriceBarBase = {
  token0OpenUSD?: string;
  token1OpenUSD?: string;
  token0HighUSD?: string;
  token1HighUSD?: string;
  token0LowUSD?: string;
  token1LowUSD?: string;
  token0CloseUSD?: string;
  token1CloseUSD?: string;
  volumeUSD?: string;
  token0Price?: string;
  token1Price?: string;
};

type HourBar = PriceBarBase & {
  periodStartUnix: string;
};

type DayBar = PriceBarBase & {
  date: string;
};

type CardDescriptor = {
  token: TokenSparklineCardProps['token'];
  priceUsd: number | null | undefined;
  points: TokenSparklinePoint[];
  changePct: number | null;
  detailsHref?: string | null;
  poolSrc?: string | null;
};

const PRIMARY_WINDOW_SECONDS = 24 * 60 * 60;
const FALLBACK_WINDOW_SECONDS = 7 * 24 * 60 * 60;
const DAY_BAR_FALLBACK_LOOKBACK_SECONDS = 30 * 24 * 60 * 60; // 30 days
const DEFAULT_WHYPE_ADDRESS = '0x5555555555555555555555555555555555555555';
const DEFAULT_HYPE_NATIVE_ADDRESS = '0x2222222222222222222222222222222222222222';
const WRAPPED_HYPE_ADDRESS =
  typeof HYPE_TOKEN_ADDRESS === 'string' && HYPE_TOKEN_ADDRESS
    ? HYPE_TOKEN_ADDRESS.toLowerCase()
    : DEFAULT_WHYPE_ADDRESS;
const HYPE_NATIVE_ADDRESS =
  typeof HYPE_ADDRESS === 'string' && HYPE_ADDRESS ? HYPE_ADDRESS.toLowerCase() : DEFAULT_HYPE_NATIVE_ADDRESS;

const getRange = (windowSeconds: number = PRIMARY_WINDOW_SECONDS) => {
  const now = Math.floor(Date.now() / 1000);
  const futureBuffer = windowSeconds; // allow forward skew roughly equal to window
  return {
    from: now - windowSeconds,
    to: now + futureBuffer,
  };
};

function mapPoints<T>(
  bars: T[],
  selectors: { time: (bar: T) => number; value: (bar: T) => number },
): TokenSparklinePoint[] {
  return bars
    .map((bar) => {
      const time = Number(selectors.time(bar));
      const value = Number(selectors.value(bar));
      return { time, value };
    })
    .filter((p): p is TokenSparklinePoint => Number.isFinite(p.value) && p.value > 0 && Number.isFinite(p.time))
    .sort((a, b) => a.time - b.time);
}

const toPositiveNumber = (value?: string | number | null) => {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
};

const buildValueSelector = (tokenIsToken0: boolean) => (bar: PriceBarBase) => {
  const primaryClose = toPositiveNumber(tokenIsToken0 ? bar.token0CloseUSD : bar.token1CloseUSD);
  if (primaryClose) return primaryClose;

  const primaryOpen = toPositiveNumber(tokenIsToken0 ? bar.token0OpenUSD : bar.token1OpenUSD);
  if (primaryOpen) return primaryOpen;

  const otherClose = toPositiveNumber(tokenIsToken0 ? bar.token1CloseUSD : bar.token0CloseUSD);
  const otherOpen = toPositiveNumber(tokenIsToken0 ? bar.token1OpenUSD : bar.token0OpenUSD);
  const otherUsd = otherClose ?? otherOpen;

  const token0Price = toPositiveNumber(bar.token0Price);
  const token1Price = toPositiveNumber(bar.token1Price);

  if (otherUsd) {
    if (tokenIsToken0) {
      if (token0Price) return otherUsd * token0Price;
      if (token1Price) return otherUsd / token1Price;
    } else {
      if (token1Price) return otherUsd * token1Price;
      if (token0Price) return otherUsd / token0Price;
    }
  }

  const derived = toPositiveNumber(tokenIsToken0 ? bar.token0Price : bar.token1Price);
  if (derived) return derived;

  const inverseDerived = toPositiveNumber(tokenIsToken0 ? bar.token1Price : bar.token0Price);
  if (inverseDerived) {
    const inverted = 1 / inverseDerived;
    return Number.isFinite(inverted) && inverted > 0 ? inverted : 0;
  }

  return 0;
};

const computeChange = (points: TokenSparklinePoint[]) => {
  if (!points.length) return null;
  const first = points[0].value;
  const last = points[points.length - 1].value;
  if (!first || !last) return null;
  return ((last - first) / first) * 100;
};

const ensureRenderablePoints = (
  points: TokenSparklinePoint[],
  fallbackValue: number | null | undefined,
): TokenSparklinePoint[] => {
  if (points.length >= 2) return points;

  const positiveFallback = toPositiveNumber(points[0]?.value ?? fallbackValue ?? null);
  if (!positiveFallback) return points;

  const baseTime = points[0]?.time ?? Date.now();
  const offset = 5 * 60 * 1000;
  const before = baseTime - offset;
  const after = baseTime + offset;

  if (points.length === 1) {
    const [single] = points;
    const normalizedSingle = single && single.value > 0 ? single : { time: baseTime, value: positiveFallback };
    return [{ time: before, value: positiveFallback }, normalizedSingle, { time: after, value: positiveFallback }];
  }

  return [
    { time: before, value: positiveFallback },
    { time: after, value: positiveFallback },
  ];
};

const normalizeTokenAddress = (token?: SwapTokenLike | null) => {
  if (!token?.address) return null;
  const addrRaw = token.address.toString();
  const lower = addrRaw.toLowerCase();

  if (lower === 'native' || lower === 'hype' || lower === WRAPPED_HYPE_ADDRESS) {
    return WRAPPED_HYPE_ADDRESS;
  }

  const clean = lower.startsWith('999-') ? lower.slice(4) : lower;
  return clean;
};

const DEFAULT_POOL_SRC = 'funnelv3';

const buildDetailsHref = (addr?: string | null, poolId?: string | null) => {
  if (!addr) return null;
  if (!poolId) return `/hype/token/${addr}`;
  return `/hype/token/${addr}?poolId=${poolId}&src=${DEFAULT_POOL_SRC}`;
};

type DescribedEntry = {
  entry: { token: SwapTokenLike; priceUsd: number | null | undefined };
  normalizedAddress: string | null;
  tokenMeta: CardDescriptor['token'];
  fallbackHref: string | null;
  poolSrcFallback: string | null;
};

const placeholderFromDescribedEntry = (desc: DescribedEntry): CardDescriptor => ({
  token: desc.tokenMeta,
  priceUsd: desc.entry.priceUsd,
  points: [],
  changePct: null,
  detailsHref: desc.fallbackHref,
  poolSrc: desc.poolSrcFallback,
});

const HYPE_CHART_POOL_ID = '999-0x56abfaf40f5b7464e9cc8cff1af13863d6914508';

const buildDescribedEntries = (
  tokenIn?: SwapTokenLike | null,
  tokenOut?: SwapTokenLike | null,
  priceInUsd?: number | null,
  priceOutUsd?: number | null,
  poolId?: string | null,
) => {
  if (!tokenIn || !tokenOut) return [] as DescribedEntry[];

  const entries = [
    { token: tokenIn, priceUsd: priceInUsd },
    { token: tokenOut, priceUsd: priceOutUsd },
  ] as const;

  return entries.map((entry) => {
    const normalizedAddress = normalizeTokenAddress(entry.token);
    const tokenMeta = {
      symbol: entry.token.symbol,
      name: entry.token.name,
      address: normalizedAddress ?? undefined,
      image: entry.token.image,
    };

    return {
      entry,
      normalizedAddress,
      tokenMeta,
      fallbackHref: buildDetailsHref(normalizedAddress, poolId ?? null),
      poolSrcFallback: normalizedAddress ? DEFAULT_POOL_SRC : null,
    };
  });
};

const createPlaceholderCards = (
  tokenIn?: SwapTokenLike | null,
  tokenOut?: SwapTokenLike | null,
  priceInUsd?: number | null,
  priceOutUsd?: number | null,
  poolId?: string | null,
) => buildDescribedEntries(tokenIn, tokenOut, priceInUsd, priceOutUsd, poolId).map(placeholderFromDescribedEntry);

const ENVIO_SUBGRAPH_URL: any = process.env.NEXT_PUBLIC_ENVIO_NEW_URL;
export const SwapTokenPriceCharts: React.FC<SwapTokenPriceChartsProps> = ({
  poolId,
  tokenIn,
  tokenOut,
  priceInUsd,
  priceOutUsd,
}) => {
  const [{ from: fromTimestamp, to: toTimestamp }, setRange] = useState(getRange);

  useEffect(() => {
    setRange(getRange());
    const id = setInterval(() => setRange(getRange()), 60_000);
    return () => clearInterval(id);
  }, [tokenIn?.address, tokenOut?.address]);

  const [cardData, setCardData] = useState<CardDescriptor[]>(() =>
    createPlaceholderCards(tokenIn, tokenOut, priceInUsd, priceOutUsd, poolId),
  );
  const [loading, setLoading] = useState<boolean>(() => !!(tokenIn && tokenOut));

  const describedEntries = useMemo(
    () => buildDescribedEntries(tokenIn, tokenOut, priceInUsd, priceOutUsd, poolId),
    [tokenIn, tokenOut, priceInUsd, priceOutUsd, poolId],
  );

  const placeholderCards = useMemo(() => describedEntries.map(placeholderFromDescribedEntry), [describedEntries]);

  useEffect(() => {
    if (describedEntries.length === 0) {
      setCardData([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const fetchBestPoolForToken = async (tokenId: string) => {
      const response = await fetch(ENVIO_SUBGRAPH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          query: print(GET_BEST_POOLS_FOR_SELECTED_TOKENS),
          variables: { tokenId: `999-${tokenId}` },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`[SwapTokenPriceCharts] best pool request failed (${response.status})`);
      }

      const json = await response.json();
      const pool = json?.data?.Pool?.[0];
      if (!pool) return null;

      const token0Id = pool.token0?.id?.toLowerCase?.().slice(4);
      const token1Id = pool.token1?.id?.toLowerCase?.().slice(4);

      return {
        poolId: pool.id as string,
        tokenIsToken0: token0Id === tokenId,
        token0Id,
        token1Id,
      };
    };

    const fetchPoolHourBars = async (bestPoolId: string, range: { from: number; to: number }) => {
      const response = await fetch(ENVIO_SUBGRAPH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationName: 'GetPoolHourBars',
          query: print(GET_POOL_HOUR_BARS),
          variables: {
            poolId: bestPoolId,
            fromTimestamp: range.from,
          },
        }),
        signal: controller.signal,
      });

      const json = await response.json();

      const hourBars = json?.data?.PoolHourData ?? [];
      return hourBars;
    };

    const fetchPoolDayBars = async (bestPoolId: string, range: { from: number; to: number }) => {
      const response = await fetch(ENVIO_SUBGRAPH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operationName: 'GetPoolDayBars',
          query: print(GET_POOL_DAY_BARS),
          variables: {
            poolId: bestPoolId,
            fromTimestamp: Math.max(0, range.from - DAY_BAR_FALLBACK_LOOKBACK_SECONDS),
          },
        }),
        signal: controller.signal,
      });

      const json = await response.json();
      const dayBars = json?.data?.PoolDayData ?? [];
      return dayBars;
    };

    const load = async () => {
      setCardData(placeholderCards);
      setLoading(true);

      const windowRange = getRange(24 * 60 * 60);

      try {
        const results = await Promise.all(
          describedEntries.map(async (desc) => {
            const { entry, normalizedAddress } = desc;
            if (!normalizedAddress) return placeholderFromDescribedEntry(desc);

            let activePoolId = '';
            let tokenIsToken0 = false;

            if (normalizedAddress === WRAPPED_HYPE_ADDRESS) {
              activePoolId = HYPE_CHART_POOL_ID;
              tokenIsToken0 = true;
            } else {
              const bestPool = await fetchBestPoolForToken(normalizedAddress);
              if (!bestPool) return placeholderFromDescribedEntry(desc);
              activePoolId = bestPool.poolId;
              tokenIsToken0 = bestPool.tokenIsToken0;
            }

            const selectValue = buildValueSelector(tokenIsToken0);

            const hourBars = await fetchPoolHourBars(activePoolId, windowRange);

            const points = mapPoints(hourBars, {
              time: (bar: any) => Number(bar.periodStartUnix) * 1000,
              value: (bar) => selectValue(bar),
            });

            const changePct = computeChange(points);

            return {
              ...placeholderFromDescribedEntry(desc),
              points: ensureRenderablePoints(points, entry.priceUsd),
              changePct,
              priceUsd: entry.priceUsd,
            };
          }),
        );
        if (!cancelled) setCardData(results);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [poolId, describedEntries, placeholderCards, fromTimestamp, toTimestamp]);

  if (!tokenIn || !tokenOut) return null;
  const cardsToRender = cardData.length > 0 ? cardData : placeholderCards;

  return (
    <div className="mt-2 flex w-full flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cardsToRender.map((card, idx) => (
          <TokenSparklineCard
            key={(card.token?.symbol ?? 'token') + idx}
            token={card.token}
            priceUsd={card.priceUsd}
            changePct={card.changePct}
            points={card.points}
            isLoading={loading && card.points.length === 0}
            emptyMessage="Awaiting data"
            detailsHref={card.detailsHref}
            poolSrc={card.poolSrc}
          />
        ))}
      </div>
    </div>
  );
};

export default SwapTokenPriceCharts;
