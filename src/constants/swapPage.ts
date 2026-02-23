export const WHYPE_ADDRESS = '0x5555555555555555555555555555555555555555' as const;
export const KHYPE_ADDRESS = '0xfD739d4e423301CE9385c1fb8850539D657C296D' as const;
export const TOKABU_ADDRESS = '0xa35a81d33eBAb7bf34833A206B87a46F543f9f7a' as const;

export const SwapPageConstants = {
  HYPE_NATIVE_ID: 'native' as const,
  UNIVERSAL_ROUTER: '0xb9D15780A0D52466cd1782f949df7FADd6276e8a',
  UNIVERSAL_ROUTER_ABI: [
    'function execute(bytes commands, bytes[] inputs, uint256 deadline) payable',
    'function WETH9() view returns (address)',
  ] as const,
  CMD: {
    V3_SWAP_EXACT_IN: 0x00,
    PAY_PORTION: 0x06,
    WRAP_ETH: 0x0b,
    UNWRAP_WETH: 0x0c,
  } as const,
  QUOTER_V2: '0x60632e5d3F189C896d8731D4a409275be397C07A' as const,
  FACTORY: '0xCd7794f7eDa916216c204439060Df37CFEcA4f00' as const,
  SWAP_ROUTER: '0xA830A95a3dE6D46E02748F316F05aa0a4595Fef0' as const,
  LIQUID_SWAP_ROUTER: '0x744489ee3d540777a66f2cf297479745e0852f7a' as const,
  USER_SLIPPAGE_BPS: 50 as const,

  TOKABU_KHYPE_FEE: 4000 as const,

  FEE_TO: '0xBB9b81350c0D55C8943890c3FCA6D0496e5de46a' as const,
  AFFILIATE_FEE_BPS: 1 as const,

  PERMIT2: '0x0aaB8348A3c0633e5e2a109585839454B6b41E30' as const,
  PERMIT2_ABI: [
    'function allowance(address owner,address token,address spender) view returns (uint160 amount,uint48 expiration,uint48 nonce)',
    'function approve(address token,address spender,uint160 amount,uint48 expiration)',
  ],

  UNISWAP_V3_ROUTER02_ABI: [
    'function WETH9() view returns (address)',
    'function exactInputSingle((address tokenIn,address tokenOut,uint24 fee,address recipient,uint256 amountIn,uint256 amountOutMinimum,uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)',
    'function unwrapWETH9(uint256 amountMinimum,address recipient)',
  ],

  QUOTER_ABI: [
    'function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96) params) view returns (uint256 amountOut,uint160,uint32,uint256)',
  ],

  FACTORY_ABI: ['function getPool(address,address,uint24) view returns (address)'],
  POOL_ABI: ['function slot0() view returns (uint160 sqrtPriceX96,int24,int24,int24,int24,int24,uint8,bool)'],

  ERC20_ABI: [
    'function balanceOf(address) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function allowance(address owner, address spender) view returns (uint256)',
    'function approve(address spender, uint256 value) returns (bool)',
  ],
  WETH_ABI: [
    'function deposit() payable',
    'function withdraw(uint256)',
    'function balanceOf(address) view returns (uint256)',
  ],

  ERC20_MIN: [
    'function allowance(address owner, address spender) view returns (uint256)',
    'function approve(address spender, uint256) returns (bool)',
  ],

  PERMIT2_IFACE: [
    'function allowance(address owner,address token,address spender) view returns (uint160 amount,uint48 expiration,uint48 nonce)',
    'function approve(address token,address spender,uint160 amount,uint48 expiration)',
  ],
};

export const QUOTE_API = '/api/quote';
export const LIQUID_SWAP_ROUTE_API = '/api/liquidSwap/getSwapRoute';
export const LIQUID_SWAP_TOKENS_API = '/api/liquidSwap/getTokens';
export const LIQUID_SWAP_TOKENS_BALANCES_API = '/api/liquidSwap/getTokenBalances';
export const LIQUID_SWAP_POOLS_API = '/api/liquidSwap/getPools';
