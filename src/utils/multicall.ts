import { parseAbi, Address } from 'viem';
import { HYPE_TOKEN_ADDRESS } from '@/constants/constants';
import { getRegionalClient } from '@/components/profile/profileSummary.component';

const ERC20_ABI_PARSED = parseAbi([
  'function balanceOf(address) view returns (uint256)',
]);

const MULTICALL3_ABI_PARSED = parseAbi([
  'function getEthBalance(address addr) view returns (uint256 balance)',
]);

export async function fetchErc20BalancesMulticall(
  addresses: string[],
  tokenAddress: Address = HYPE_TOKEN_ADDRESS as Address,
): Promise<Record<string, string>> {
  if (!addresses.length) return {};
  const client = getRegionalClient();

  const calls = addresses.map((address) => ({
    address: tokenAddress,
    abi: ERC20_ABI_PARSED,
    functionName: 'balanceOf',
    args: [address as Address],
  }));

  const results = await client.multicall({ contracts: calls });

  const balances: Record<string, string> = {};
  results.forEach((result, i) => {
    if (result.status === 'success') {
      balances[addresses[i]] = result.result?.toString() ?? '0';
    } else {
      balances[addresses[i]] = '0';
    }
  });
  return balances;
}

export async function fetchNativeHypeBalances(
  addresses: string[],
): Promise<Record<string, string>> {
  if (!addresses.length) return {};

  try {
    const client = getRegionalClient();
    //@ts-expect-error : type exists
    const multicallAddress = client.chain?.contracts?.multicall3?.address;

    if (!multicallAddress) {
      throw new Error(
        'Multicall3 contract address not configured on the chain',
      );
    }

    const balancePromises = addresses.map(async (address) => {
      try {
        const balance = await client.readContract({
          address: multicallAddress,
          abi: MULTICALL3_ABI_PARSED,
          functionName: 'getEthBalance',
          args: [address as Address],
        });
        return { address, balance: balance.toString() };
      } catch (error) {
        console.error(
          `Error fetching balance for ${address} via multicall:`,
          error,
        );
        return { address, balance: '0' };
      }
    });

    const results = await Promise.all(balancePromises);

    const balances: Record<string, string> = {};
    results.forEach(({ address, balance }) => {
      balances[address] = balance;
    });

    return balances;
  } catch (error) {
    console.error('Error fetching native HYPE balances via multicall:', error);

    const balances: Record<string, string> = {};
    addresses.forEach((address) => {
      balances[address] = '0';
    });
    return balances;
  }
}
