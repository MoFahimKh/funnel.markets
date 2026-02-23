import { funnelClient } from '@/lib/apolloClient';
import { groupAndProcessPools } from '@/utils/pool-processing';
import { gql } from '@apollo/client';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const revalidate = 100;

const GET_ALL_V3_POOLS_ENVIO = gql`
  query GetAllPoolsEnvio($limit: Int!, $offset: Int!) {
    Pool(
      limit: $limit
      offset: $offset
      order_by: { totalValueLockedUSD: desc }
      where: {
        factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" }
        id: { _neq: "999-0x57f75953cb3af317c9a465d01065d72346263821" }
      }
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      poolHourData(limit: 48, order_by: { periodStartUnix: desc }) {
        periodStartUnix
        volumeUSD
        feesUSD
        tvlUSD
      }
    }
  }
`;

type SubgraphClient = typeof funnelClient;

function enrichPoolWithRolling24h(p: any) {
  const hours: any[] = Array.isArray(p.poolHourData) ? p.poolHourData : [];

  // Get the cutoff for 24 hours ago
  const now = Math.floor(Date.now() / 1000);
  const oneDayAgo = now - 86400;

  // Filter for records that actually happened in the last 24h
  const last24 = hours.filter((h) => Number(h?.periodStartUnix) >= oneDayAgo);

  const vol24h = last24.reduce((s, h) => s + Number(h?.volumeUSD || 0), 0);
  const feeRate = Number(p?.feeTier || 0) / 1_000_000;

  const fees24h = last24.reduce((s, h) => {
    const f = Number(h?.feesUSD);
    // If feesUSD isn't provided by the indexer, derive it from volume * feeTier
    return s + (Number.isFinite(f) && f > 0 ? f : Number(h?.volumeUSD || 0) * feeRate);
  }, 0);

  // Use the TVL from the most recent hour record, or fallback to pool's total TVL
  const tvlLatest = Number(hours[0]?.tvlUSD || 0) || Number(p?.totalValueLockedUSD || 0);
  const apr = tvlLatest > 0 ? (fees24h / tvlLatest) * 365 : 0;

  return {
    ...p,
    volumeUSD_24h: vol24h,
    feesUSD_24h: fees24h,
    apr_24h: apr,
    volumeUSD: vol24h,
    apr: apr,
  };
}
async function fetchAllPoolsFor(client: SubgraphClient) {
  let allPools: any[] = [];
  let offset = 0;
  const limit = 1000;
  let hasMore = true;

  while (hasMore) {
    const response = await client.query({
      query: GET_ALL_V3_POOLS_ENVIO,
      variables: { limit, offset },
      fetchPolicy: 'no-cache',
    });

    const raw = (response.data?.Pool ?? []) as any[];
    if (raw.length === 0) break;

    const enriched = raw.map(enrichPoolWithRolling24h);
    allPools = allPools.concat(enriched);

    hasMore = raw.length === limit;
    if (hasMore) offset += limit;
  }

  return allPools;
}

export async function GET() {
  try {
    const pools = await fetchAllPoolsFor(funnelClient);

    const grouped = (groupAndProcessPools(pools) || []).map((g: any) => ({
      ...g,
      src: 'main' as const,
      pools: (g.pools || []).map((p: any) => ({ ...p, src: 'main' as const })),
    }));

    return NextResponse.json(grouped);
  } catch (error: any) {
    console.error('ENVIO FETCH ERROR:', error?.message);
    return NextResponse.json({ error: 'Failed to load pool data', details: error?.message }, { status: 500 });
  }
}
