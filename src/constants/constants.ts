import { ethers } from 'ethers';

export const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
export const RPC_URL_HYPEREVM = process.env.RPC_URL_HYPEREVM;

export const CHAIN_ID_HYPEREVM = '999'; // HyperEVM chain ID

export const DYNAMIC_AUTH_TOKEN = process.env.DYNAMIC_AUTH_TOKEN;
export const DYNAMIC_ENV_ID = process.env.DYNAMIC_ENV_ID;
export const ERC20_BUBBLE_MAPS_SUBGRAPH = process.env.ERC20_BUBBLE_MAPS_SUBGRAPH;

export const UNISWAP_V3_SWAP_ROUTER_ADDRESS_HYPEREVM = '0x4E2960a8cd19B467b82d26D83fAcb0fAE26b094D';
export const UNISWAP_V3_QUOTER_ADDRESS_HYPEREVM = '0x03A918028f22D9E1473B7959C927AD7425A45C7C';
export const UNISWAP_V2_ROUTER_ADDRESS = '0xb4a9C4e6Ea8E2191d2FA5B380452a634Fb21240A';
// HBNB IOFT on HyperEVM
export const HBNB_HYPEREVM_ADDRESS = '0x99603F5Cb890faca5CC5495CcC74391cdffA28bC' as const;

export const HYPEREVM_RPC = 'https://rpc.hyperliquid.xyz/evm';

export const HYPERSWAP_V3_SUBGRAPH = process.env.HYPERSWAP_V3_SUBGRAPH;
export const HYPERSWAP_V2_SUBGRAPH = process.env.HYPERSWAP_V2_SUBGRAPH;

export const KITTENSWAP_SWAPPER_ADDRESS = '0x57B509AFE4a3996573f794Bb056738Ee1cd4200A';
export const FUNDEX_SWAPPER_ADDRESS_NEW = '0xA830A95a3dE6D46E02748F316F05aa0a4595Fef0';
export const FUNDEX_SWAPPER_ADDRESS = '0xF56230555791e396D63f31EBAEE4850E7Ddac26A'; // Needed to change
export const FUNNEL_ROUTER_ADDRESS = '0x57B509AFE4a3996573f794Bb056738Ee1cd4200A';
export const PROJECTX_SWAPX_ROUTER = '0x5D3ef6E536D5d0a5D40A097b151054a011577e81';
export const KITTENSWAP_V2_ROUTER_ADDRESS = '0xD6EeFfbDAF6503Ad6539CF8f337D79BEbbd40802';
export const KITTENSWAP_V2_FACTORY_ADDRESS = '0xDa12F450580A4cc485C3b501BAB7b0B3cbc3B31B';

export const HYPERSWAP_SWAPX_ROUTER = '0x1B85d3ADbE082BBbb53Da4eC97b4A1bAdEd61252';
export const UNISWAP_V2_FACTORY_ADDRESS = '0x724412C00059bf7d6ee7d4a1d0D5cd4de3ea1C48';

export const USDC_ON_HYPEREVM_ADDRESS = '0xd9CBEC81df392A88AEff575E962d149d57F4d6bc';

export const PLATFORM_FEE = 0.05; // 0.05%

export const HYPE_TOKEN_ADDRESS = '999-0x5555555555555555555555555555555555555555';
export const HYPE_ADDRESS = '0x2222222222222222222222222222222222222222';
export const HYPE_NAME_RESOLVER_ADDRESS = '0x4d5e4ed4d5e4a160fa136853597cdc2ebbe66494';

export const TOKABU_EVM = '999-0xa35a81d33ebab7bf34833a206b87a46f543f9f7a';

export const ERC20_ABI = [
  // Read-Only Functions
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',

  // Authenticated Functions
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint amount) returns (bool)',

  // Events
  'event Transfer(address indexed from, address indexed to, uint amount)',
  'event Approval(address indexed owner, address indexed spender, uint amount)',
];

export const WETH_ABI = [
  'function withdraw(uint256 amount) public',
  'function balanceOf(address owner) view returns (uint256)',
];

export const DATABASE_URL = process.env.DATABASE_URL!;

export const LOGIN_INTENT_KEY = 'loginIntent';
export const SPECIAL_HYPERSWAP_TOKENS = new Set([
  '0x7dcffcb06b40344eeced2d1cbf096b299fe4b405',
  '0x1bee6762f0b522c606dc2ffb106c0bb391b2e309',
  '0xffaa4a3d97fe9107cef8a3f48c069f577ff76cc1',
  '0x1ecd15865d7f8019d546f76d095d9c93cc34edfa',
  '0x738dd55c272b0b686382f62dd4a590056839f4f6',
]);

// === HyperCore testnet (no EVM RPC; use REST API) ===
export const HYPERCORE_TESTNET_API = 'https://api.hyperliquid.xyz';
export const HYPERCORE_BRIDGE_ADDRESS = '0x200000000000000000000000000000000000017d' as const;

// You gave these:
export const ASDAS_HYPERCORE = '0xbd6af8c18f3e56d2da95a3c81d18e814' as const;
export const ASDAS_HYPEREVM = '0x4b0d60b5cb0cd733cdd3090fcc8652f3760c7e51' as const;
export const HYPEREVM_TESTNET_RPC = 'https://rpc.hyperliquid-testnet.xyz/evm';
export const HYPEREVM_TESTNET_EID = 40362; // you confirmed

//Testnet variables for now

// === Testnet bridge config (Base Sepolia -> HyperCore testnet) ===
export const IS_TESTNET_BRIDGE = true;

// These can come from NEXT_PUBLIC_* envs or be hardcoded for now.
export const BASE_SEP_ADAPTER: `0x${string}` =
  (process.env.NEXT_PUBLIC_BASE_SEP_ADAPTER_ADDRESS as `0x${string}`) ?? '0x7a86609c89EC222F1973D2C40d8CC14F54Ce253d';

