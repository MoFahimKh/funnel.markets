export type RpcHealthStatus = 'healthy' | 'degraded' | 'down';

export interface RpcHealthResult {
  status: RpcHealthStatus;
  latencyMs?: number;
  lastError?: string;
  chainIdHex?: `0x${string}`;
  latestBlock?: bigint;
  blockAgeSec?: number;
}

export interface RpcHealthOptions {
  timeoutMs?: number;
  slowThresholdMs?: number;
  checkStuckNode?: boolean;
  stuckBlockAgeSec?: number;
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
    timeoutMs = 2500,
    slowThresholdMs = 1800,
    checkStuckNode = true,
    stuckBlockAgeSec = 60,
    expectedChainIdHex = '0x3e7',
  } = opts;

  if (!provider?.request) return { status: 'down', lastError: 'NO_PROVIDER' };

  let chainIdHex: `0x${string}` | undefined;
  try {
    chainIdHex = await withTimeout(
      provider.request({ method: 'eth_chainId' }) as Promise<`0x${string}`>,
      Math.min(1500, timeoutMs),
    );
    if (
      expectedChainIdHex &&
      chainIdHex?.toLowerCase() !== expectedChainIdHex.toLowerCase()
    ) {
      return { status: 'down', lastError: 'WRONG_CHAIN', chainIdHex };
    }
  } catch (e: any) {
    return { status: 'down', lastError: e?.message || 'CHAIN_ID_FAILED' };
  }

  async function pingOnce(): Promise<number> {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    await withTimeout(
      //@ts-expect-error : TypeScript doesn't like generic params
      provider.request({ method: 'eth_blockNumber' }),
      timeoutMs,
    );
    const t1 = (typeof performance !== 'undefined' ? performance : Date).now();
    return Math.round(t1 - t0);
  }

  let latencies: number[] = [];
  try {
    latencies = await Promise.all([pingOnce(), pingOnce(), pingOnce()]);
  } catch (e: any) {
    return { status: 'down', lastError: e?.message || 'RPC_TIMEOUT' };
  }
  const latencyMs = latencies.sort((a, b) => a - b)[1];

  let latestBlock: bigint | undefined;
  let blockAgeSec: number | undefined;
  try {
    const blockHex = await withTimeout(
      provider.request({ method: 'eth_blockNumber' }) as Promise<`0x${string}`>,
      Math.min(timeoutMs, 2000),
    );
    latestBlock = BigInt(blockHex);

    if (checkStuckNode) {
      try {
        const blk = (await withTimeout(
          provider.request({
            method: 'eth_getBlockByNumber',
            params: ['latest', false],
          }),
          Math.min(timeoutMs, 1500),
        )) as { timestamp?: `0x${string}` } | null;

        const tsHex = blk?.timestamp;
        if (tsHex) {
          const blockTs = Number(BigInt(tsHex));
          const nowSec = Math.floor(Date.now() / 1000);
          blockAgeSec = Math.max(0, nowSec - blockTs);
        }
      } catch {
      }
    }
  } catch {
  }

  const isSlow = latencyMs > slowThresholdMs;
  const isStuck = typeof blockAgeSec === 'number' && blockAgeSec > stuckBlockAgeSec;

  if (isStuck) {
    return { status: 'degraded', latencyMs, chainIdHex, latestBlock, blockAgeSec, lastError: 'BLOCK_STUCK' };
  }

  return {
    status: isSlow ? 'degraded' : 'healthy',
    latencyMs,
    chainIdHex,
    latestBlock,
    blockAgeSec,
  };
}

