import { parseAbi, getAddress, type Address } from 'viem';
import { getRegionalClient } from '@/components/profile/profileSummary.component';

const HYPE_RESOLVER_ADDRESS = '0x4d5e4ed4d5e4a160fa136853597cdc2ebbe66494';

const HYPE_RESOLVER_ABI = parseAbi([
  'function getName(address address_) public view returns (string memory)',
]);

type BulkOpts = {
  chunkSize?: number;
};

export async function getHypeNameForAddress(
  address: string,
): Promise<string | null> {
  try {
    const client = getRegionalClient();
    const checksumAddress = getAddress(address);

    const name = await client.readContract({
      address: HYPE_RESOLVER_ADDRESS,
      abi: HYPE_RESOLVER_ABI,
      functionName: 'getName',
      args: [checksumAddress],
    });

    if (!name) {
      return null;
    }

    return name;
  } catch (error) {
    console.error(`Error fetching .hype name for ${address}:`, error);
    return null;
  }
}

export async function getHypeNamesForAddresses(
  addresses: string[],
  opts: BulkOpts = {},
): Promise<Record<string, string | null>> {
  const client = getRegionalClient();
  const chunkSize = Math.max(1, opts.chunkSize ?? 100);

  const uniq: Address[] = Array.from(
    new Set(
      addresses
        .filter(Boolean)
        .map((a) => {
          try {
            return getAddress(a);
          } catch {
            return null;
          }
        })
        .filter((a): a is Address => Boolean(a)),
    ),
  );

  const out: Record<string, string | null> = {};
  if (uniq.length === 0) return out;

  const groups: Address[][] = uniq.reduce<Address[][]>((acc, addr, i) => {
    if (i % chunkSize === 0) acc.push([addr]);
    else acc[acc.length - 1].push(addr);
    return acc;
  }, []);

  for (const g of groups) {
    const contracts = g.map((addr) => ({
      address: HYPE_RESOLVER_ADDRESS as Address,
      abi: HYPE_RESOLVER_ABI,
      functionName: 'getName' as const,
      args: [addr] as const,
    }));

    try {
      const res = await client.multicall({ contracts, allowFailure: true });

      res.forEach((r, i) => {
        const addr = g[i];
        if (r.status === 'success') {
          const name = (r.result as string) ?? '';
          out[addr] = name && name.trim() ? name.trim() : null;
        } else {
          out[addr] = null;
        }
      });
    } catch (e) {
      const reads = await Promise.allSettled(
        g.map((addr) =>
          client.readContract({
            address: HYPE_RESOLVER_ADDRESS as Address,
            abi: HYPE_RESOLVER_ABI,
            functionName: 'getName',
            args: [addr],
          }),
        ),
      );

      reads.forEach((p, i) => {
        const addr = g[i];
        if (p.status === 'fulfilled') {
          const name = String(p.value ?? '').trim();
          out[addr] = name ? name : null;
        } else {
          out[addr] = null;
        }
      });
    }
  }

  return out;
}
