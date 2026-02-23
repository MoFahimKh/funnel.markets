'use client';

import { useEffect, useRef, useState } from 'react';
import { useWallets } from '@privy-io/react-auth';

export type RpcHealthStatus = 'healthy' | 'degraded' | 'down';

export interface RpcHealthResult {
  status: RpcHealthStatus;
  latencyMs?: number;
  lastError?: string;
  chainIdHex?: `0x${string}`;
  latestBlock?: bigint;
}

export interface RpcHealthOptions {
  timeoutMs?: number;
  slowThresholdMs?: number;
  expectedChainIdHex?: `0x${string}`;
}

type Eip1193 = {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
};

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('RPC_TIMEOUT')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

export async function checkMetamaskRpcHealth(
  provider: Eip1193 | null | undefined,
  opts: RpcHealthOptions = {},
): Promise<RpcHealthResult> {
  const {
    timeoutMs = 2200,
    slowThresholdMs = 1100,
    expectedChainIdHex = '0x3e7',
  } = opts;

  if (!provider?.request) return { status: 'down', lastError: 'NO_PROVIDER' };

  const start =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const [chainIdHexRaw, blockHexRaw] = await withTimeout(
      Promise.all([
        provider.request({ method: 'eth_chainId' }),
        provider.request({ method: 'eth_blockNumber' }),
      ]),
      timeoutMs,
    );

    if (typeof chainIdHexRaw !== 'string' || typeof blockHexRaw !== 'string') {
      throw new Error('INVALID_RPC_RESPONSE');
    }

    const chainIdHex = chainIdHexRaw as `0x${string}`;
    const blockHex = blockHexRaw as `0x${string}`;

    const latencyMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) -
        start,
    );
    const latestBlock = BigInt(blockHex);

    if (
      expectedChainIdHex &&
      chainIdHex.toLowerCase() !== expectedChainIdHex.toLowerCase()
    ) {
      return {
        status: 'down',
        latencyMs,
        chainIdHex,
        latestBlock,
        lastError: 'WRONG_CHAIN',
      };
    }

    return {
      status: latencyMs > slowThresholdMs ? 'degraded' : 'healthy',
      latencyMs,
      chainIdHex,
      latestBlock,
    };
  } catch (err: any) {
    return { status: 'down', lastError: err?.message || String(err) };
  }
}

export function useHyperevmRpcHealth(
  pollMs = 12000,
  expectedChainIdHex: `0x${string}` = '0x3e7',
) {
  const { wallets } = useWallets();
  const [res, setRes] = useState<RpcHealthResult>({
    status: 'down',
    lastError: 'INIT',
  });

  const providerRef = useRef<Eip1193 | null>(null);
  const inFlightRef = useRef(false);
  const lastAdvanceAtRef = useRef<number>(Date.now());
  const lastBlockRef = useRef<bigint | undefined>(undefined);
  const slowStrikeRef = useRef(0);
  const nextEarliestRunAtRef = useRef<number>(0);

  const SLOW_THRESHOLD_MS = 1800;
  const NO_ADVANCE_MS = 4 * 60 * 1000;
  const NO_ADVANCE_STRIKES = 3;
  const noAdvanceStrikesRef = useRef(0);

  const canPoll = () =>
    typeof document === 'undefined' ||
    (!document.hidden && typeof navigator !== 'undefined' && navigator.onLine);

  useEffect(() => {
    let timer: any;
    let stale = false;

    const eip1193FromEthers = (p: any): Eip1193 => ({
      request: (args: { method: string; params?: any[] }) =>
        p.send(args.method, args.params ?? []),
    });

    const getProvider = async (): Promise<Eip1193 | null> => {
      const connected =
        wallets && wallets.length > 0 ? (wallets[0] as any) : null;
      if (!connected) return null;
      if (connected?.getEthereumProvider)
        return connected.getEthereumProvider();
      if (connected?.getEthersProvider) {
        const p = await connected.getEthersProvider();
        return eip1193FromEthers(p);
      }
      return null;
    };

    const run = async () => {
      if (!canPoll()) return;
      if (inFlightRef.current) return;
      const now = Date.now();
      if (now < nextEarliestRunAtRef.current) return;

      inFlightRef.current = true;

      try {
        if (!providerRef.current) providerRef.current = await getProvider();
        if (!providerRef.current?.request) {
          if (!stale) setRes({ status: 'down', lastError: 'NO_PROVIDER' });
          return;
        }

        const r = await checkMetamaskRpcHealth(providerRef.current, {
          expectedChainIdHex,
          timeoutMs: 2500,
          slowThresholdMs: SLOW_THRESHOLD_MS,
        });

        const prevBlock = lastBlockRef.current;
        const latest = r.latestBlock;

        if (latest !== undefined) {
          if (prevBlock === undefined || latest > prevBlock) {
            noAdvanceStrikesRef.current = 0;
            lastBlockRef.current = latest;
            lastAdvanceAtRef.current = now;
          } else {
            noAdvanceStrikesRef.current += 1;
          }
        }

        let next = r;

        if (r.status === 'degraded' && r.lastError !== 'WRONG_CHAIN') {
          slowStrikeRef.current += 1;
          if (slowStrikeRef.current < 2) next = { ...r, status: 'healthy' };
        } else if (r.status === 'healthy') {
          slowStrikeRef.current = 0;
        }

        const noAdvanceMs = now - lastAdvanceAtRef.current;
        const stuck =
          noAdvanceStrikesRef.current >= NO_ADVANCE_STRIKES &&
          noAdvanceMs > NO_ADVANCE_MS;
        if (stuck)
          next = { ...next, status: 'degraded', lastError: 'NO_BLOCK_ADVANCE' };

        if (!stale) setRes(next);

        if (r.status === 'down' && r.lastError === 'RPC_TIMEOUT') {
          nextEarliestRunAtRef.current = Date.now() + 3000;
        } else {
          nextEarliestRunAtRef.current = 0;
        }
      } catch (e: any) {
        if (!stale)
          setRes({ status: 'down', lastError: e?.message || String(e) });
        nextEarliestRunAtRef.current = Date.now() + 3000;
      } finally {
        inFlightRef.current = false;
      }
    };

    run();
    timer = setInterval(run, pollMs);

    const visHandler = () => {
      if (!document.hidden) run();
    };
    const onlineHandler = () => run();

    document.addEventListener('visibilitychange', visHandler);
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', onlineHandler);

    return () => {
      stale = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visHandler);
      window.removeEventListener('online', onlineHandler);
      window.removeEventListener('offline', onlineHandler);
      inFlightRef.current = false;
      providerRef.current = null;
      slowStrikeRef.current = 0;
      noAdvanceStrikesRef.current = 0;
      lastBlockRef.current = undefined;
    };
  }, [wallets, pollMs, expectedChainIdHex]);

  return res;
}