export const BASE_SEP_EID: number = Number(process.env.NEXT_PUBLIC_BASE_SEP_CHAIN_ID || '40245');

export const HYPERCORE_TESTNET_EID: number = Number(process.env.NEXT_PUBLIC_HYPE_TESTNET_CHAIN_ID || '40362');

export const HYPERCORE_TESTNET_COMPOSER: `0x${string}` = '0x3D42a307c96D05daD2668Ca0B2B2F6FA7c6B104d';

export function getFeeTier(isKittenswap: boolean, tokenId: string | undefined | null): 100 | 500 | 2000 {
  if (!isKittenswap) {
    throw new Error('getFeeTier should only be used for KittenSwap pools');
  }

  const KITTENSWAP_500_TOKENS = new Set([
    '0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb',
    '0x02c6a2fa58cc01a18b8d9e00ea48d65e4df26c70',
  ]);

  const normalizedToken = tokenId?.toLowerCase();

  if (normalizedToken && KITTENSWAP_500_TOKENS.has(normalizedToken)) {
    return 500;
  }

  return 2000;
}
const POOL_ABI = ['function fee() external view returns (uint24)'];

export const getFeeTierFromPool = async (poolAddress: string, provider: ethers.Provider): Promise<number> => {
  if (!poolAddress || !ethers.isAddress(poolAddress)) {
    throw new Error('Invalid pool address');
  }

  const poolContract = new ethers.Contract(poolAddress, POOL_ABI, provider);
  const feeTier: number = await poolContract.fee();
  return feeTier;
};

export const COLORS = {
  GREEN: '#00C220',
  RED: '#FF0000',
  YELLOW: '#FEE440',
  ORANGE: '#FF5C00',
  WHITE: '#FFFFFF',
  GRAY: '#6B7280',
  SHIMMER: '#808080',
};

export const RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=1f207793-2938-4dfd-b172-697b314a4197';

export const SOLANA_EID = 30168; // Solana mainnet
export const HYPER_EVM_EID = 30367; // Hyperliquid / HyperEVM mainnet

export const OFT_ADAPTERS = {
  TOKABU: {
    programId: 'D83c6K6GEBcy45Sziu8AxArAqw6uLptWdwL8Rarvi77m',
    oftstore: 'EwwKdxD2EV5j6nqYWUtXRfgdMpT6RWoxG4sJjoq98TyJ',
  },
} as const;

export const LZ_ENDPOINT_PROGRAM_ID = '76y77prsiCMvXMjuoZ5VRrhG5qYBrUMYTE5WgHqgjEn6';

export const HYPER_EVM_TOKABU = '0xa35a81d33eBAb7bf34833A206B87a46F543f9f7a' as const;

export const VAULT_ADDRESS = '0x87a12bc68a45da054fcd8df2c68517dae28641fc' as `0x${string}`;
export const VAULT_ABI = [
  {
    type: 'function',
    name: 'depositNative',
    stateMutability: 'payable',
    inputs: [
      { name: 'wad', type: 'uint256' },
      { name: 'payingPool', type: 'address' },
      { name: 'isBurn', type: 'bool' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'poolInfo',
    stateMutability: 'view',
    inputs: [{ name: 'pool', type: 'address' }],
    outputs: [
      { name: 'burnToken', type: 'address' },
      { name: 'claimer', type: 'address' },
      { name: 'migrated', type: 'bool' },
    ],
  },
  {
    type: 'function',
    name: 'donateToPool',
    stateMutability: 'payable',
    inputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'token', type: 'address' },
      { name: 'pool', type: 'address' },
    ],
    outputs: [],
  },
] as const;

// === PROD / MAINNET ===

// This flag is what your code currently *calls* "testnet bridge".
// Rename if you want, but semantically: true => "use HyperCore composer flow (no Solana)"
export const IS_HYPERCORE_BRIDGE = true;

// HyperCore mainnet REST API base
export const HYPERCORE_API = 'https://api.hyperliquid.xyz'; // mainnet :contentReference[oaicite:0]{index=0}

// LayerZero Scan API base (mainnet)
export const LZ_SCAN_API_BASE = 'https://scan.layerzero-api.com/v1'; // :contentReference[oaicite:1]{index=1}

// BSC mainnet chain + LayerZero eid
export const BSC_CHAIN_ID = 56;
export const BSC_EID = 30102; // :contentReference[oaicite:2]{index=2}

// --- Your new PROD addresses ---
export const HBNB_COMPOSER: `0x${string}` = '0x19d0361FAf74FB2a5f793d06Ced9d894Ce215f09';
export const BSC_ADAPTER: `0x${string}` = '0xa35a81d33eBAb7bf34833A206B87a46F543f9f7a';
export const HYPEREVM_OFT_HBNB: `0x${string}` = '0x99603F5Cb890faca5CC5495CcC74391cdffA28bC';

// BSC RPC (pick any strong one you like)
export const BSC_RPC = 'https://bsc-dataseed.binance.org';

// Tokens (UI)
export const TOKEN_WBNB_SYMBOL = 'WBNB';
export const TOKEN_HBNB_SYMBOL = 'HBNB';

export const FUNNEL_FACTORY = '0x881a87925d80fbed9618873d7e2dd34cb9006595'.toLowerCase();

export const FACTORY_TO_SOURCE: Record<string, string> = {
  [FUNNEL_FACTORY]: 'fundexv3hip1',
  '0xb1c0fa0b789320044a6f623cfe5ebda9562602e3': 'hyperswap',
  '0xff7b3e8c00e57ea31477c32a5b52a58eea47b072': 'project',
};
