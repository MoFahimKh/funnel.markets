import { ethers } from 'ethers';
export interface ReverseResult {
  name: string | null;
  avatar?: string | null;
}

export type HLPair = { address: string; primaryName: string | null };

export async function reverseResolveHLName(
  address: string,
): Promise<{ name: string | null; avatar?: string | null } | null> {
  if (!address) return null;
  const url = `/api/hlname?address=${encodeURIComponent(address)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as ReverseResult;
  return { name: data?.name ?? null, avatar: data?.avatar ?? null };
}

export async function getPrimaryHLNames(
  addresses: string[],
): Promise<HLPair[]> {
  if (addresses.length === 0) return [];

  try {
    const checksummedAddresses = addresses.map((addr) =>
      ethers.getAddress(addr.toLowerCase()),
    );

    const r = await fetch('/api/hlname/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addresses: checksummedAddresses }),
    });

    if (!r.ok) {
      const errorData = await r.json().catch(() => ({}));
      throw new Error(
        `Bulk HL API Error ${r.status}: ${
          errorData.error || 'Failed to fetch'
        }`,
      );
    }
    const data = (await r.json()) as { results: HLPair[] };
    return data.results;
  } catch (error) {
    console.error('Error checksumming addresses or fetching names:', error);
    return [];
  }
}
