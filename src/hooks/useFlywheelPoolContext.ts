'use client';

import { ensureChainPrefixed, removePrefix } from '@/helper/tokenHelper';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type FlywheelType = 'burn' | 'hip1' | 'creator';

type PoolTokens = {
  token0?: string | null;
  token1?: string | null;
};

type PoolInfoResult = {
  pool?: string | null;
  burnToken?: string | null;
  claimer?: string | null;
  migrated?: boolean | null;
} | null;

export type UseFlywheelPoolContext = {
  loading: boolean;
  error: string | null;
  poolId: string | null;
  flywheelType: FlywheelType | null;
  burnToken: string | null;
  creator: string | null;
  tokens: PoolTokens;
};

const ZERO = '0x0000000000000000000000000000000000000000';

const POOL_TOKENS_QUERY = `
  query PoolTokens($poolId: String!) {
    Pool(where: { id: { _eq: $poolId } }, limit: 1) {
      id
      token0 {
        id
      }
      token1 {
        id
      }
    }
  }
`;

// ---- Added: shared HIP-1 probes for both subgraphs ----
const FUNNEL_VAULT_DAILY_QUERY = `
 query FunnelVaultDaily($pool: String!) {
    FunnelVaultDailyData(where: { pool: {id:{_eq:$pool}} }, limit: 1) {
      id
    }
  }
`;
const ADD_TO_POOL_HIP_QUERY = `
  query AddToPoolHIPRecent($pool: String!) {
    AddToPoolHIP(where: {pool: {id: {_eq: $pool}}}, limit: 1) {
      timestamp
  }
}
`;

async function hasHip1ActivityAcrossSubgraphs(poolLower: string, signal?: AbortSignal): Promise<boolean> {
  const urls = Array.from(
    new Set([process.env.NEXT_PUBLIC_ENVIO_NEW_URL].map((x) => (x ?? '').trim()).filter(Boolean)),
  );
  if (urls.length === 0) return false;

  const headers = { 'Content-Type': 'application/json' };
  const bodies = [
    { query: FUNNEL_VAULT_DAILY_QUERY, variables: { pool: poolLower } },
    { query: ADD_TO_POOL_HIP_QUERY, variables: { pool: poolLower } },
  ];

  // Probe each subgraph; if any returns a row, we consider it HIP-1 active
  for (const url of urls) {
    for (const body of bodies) {
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          signal,
        });
        const json = await resp.json();
        if (json?.errors) continue;

        const hasDaily = Array.isArray(json?.data?.funnelVaultDailyDatas) && json.data.funnelVaultDailyDatas.length > 0;
        const hasRecent = Array.isArray(json?.data?.addToPoolHIPs) && json.data.addToPoolHIPs.length > 0;

        if (hasDaily || hasRecent) return true;
      } catch {
        // ignore subgraph errors; try the others
      }
    }
  }
  return false;
}
// -------------------------------------------------------

export function useFlywheelPoolContext(explicitPoolId?: string | null): UseFlywheelPoolContext {
  const funnelVaultUrl = process.env.NEXT_PUBLIC_ENVIO_NEW_URL;
  const searchParams = useSearchParams();

  const poolId = useMemo(() => {
    if (explicitPoolId) return explicitPoolId;
    const fromQuery = searchParams?.get('poolId') ?? null;
    return fromQuery && fromQuery.length > 0 ? fromQuery : null;
  }, [explicitPoolId, searchParams]);

  const [state, setState] = useState<UseFlywheelPoolContext>({
    loading: false,
    error: null,
    poolId: poolId ?? null,
    flywheelType: null,
    burnToken: null,
    creator: null,
    tokens: {},
  });

  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();

    async function load() {
      if (!poolId) {
        setState((s) => ({
          ...s,
          poolId: null,
          flywheelType: null,
          burnToken: null,
          creator: null,
          tokens: {},
          loading: false,
        }));
        return;
      }

      setState((s) => ({ ...s, loading: true, error: null }));

      const envioUrl = process.env.NEXT_PUBLIC_ENVIO_NEW_URL;
      const prefixedPoolId = ensureChainPrefixed(poolId);
      const normalizedPoolId = removePrefix(poolId);
      let tokens: PoolTokens = {};

      try {
        if (envioUrl && prefixedPoolId) {
          try {
            const resp = await fetch(envioUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: POOL_TOKENS_QUERY,
                variables: { poolId: prefixedPoolId },
              }),
              signal: abort.signal,
            });
            const json = await resp.json();
            if (!json?.errors) {
              const poolRow = json?.data?.Pool?.[0];
              tokens = {
                token0: poolRow?.token0?.id ? removePrefix(poolRow.token0.id) : null,
                token1: poolRow?.token1?.id ? removePrefix(poolRow.token1.id) : null,
              };
            }
          } catch {
            tokens = {};
          }
        }

        // Optional metadata (burn/creator) from funnel-vault subgraph
        let poolInfo: PoolInfoResult = null;
        if (funnelVaultUrl) {
          const body = {
            query: `query PoolInfoByPool($pool: String!) {
              poolInfos(where: { pool: $pool }, first: 1) {
                pool burnToken claimer migrated
              }
            }`,
            variables: { pool: normalizedPoolId.toLowerCase() },
          };
          try {
            const resp = await fetch(funnelVaultUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
              signal: abort.signal,
            });
            const json = await resp.json();
            if (!json?.errors) {
              poolInfo = (json?.data?.poolInfos?.[0] ?? null) as PoolInfoResult;
            }
          } catch {
            // ignore funnel-vault failures; we'll fall back to HIP-1 activity probe
          }
        }

        let type: FlywheelType | null = null;
        let burnToken: string | null = null;
        let creator: string | null = null;

        if (poolInfo) {
          const migrated = !!poolInfo.migrated;
          const claimerRaw = poolInfo.claimer ?? null;
          const claimer = (claimerRaw ?? '').toLowerCase();
          const burn = poolInfo.burnToken ?? null;

          if (!migrated) {
            type = 'hip1';
          } else if (claimer === ZERO.toLowerCase()) {
            type = 'burn';
            burnToken = burn;
          } else {
            type = 'creator';
            creator = claimerRaw ?? null;
          }
        } else {
          const prefixed = prefixedPoolId.toLowerCase();
          const isHip1Active = prefixed ? await hasHip1ActivityAcrossSubgraphs(prefixed, abort.signal) : false;
          type = isHip1Active ? null : null;
        }

        if (!cancelled) {
          setState({
            loading: false,
            error: null,
            poolId,
            flywheelType: type,
            burnToken,
            creator,
            tokens,
          });
        }
      } catch (e: any) {
        if (!cancelled) {
          setState((s) => ({
            ...s,
            loading: false,
            error: e?.message || 'Failed to load flywheel context',
          }));
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      abort.abort();
    };
  }, [poolId, funnelVaultUrl]);

  return state;
}
