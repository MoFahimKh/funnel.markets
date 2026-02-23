import { createPublicClient, defineChain, http, type Chain } from 'viem';
import { addRpcUrlOverrideToChain } from '@privy-io/chains';

export const REGIONAL_RPCS = {
  Global:
    process.env.NEXT_PUBLIC_RPC_GLOBAL || 'https://rpc.hyperliquid.xyz/evm',
  US:
    process.env.NEXT_PUBLIC_RPC_US ||
    process.env.NEXT_PUBLIC_RPC_GLOBAL ||
    'https://rpc.hyperliquid.xyz/evm',
  EU:
    process.env.NEXT_PUBLIC_RPC_EU ||
    process.env.NEXT_PUBLIC_RPC_GLOBAL ||
    'https://rpc.hyperliquid.xyz/evm',
  Asia:
    process.env.NEXT_PUBLIC_RPC_ASIA ||
    process.env.NEXT_PUBLIC_RPC_GLOBAL ||
    'https://rpc.hyperliquid.xyz/evm',
} as const;

export type Region = keyof typeof REGIONAL_RPCS;

const chainCache: Partial<Record<Region, Chain>> = {};

export function getHyperEvmChain(region: Region) {
  if (chainCache[region]) return chainCache[region]!;
  const rpcUrl = REGIONAL_RPCS[region] || REGIONAL_RPCS.Global;

  const base = defineChain({
    id: 999,
    name: 'HyperEVM',
    nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
    rpcUrls: {
      default: { http: [rpcUrl] },
    },
    blockExplorers: {
      default: {
        name: 'HyperEVM Explorer',
        url: 'https://rpc.hyperliquid.xyz/evm',
      },
    },
    contracts: {
      multicall3: {
        address: '0xcA11bde05977b3631167028862bE2a173976CA11',
        blockCreated: 13051,
      },
    },
  });

  const withOverride = addRpcUrlOverrideToChain
    ? addRpcUrlOverrideToChain(base, rpcUrl)
    : base;

  chainCache[region] = withOverride;
  return withOverride;
}

export function makePublicClient(region: Region) {
  const chain = getHyperEvmChain(region);

  const rpcUrl = REGIONAL_RPCS[region] || REGIONAL_RPCS.Global;

  return createPublicClient({
    chain,
    transport: http(rpcUrl),
  });
}
