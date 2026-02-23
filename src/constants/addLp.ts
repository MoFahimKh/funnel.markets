import { ethers } from 'ethers';

export const V3_FACTORY = '0xCd7794f7eDa916216c204439060Df37CFEcA4f00';
export const POSITION_MANAGER = '0xA6Bee4100Ba2FFD9e202f77fa499A10650583f66';
export const POSITION_MANAGER_NEW = '0x960f2FAc947C0472Fae03e7B7882cE06CfaC5C5c';

export const ERC20_ABI = [
  'function approve(address spender, uint256 value) external returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address) view returns (uint256)',
  'function symbol() view returns (string)',
];

export const NPM_ABI = [
  'function mint((address token0,address token1,uint24 fee,int24 tickLower,int24 tickUpper,uint256 amount0Desired,uint256 amount1Desired,uint256 amount0Min,uint256 amount1Min,address recipient,uint256 deadline)) returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function createAndInitializePoolIfNecessary(address token0,address token1,uint24 fee,uint160 sqrtPriceX96) returns (address pool)',
];

export const POOL_ABI = [
  'function slot0() view returns (uint160 sqrtPriceX96,int24 tick,uint16 observationIndex,uint16 observationCardinality,uint16 observationCardinalityNext,uint8 feeProtocol,bool unlocked)',
  'function tickSpacing() view returns (int24)',
];

export const MIN_TICK = -887272;
export const MAX_TICK = 887272;

export function formatK(n: number) {
  return n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}K`
      : n.toFixed(2);
}

export function alignToSpacing(
  v: number,
  spacing: number,
  mode: 'floor' | 'ceil',
) {
  return mode === 'floor'
    ? Math.floor(v / spacing) * spacing
    : Math.ceil(v / spacing) * spacing;
}

export function toPercentFromBips(bips: number) {
  return (bips / 10_000).toFixed(2);
}

export function prettyUnits(raw: bigint, decimals: number, maxDp = 6) {
  try {
    const s = ethers.formatUnits(raw, decimals);
    const [i, d = ''] = s.split('.');
    if (!d) return i;
    const trimmed = d.slice(0, maxDp).replace(/0+$/, '');
    return trimmed ? `${i}.${trimmed}` : i;
  } catch {
    return '0';
  }
}
