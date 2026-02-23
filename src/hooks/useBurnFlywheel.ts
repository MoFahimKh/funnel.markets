'use client';

import { ensureChainPrefixed, removePrefix } from '@/helper/tokenHelper';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type BurnEvent = {
  amount: string;
  amountUSD?: string | null;
  timestamp: number;
  transaction?: { id?: string | null } | null;
  token: {
    id: string;
    symbol?: string | null;
    decimals?: number | null;
    totalSupply?: string | null;
  };
};

export type DailyPoint = { time: string; value: number; fees: number };

type UseBurnFlywheelOptions = {
  tokenAddresses?: string[];
  days?: number;
  poolId?: string | null;
};

type UseBurnFlywheelState = {
  loading: boolean;
  error: string | null;
  chart: DailyPoint[];
  recent: BurnEvent[];
  totals: {
    totalBurnedAmountByToken: Record<string, number>;
    supplyPercentByToken: Record<string, number>;
    totalBurnedUSDLastPeriod: number;
  };
  refetch: () => Promise<void>;
};

type TokenBurnRecord = {
  amount?: string | null;
  amountUSD?: string | null;
  timestamp?: string | number | null;
  transaction?: { id?: string | null } | null;
  token?: {
    id?: string | null;
    symbol?: string | null;
    decimals?: string | number | null;
    derivedETH?: string | null;
    totalSupply?: string | null;
  } | null;
  payingPool_id?: string | null;
};

const PAGE_SIZE = 500;
const MAX_PAGES = 20;
const TOKEN_BURNS_QUERY = `
  query TokenBurns($limit: Int!, $offset: Int!, $where: TokenBurn_bool_exp) {
    TokenBurn(
      limit: $limit
      offset: $offset
      order_by: { timestamp: desc }
      where: $where
    ) {
      id
      amount
      amountUSD
      timestamp
      transaction {
        id
      }
      token {
        id
        symbol
        decimals
        derivedETH
        totalSupply
      }
      payingPool_id
    }
  }
`;

const TOKEN_META_QUERY = `
  query TokenMeta($ids: [String!]) {
    Token(where: { id: { _in: $ids } }) {
      id
      symbol
      decimals
      derivedETH
      totalSupply
    }
  }
`;

const createEmptyResult = (): {
  chartData: DailyPoint[];
  recentEvents: BurnEvent[];
  totalsState: UseBurnFlywheelState['totals'];
} => ({
  chartData: [],
  recentEvents: [],
  totalsState: {
    totalBurnedAmountByToken: {},
    supplyPercentByToken: {},
    totalBurnedUSDLastPeriod: 0,
  },
});

function toDecimalAmount(raw: string, decimals: number): number {
  if (!raw) return 0;
  const isNegative = raw.startsWith('-');
  const digits = isNegative ? raw.slice(1) : raw;
  if (decimals <= 0) {
    const base = Number(digits);
    const val = isFinite(base) ? base : 0;
    return isNegative ? -val : val;
  }
  const padded = digits.padStart(decimals + 1, '0');
  const intPart = padded.slice(0, padded.length - decimals) || '0';
  const fracRaw = padded.slice(padded.length - decimals);
  const fracPart = fracRaw.replace(/0+$/, '');
  const numberStr = fracPart ? `${intPart}.${fracPart}` : intPart;
  const parsed = Number(numberStr);
  const val = isFinite(parsed) ? parsed : 0;
  return isNegative ? -val : val;
}

