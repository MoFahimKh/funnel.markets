import { BATCH_DAILY_DATA_QUERY, POOLS_FOR_BATCH_TOKENS_QUERY } from '@/app/graphql/discoverPage.queries';

export async function fetchBatchHip1Progress(
  tokenAddresses: string[],
  targetUSD: number = 1000000,
): Promise<Record<string, number>> {
  const url = process.env.NEXT_PUBLIC_ENVIO_NEW_URL ?? '';
  if (!url) {
    console.error('No subgraph URLs configured');
    return {};
  }

  const tokens = tokenAddresses.map((t) => t.toLowerCase());
  const results: Record<string, number> = {};

  const BATCH_SIZE = 50;
  const tokenChunks = [];
  for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
    tokenChunks.push(tokens.slice(i, i + BATCH_SIZE));
  }

  const headers = { 'Content-Type': 'application/json' };

  for (const chunkTokens of tokenChunks) {
    try {
      const poolRes = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: POOLS_FOR_BATCH_TOKENS_QUERY,
          variables: { tokens: chunkTokens },
        }),
      }).then((r) => r.json());

      if (poolRes.errors) {
        console.error('Pool batch fetch error', poolRes.errors);
        continue;
      }

      const pools = poolRes?.data?.Pool || [];
      if (pools.length === 0) continue;

      const tokenToPoolsMap: Record<string, string[]> = {};
      const uniquePoolIds = new Set<string>();

      pools.forEach((p: any) => {
        const pid = p.id.toLowerCase();
        uniquePoolIds.add(pid);

        const t0 = p.token0.id.toLowerCase();
        const t1 = p.token1.id.toLowerCase();

        if (chunkTokens.includes(t0)) {
          if (!tokenToPoolsMap[t0]) tokenToPoolsMap[t0] = [];
          tokenToPoolsMap[t0].push(pid);
        }
        if (chunkTokens.includes(t1)) {
          if (!tokenToPoolsMap[t1]) tokenToPoolsMap[t1] = [];
          tokenToPoolsMap[t1].push(pid);
        }
      });

      const allPoolIds = Array.from(uniquePoolIds);

      const dailyRes = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: BATCH_DAILY_DATA_QUERY,
          variables: { pools: allPoolIds },
        }),
      }).then((r) => r.json());

      if (dailyRes.errors) {
        console.error('Daily data batch fetch error', dailyRes.errors);
        continue;
      }

      const dailyRows = dailyRes?.data?.FunnelVaultDailyData || [];

      const poolTotalMap: Record<string, number> = {};

      dailyRows.forEach((row: any) => {
        const pid = row.pool.id.toLowerCase();
        const val = parseFloat(row.totalAddToPoolHIPAmountUSD || '0');
        poolTotalMap[pid] = (poolTotalMap[pid] || 0) + (Number.isFinite(val) ? val : 0);
      });

      chunkTokens.forEach((tokenAddr) => {
        const relevantPools = tokenToPoolsMap[tokenAddr] || [];

        const totalWarChestUSD = relevantPools.reduce((sum, pid) => {
          return sum + (poolTotalMap[pid] || 0);
        }, 0);

        const progressPercent = targetUSD > 0 ? (totalWarChestUSD / targetUSD) * 100 : 0;
        results[tokenAddr] = progressPercent;
      });
    } catch (e) {
      console.error('Batch processing failed', e);
    }
  }

  return results;
}

export async function fetchHip1Progress(tokenAddress: string, targetUSD: number): Promise<number> {
  const res = await fetchBatchHip1Progress([tokenAddress], targetUSD);
  return res[tokenAddress.toLowerCase()] || 0;
}
