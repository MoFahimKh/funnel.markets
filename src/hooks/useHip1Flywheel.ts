'use client';

import { ensureChainPrefixed, removePrefix } from '@/helper/tokenHelper';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type Hip1Event = {
  amountUSD?: string | null;
  timestamp: number;
  transaction?: { id?: string | null } | null;
  token: {
    id: string;
    symbol?: string | null;
  };
};

export type DailyPoint = { time: string; value: number; fees: number };

type UseHip1FlywheelOptions = {
  tokenAddresses?: string[];
  days?: number;
  targetUSD?: number;
  poolId?: string | null;
  aggregateByTokenAddress?: string | null;
};

type UseHip1FlywheelState = {
  loading: boolean;
  error: string | null;
  chart: DailyPoint[];
  recent: Hip1Event[];
  totals: {
    warChestByToken: Record<string, number>;
    totalWarChestUSD: number;
    progressPercent: number;
  };
  refetch: () => Promise<void>;
};

const RECENT_LIMIT = 30;

const FUNNEL_VAULT_DAILY_QUERY = `
  query FunnelVaultDaily($pool: String!) {
    FunnelVaultDailyData(
       where: { pool_id: {_eq: $pool}}
      order_by: { date: desc }
    ) {
      pool_id
      id
      addToPoolHIPCount
      totalAddToPoolHIPAmountUSD
      date
    }
  }
`;

const ADD_TO_POOL_HIP_QUERY = `
 query AddToPoolHIPRecent($limit: Int!, $where: AddToPoolHIP_bool_exp) {
  AddToPoolHIP(
    limit: $limit
    where: $where
    order_by: { timestamp: desc }
  ) {
    amountUSD
    timestamp
    transaction {
      id
    }
    token {
      id
      symbol
    }
  }
}
`;

const POOLS_BY_TOKEN0 = `
  query PoolsByToken0($token: String!) {
    Pool(where: { token0: { id: { _eq: $token } } }, limit: 1000) { id }
  }
`;
const POOLS_BY_TOKEN1 = `
  query PoolsByToken1($token: String!) {
    Pool(where: { token1: { id: { _eq: $token } } }, limit: 1000) { id }
  }
`;

const toLower = (s?: string | null) => String(s ?? '').toLowerCase();