export function useBurnFlywheel(opts?: UseBurnFlywheelOptions): UseBurnFlywheelState {
  const subgraphUrl = process.env.NEXT_PUBLIC_ENVIO_NEW_URL;
  const days = opts?.days ?? 30;
  const poolId = useMemo(() => {
    if (!opts?.poolId) return null;
    return ensureChainPrefixed(String(opts.poolId));
  }, [opts?.poolId]);

  const normalizedTokens = useMemo(() => {
    if (!Array.isArray(opts?.tokenAddresses)) return [] as string[];
    return opts.tokenAddresses.map((t) => removePrefix(String(t))).filter((t) => t.length > 0);
  }, [JSON.stringify(opts?.tokenAddresses ?? [])]);

  const prefixedTokens = useMemo(() => normalizedTokens.map((addr) => ensureChainPrefixed(addr)), [normalizedTokens]);

  const tokensKey = useMemo(() => (prefixedTokens.length > 0 ? prefixedTokens.join('|') : ''), [prefixedTokens]);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<DailyPoint[]>([]);
  const [recent, setRecent] = useState<BurnEvent[]>([]);
  const [totals, setTotals] = useState<UseBurnFlywheelState['totals']>({
    totalBurnedAmountByToken: {},
    supplyPercentByToken: {},
    totalBurnedUSDLastPeriod: 0,
  });

  const inFlight = useRef<AbortController | null>(null);

  const fetcher = useCallback(async () => {
    if (!subgraphUrl) throw new Error('NEXT_PUBLIC_ENVIO_NEW_URL is not configured');

    const controller = new AbortController();
    inFlight.current?.abort();
    inFlight.current = controller;

    const now = Math.floor(Date.now() / 1000);
    const start = now - days * 24 * 60 * 60;

    const headers = { 'Content-Type': 'application/json' };

    const tokenScope = prefixedTokens;
    const withPool = !!poolId;
    const withTokens = tokenScope.length > 0;

    if (!withPool && !withTokens) {
      return createEmptyResult();
    }

    const clauses: Record<string, any>[] = [];
    if (withPool) clauses.push({ payingPool: { id: { _eq: poolId } } });
    if (withTokens) clauses.push({ token: { id: { _in: tokenScope } } });
    const where = { _and: clauses };

    const rawEvents: TokenBurnRecord[] = [];
    let page = 0;
    while (!controller.signal.aborted && page < MAX_PAGES) {
      const variables = { limit: PAGE_SIZE, offset: page * PAGE_SIZE, where };
      const body = { query: TOKEN_BURNS_QUERY, variables };
      const resp = await fetch(subgraphUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const json = await resp.json();
      if (json?.errors) {
        throw new Error(json.errors?.[0]?.message || 'TokenBurns query failed');
      }
      const pageEvents: TokenBurnRecord[] = json?.data?.TokenBurn ?? [];
      rawEvents.push(...pageEvents);
      if (!Array.isArray(pageEvents) || pageEvents.length < PAGE_SIZE) {
        break;
      }
      page += 1;
    }

    if (controller.signal.aborted) {
      return createEmptyResult();
    }

    const burnedTokenAmounts: Record<string, number> = {};
    const tokenMetaFromEvents: Record<
      string,
      {
        decimals: number;
        totalSupply?: string | null;
        derivedETH?: string | null;
      }
    > = {};
    const recentEvents: BurnEvent[] = [];

    rawEvents.forEach((ev, index) => {
      const tokenIdRaw = String(ev?.token?.id ?? '');
      const tokenId = removePrefix(tokenIdRaw);
      if (!tokenId) return;
      const decimals = Number(ev?.token?.decimals ?? 18);
      tokenMetaFromEvents[tokenId] = {
        decimals,
        totalSupply: ev?.token?.totalSupply ?? null,
        derivedETH: ev?.token?.derivedETH ?? null,
      };

      const amount = parseFloat(ev?.amount ?? '0');
      if (isFinite(amount)) {
        burnedTokenAmounts[tokenId] = (burnedTokenAmounts[tokenId] || 0) + amount;
      }

      if (index < 10) {
        const timestamp = Number(ev?.timestamp ?? 0);
        recentEvents.push({
          amount: ev?.amount ?? '0',
          amountUSD: ev?.amountUSD,
          timestamp,
          transaction: ev?.transaction ?? null,
          token: {
            id: tokenId,
            symbol: ev?.token?.symbol,
            decimals,
            totalSupply: ev?.token?.totalSupply,
          },
        });
      }
    });

    const tokensToQuerySet = new Set<string>(normalizedTokens);
    Object.keys(tokenMetaFromEvents).forEach((t) => tokensToQuerySet.add(t));
    const tokensToQuery = Array.from(tokensToQuerySet)
      .map((addr) => ensureChainPrefixed(addr))
      .filter((addr) => addr.length > 0);

    const tokenMeta: Record<
      string,
      {
        decimals: number;
        totalSupply?: string | null;
        derivedETH?: string | null;
      }
    > = {
      ...tokenMetaFromEvents,
    };

    if (tokensToQuery.length > 0) {
      try {
        const resp = await fetch(subgraphUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: TOKEN_META_QUERY,
            variables: { ids: tokensToQuery },
          }),
          signal: controller.signal,
        });
        const json = await resp.json();
        if (!json?.errors) {
          const tokensMeta = json?.data?.Token ?? [];
          for (const token of tokensMeta) {
            const id = removePrefix(String(token?.id ?? ''));
            if (!id) continue;
            tokenMeta[id] = {
              decimals: Number(token?.decimals ?? 18),
              totalSupply: token?.totalSupply,
              derivedETH: token?.derivedETH,
            };
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    const allDays: string[] = [];
    {
      const cur = new Date(start * 1000);
      const endDate = new Date(now * 1000);
      const sUTC = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth(), cur.getUTCDate()));
      const eUTC = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate()));
      for (let d = sUTC; d <= eUTC; d = new Date(d.getTime() + 24 * 60 * 60 * 1000)) {
        allDays.push(d.toISOString().slice(0, 10));
      }
    }

    const dayTotals = new Map<string, number>();
    let totalBurnedUSDPeriod = 0;
    rawEvents.forEach((ev) => {
      const ts = Number(ev?.timestamp ?? 0);
      const usd = parseFloat(ev?.amountUSD ?? '0');
      if (ts >= start && isFinite(usd)) {
        totalBurnedUSDPeriod += usd;
        const day = new Date(ts * 1000).toISOString().slice(0, 10);
        dayTotals.set(day, (dayTotals.get(day) || 0) + usd);
      }
    });

    let running = 0;
    const chartData: DailyPoint[] = allDays.map((d) => {
      const dayVal = dayTotals.get(d) || 0;
      running += dayVal;
      return { time: d, value: running, fees: running };
    });

    const supplyPercentByToken: Record<string, number> = {};
    for (const [tid, burnedTokens] of Object.entries(burnedTokenAmounts)) {
      const meta = tokenMeta[tid];
      const decimals = Number(meta?.decimals ?? 18);
      if (meta?.totalSupply) {
        const supplyTokens = toDecimalAmount(meta.totalSupply, decimals);
        if (supplyTokens > 0) {
          supplyPercentByToken[tid] = (burnedTokens / supplyTokens) * 100;
        }
      }
    }

    const totalsState: UseBurnFlywheelState['totals'] = {
      totalBurnedAmountByToken: burnedTokenAmounts,
      supplyPercentByToken,
      totalBurnedUSDLastPeriod: totalBurnedUSDPeriod,
    };

    return { chartData, recentEvents, totalsState };
  }, [days, subgraphUrl, poolId, tokensKey]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { chartData, recentEvents, totalsState } = await fetcher();
      setChart(chartData);
      setRecent(recentEvents);
      setTotals(totalsState);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setError(e?.message || 'Failed to load burn data');
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    load();
    return () => {
      inFlight.current?.abort();
    };
  }, [load]);

  return { loading, error, chart, recent, totals, refetch: load };
}