export function useHip1Flywheel(opts?: UseHip1FlywheelOptions): UseHip1FlywheelState {
  const SUBGRAPH_URL = process.env.NEXT_PUBLIC_ENVIO_NEW_URL || '';

  const days = opts?.days ?? 30;
  const targetUSD = opts?.targetUSD ?? 0;

  // Normalized inputs
  const poolId = useMemo(() => {
    if (!opts?.poolId) return null;
    return ensureChainPrefixed(String(opts.poolId));
  }, [opts?.poolId]);

  const normalizedTokens = useMemo(() => {
    if (!Array.isArray(opts?.tokenAddresses)) return [] as string[];
    return opts.tokenAddresses.map((t) => ensureChainPrefixed(String(t))).filter((t) => t.length > 0);
  }, [JSON.stringify(opts?.tokenAddresses ?? [])]);

  const aggregateTokenId = useMemo(() => {
    if (!opts?.aggregateByTokenAddress) return null;
    return ensureChainPrefixed(String(opts.aggregateByTokenAddress));
  }, [opts?.aggregateByTokenAddress]);

  // State
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<DailyPoint[]>([]);
  const [recent, setRecent] = useState<Hip1Event[]>([]);
  const [totals, setTotals] = useState<UseHip1FlywheelState['totals']>({
    warChestByToken: {},
    totalWarChestUSD: 0,
    progressPercent: 0,
  });

  const inFlight = useRef<AbortController | null>(null);

  // Helper to find all pools for a specific token (Token0 or Token1 side)
  const discoverPoolsForToken = useCallback(
    async (tokenAddress: string, signal: AbortSignal): Promise<string[]> => {
      const tokenParam = ensureChainPrefixed(tokenAddress);
      if (!tokenParam) return [];
      const headers = { 'Content-Type': 'application/json' };
      const fetchOne = async (query: string) =>
        fetch(SUBGRAPH_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify({ query, variables: { token: tokenParam } }),
          signal,
        }).then((r) => r.json());

      const [r0, r1] = await Promise.all([fetchOne(POOLS_BY_TOKEN0), fetchOne(POOLS_BY_TOKEN1)]);

      if (r0?.errors) throw new Error(r0.errors?.[0]?.message || 'Pool scan failed (token0)');
      if (r1?.errors) throw new Error(r1.errors?.[0]?.message || 'Pool scan failed (token1)');

      const ids0: string[] = (r0?.data?.Pool ?? []).map((p: any) => toLower(p.id));
      const ids1: string[] = (r1?.data?.Pool ?? []).map((p: any) => toLower(p.id));

      return Array.from(new Set([...ids0, ...ids1]));
    },
    [SUBGRAPH_URL],
  );

  const fetcher = useCallback(async () => {
    if (!SUBGRAPH_URL) throw new Error('Subgraph URL is not configured');

    const controller = new AbortController();
    inFlight.current?.abort();
    inFlight.current = controller;

    const headers = { 'Content-Type': 'application/json' };

    // Calculate timeframe
    const nowSec = Math.floor(Date.now() / 1000);
    const todayDayIdx = Math.floor(nowSec / 86400);
    const startDayIdx = todayDayIdx - (days - 1);

    // 1. Determine which Pool IDs to query
    let poolIdsToUse: string[] = [];

    if (aggregateTokenId) {
      poolIdsToUse = await discoverPoolsForToken(aggregateTokenId, controller.signal);
    } else if (poolId) {
      poolIdsToUse = [poolId];
    }

    if (poolIdsToUse.length === 0) {
      return {
        chartData: [] as DailyPoint[],
        totalsState: {
          warChestByToken: {},
          totalWarChestUSD: 0,
          progressPercent: 0,
        },
        recentEvents: [] as Hip1Event[],
      };
    }

    // 2. Prepare Data Structures
    const dailyByDate = new Map<number, number>();
    const allRecentRows: Array<{
      amountUSD?: string | null;
      timestamp?: number | string | null;
      transaction?: { id?: string | null } | null;
      token?: { id?: string | null; symbol?: string | null } | null;
    }> = [];

    // Filter generator for Envio style
    const whereForRecent = (pid: string) => {
      // Envio typically uses nested objects for filtering
      const where: Record<string, any> = { pool: { id: { _eq: pid } } };

      if (normalizedTokens.length > 0) {
        // Filter by token.id using _in operator
        where.token = { id: { _in: normalizedTokens } };
      }
      return where;
    };

    const requests: Promise<void>[] = [];

    // 3. Fire Requests for every relevant pool
    for (const pid of poolIdsToUse) {
      // A. Daily Aggregates
      requests.push(
        fetch(SUBGRAPH_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: FUNNEL_VAULT_DAILY_QUERY,
            variables: { pool: pid },
          }),
          signal: controller.signal,
        })
          .then((r) => r.json())
          .then((j) => {
            if (j?.errors) throw new Error(j.errors?.[0]?.message || 'HIP-1 daily query failed');

            // Envio PascalCase response
            const rows: Array<{ date: number; totalAddToPoolHIPAmountUSD: string }> | undefined =
              j?.data?.FunnelVaultDailyData;

            if (!Array.isArray(rows)) return;

            for (const r of rows) {
              const d = Number(r.date);
              const v = parseFloat(r.totalAddToPoolHIPAmountUSD || '0');
              const n = Number.isFinite(v) ? v : 0;
              dailyByDate.set(d, (dailyByDate.get(d) ?? 0) + n);
            }
          }),
      );

      // B. Recent Events
      requests.push(
        fetch(SUBGRAPH_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: ADD_TO_POOL_HIP_QUERY,
            variables: {
              limit: RECENT_LIMIT,
              where: whereForRecent(pid),
            },
          }),
          signal: controller.signal,
        })
          .then((r) => r.json())
          .then((j) => {
            if (j?.errors) throw new Error(j.errors?.[0]?.message || 'HIP-1 recent query failed');

            // Envio PascalCase response
            const arr = j?.data?.AddToPoolHIP ?? [];
            if (Array.isArray(arr)) allRecentRows.push(...arr);
          }),
      );
    }

    await Promise.all(requests);

    // 4. Process Chart Data
    const filteredDates: number[] = [];
    for (let d = startDayIdx; d <= todayDayIdx; d++) filteredDates.push(d);

    let running = 0;
    const chartData: DailyPoint[] = filteredDates.map((d) => {
      const inc = dailyByDate.get(d) ?? 0;
      running += inc;
      const ts = d * 86400;
      // Format as YYYY-MM-DD
      const dayStr = new Date(ts * 1000).toISOString().slice(0, 10);
      return { time: dayStr, value: running, fees: running };
    });

    const totalWarChestUSD = Array.from(dailyByDate.values()).reduce((a, b) => a + b, 0);

    // 5. Process Recent Events
    allRecentRows.sort((a, b) => Number(b.timestamp ?? 0) - Number(a.timestamp ?? 0));
    console.log('🚀 ~ useHip1Flywheel ~ allRecentRows:', allRecentRows);
    const recentSliced = allRecentRows.slice(0, RECENT_LIMIT);

    const recentEvents: Hip1Event[] = recentSliced.map((r) => ({
      amountUSD: r.amountUSD ?? null,
      timestamp: Number(r.timestamp ?? 0),
      transaction: r.transaction ?? null,
      token: {
        id: removePrefix(String(r?.token?.id ?? '')),
        symbol: r?.token?.symbol ?? null,
      },
    }));

    return {
      chartData,
      totalsState: {
        warChestByToken: {},
        totalWarChestUSD,
        progressPercent: targetUSD > 0 ? (totalWarChestUSD / targetUSD) * 100 : 0,
      },
      recentEvents,
    };
  }, [SUBGRAPH_URL, days, targetUSD, poolId, normalizedTokens, aggregateTokenId, discoverPoolsForToken]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { chartData, totalsState, recentEvents } = await fetcher();
      setChart(chartData);
      setTotals(totalsState);
      setRecent(recentEvents);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.error('HIP1 Load Error:', e);
      setError(e?.message || 'Failed to load HIP-1 data');
      setChart([]);
      setRecent([]);
      setTotals({
        warChestByToken: {},
        totalWarChestUSD: 0,
        progressPercent: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    load();
    return () => inFlight.current?.abort();
  }, [load]);

  return {
    loading,
    error,
    chart,
    recent,
    totals,
    refetch: load,
  };
}
