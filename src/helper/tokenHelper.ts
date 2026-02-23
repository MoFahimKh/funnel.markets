import { TokenDayDataTrending } from '@/types/trendingTokens';
import { formatDistanceToNowStrict } from 'date-fns';
import { ethers } from 'ethers';

export const formatAddressShort = (address: string | undefined, chars = 4): string => {
  if (!address) return 'N/A';
  if (address.length <= chars * 2 + 3) return address;
  return `${address.substring(0, chars)}...${address.substring(address.length - chars)}`;
};

export const formatAddress = (address: string | undefined, chars = 6): string => {
  if (!address) return 'N/A';
  if (address.length <= chars * 2 + 3) return address;
  return `${address.substring(0, chars)}...${address.substring(address.length - chars)}`;
};

export const formatTokenAmount = (
  amountStr: string | undefined,
  decimals: string | number | undefined,
  precision: number = 2,
): string => {
  if (!amountStr || decimals === undefined) return 'N/A';
  try {
    const numDecimals = Number(decimals);
    if (isNaN(numDecimals)) return 'N/A';
    if (amountStr.includes('.')) {
      const val = parseFloat(amountStr.startsWith('-') ? amountStr.substring(1) : amountStr);
      if (isNaN(val)) return 'Error';
      return val.toLocaleString(undefined, {
        minimumFractionDigits: precision,
        maximumFractionDigits: Math.max(precision, 4),
      });
    }
    const amount = BigInt(amountStr.startsWith('-') ? amountStr.substring(1) : amountStr);
    const divisor = BigInt('10') ** BigInt(numDecimals);
    const fullNumber = Number(amount) / Number(divisor);
    return fullNumber.toLocaleString(undefined, {
      minimumFractionDigits: precision,
      maximumFractionDigits: Math.max(precision, 4),
    });
  } catch (e) {
    try {
      const val = parseFloat(amountStr.startsWith('-') ? amountStr.substring(1) : amountStr);
      if (isNaN(val)) return 'Error';
      return val.toLocaleString(undefined, {
        minimumFractionDigits: precision,
        maximumFractionDigits: Math.max(precision, 4),
      });
    } catch (parseError) {
      return 'Error';
    }
  }
};

export const calculatePriceFromSqrtPriceX96 = (sqrtPriceX96: string, decimalsA: number, decimalsB: number): number => {
  const sqrtP = BigInt(sqrtPriceX96);
  const numerator = sqrtP * sqrtP * BigInt(10) ** BigInt(decimalsA);
  const denominator = BigInt(2) ** BigInt(192) * BigInt(10) ** BigInt(decimalsB);
  if (denominator === BigInt(0)) return 0;
  const scaleFactor = BigInt(10) ** BigInt(18);
  return Number((numerator * scaleFactor) / denominator) / Number(scaleFactor);
};

export const formatTokenAmountWithDecimals = (
  amountStr: string | undefined,
  decimals: string | number | undefined,
  precision: number = 2,
): string => {
  if (!amountStr || decimals === undefined) return 'N/A';
  try {
    const numDecimals = Number(decimals);
    if (isNaN(numDecimals)) return 'N/A';

    if (amountStr.includes('.')) {
      // If already a decimal string from subgraph
      const val = parseFloat(amountStr);
      if (isNaN(val)) return 'Error formatting value';
      return val.toLocaleString(undefined, {
        minimumFractionDigits: precision,
        maximumFractionDigits: Math.max(precision, 4),
      });
    }
    // If raw integer string
    const amount = BigInt(amountStr);
    const divisor = BigInt('10') ** BigInt(numDecimals);
    // Perform division with scaling for better precision with floating point numbers
    const scaledNumerator = amount * BigInt(10) ** BigInt(precision + 4); // Scale up for more decimal places initially
    const scaledResult = scaledNumerator / divisor;
    const fullNumber = Number(scaledResult) / 10 ** (precision + 4);

    return fullNumber.toLocaleString(undefined, {
      minimumFractionDigits: precision,
      maximumFractionDigits: Math.max(precision, 4),
    });
  } catch (e) {
    // Fallback for strings that might not be pure integers but also not valid decimals for BigInt
    try {
      const val = parseFloat(amountStr);
      if (isNaN(val)) return 'Error parsing amount';
      // If it was supposed to be adjusted by decimals, this direct parse might be wrong
      // but it's a fallback if BigInt fails.
      // This path should ideally not be hit if `amountStr` is a raw integer string.
      return val.toLocaleString(undefined, {
        minimumFractionDigits: precision,
        maximumFractionDigits: Math.max(precision, 4),
      });
    } catch (finalError) {
      return 'Error';
    }
  }
};

export const formatDecimalString = (amountStr: string | undefined, precision: number = 2): string => {
  if (!amountStr) return 'N/A';
  const num = parseFloat(amountStr);
  if (isNaN(num)) return 'N/A';
  return num.toLocaleString(undefined, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
};

export const formatBigIntToNumber = (valueStr: string | undefined, decimals: number | undefined): number => {
  if (!valueStr || decimals === undefined || valueStr === '0') return 0;
  try {
    const val = BigInt(valueStr);
    if (val === BigInt(0)) return 0;
    const divisor = BigInt(10) ** BigInt(decimals);
    if (divisor === BigInt(0)) return 0;
    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    return Number((val * scaleFactor) / divisor) / Number(scaleFactor);
  } catch (e) {
    const num = parseFloat(valueStr);
    return isNaN(num) ? 0 : num;
  }
};

export const formatBigIntToDecimal = (
  valueStr: string | undefined,
  decimals: number | undefined,
  _precision: number = 2,
): number => {
  if (!valueStr || decimals === undefined) {
    return 0;
  }
  try {
    if (valueStr.includes('.')) {
      const num = parseFloat(valueStr);
      return isNaN(num) ? 0 : num;
    }
    const val = BigInt(valueStr);
    const divisor = BigInt(10) ** BigInt(decimals);
    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    const result = Number((val * scaleFactor) / divisor) / Number(scaleFactor);
    return result;
  } catch (e) {
    const num = parseFloat(valueStr);
    return isNaN(num) ? 0 : num;
  }
};

export const formatAge = (timestampStr: string | undefined): string => {
  if (!timestampStr) return 'N/A';
  const timestamp = parseInt(timestampStr);
  if (isNaN(timestamp)) return 'N/A';
  return formatDistanceToNowStrict(new Date(timestamp * 1000), {
    addSuffix: false,
  })
    .replace('about ', '')
    .replace('minutes', 'M')
    .replace('minute', 'M')
    .replace('hours', 'H')
    .replace('hour', 'H')
    .replace('days', 'D')
    .replace('day', 'D')
    .replace('months', 'Mo')
    .replace('month', 'Mo')
    .replace('years', 'Y')
    .replace('year', 'Y')
    .replace(/\s/g, '');
};

export const formatNumber = (num: number | string | undefined, precision: number = 2, isCurrency = true): string => {
  if (num === undefined || num === null) return 'N/A';
  const number = Number(num);
  if (isNaN(number)) return 'N/A';
  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  };
  if (isCurrency) {
    return '$' + number.toLocaleString(undefined, options);
  }
  return number.toLocaleString(undefined, options);
};

export const formatBigNumberForDisplay = (
  numStr: string | undefined,
  decimals: number = 18,
  displayPrecision: number = 2,
  abbreviate = false,
): string => {
  if (!numStr) return 'N/A';

  let fullNumber: number;

  fullNumber = formatBigIntToNumber(numStr, decimals);
  if (isNaN(fullNumber)) return 'N/A';

  if (abbreviate) {
    if (Math.abs(fullNumber) >= 1_000_000_000) {
      return `${(fullNumber / 1_000_000_000).toFixed(displayPrecision)}B`;
    }
    if (Math.abs(fullNumber) >= 1_000_000) {
      return `${(fullNumber / 1_000_000).toFixed(displayPrecision)}M`;
    }
    if (Math.abs(fullNumber) >= 1_000) {
      return `${(fullNumber / 1_000).toFixed(displayPrecision)}K`;
    }
  }

  const finalPrecision =
    Math.abs(fullNumber) < 1 && Math.abs(fullNumber) > 0 && displayPrecision < 4
      ? Math.max(displayPrecision, 4)
      : displayPrecision;

  return fullNumber.toLocaleString(undefined, {
    minimumFractionDigits: finalPrecision,
    maximumFractionDigits: finalPrecision,
  });
};

export const formatBigIntStrToNumber = (valueStr?: string, decimals?: number): number => {
  if (!valueStr || decimals === undefined) return 0;
  try {
    const val = BigInt(valueStr);
    if (val === BigInt(0)) return 0;
    const divisor = BigInt(10) ** BigInt(decimals);
    if (divisor === BigInt(0)) return 0;
    const scaleFactorLog = 6;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    return Number((val * scaleFactor) / divisor) / Number(scaleFactor);
  } catch {
    const num = parseFloat(valueStr);
    return isNaN(num) ? 0 : num;
  }
};

// Helper function for display formatting, including abbreviation
export const formatNumberDisplay = (
  num: number | undefined,
  precision: number = 2,
  isCurrency: boolean = true,
  abbreviate: boolean = false,
  defaultIfNaN: string = isCurrency ? '$0.00' : '0',
): string => {
  if (num === undefined || num === null || isNaN(num)) {
    return defaultIfNaN;
  }

  let value = num;
  let suffix = '';

  if (abbreviate) {
    if (Math.abs(num) >= 1_000_000_000) {
      value = num / 1_000_000_000;
      suffix = 'B';
    } else if (Math.abs(num) >= 1_000_000) {
      value = num / 1_000_000;
      suffix = 'M';
    } else if (Math.abs(num) >= 1_000) {
      value = num / 1_000;
      suffix = 'K';
    }
  }

  const displayPrecision = abbreviate && suffix ? (value < 10 ? 1 : 0) : precision;

  const numString = value.toLocaleString(undefined, {
    minimumFractionDigits: displayPrecision,
    maximumFractionDigits: displayPrecision,
  });

  return (isCurrency ? '$' : '') + numString + suffix;
};

export const formatDate = (timestampStr: string | undefined): string => {
  if (!timestampStr) return 'N/A';
  const timestamp = parseInt(timestampStr);
  if (isNaN(timestamp) || timestamp === 0) return 'N/A';
  try {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Invalid Date';
  }
};

export const formatNumberCompact = (value: number | string): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatValueWithSuffix = (
  value?: number,
  precision: number = 1,
  isCurrency: boolean = true,
  defaultVal = 'N/A',
): string => {
  if (value === undefined || isNaN(value))
    return isCurrency ? (defaultVal === 'N/A' ? '$N/A' : defaultVal) : defaultVal === 'N/A' ? 'N/A' : defaultVal;
  const absValue = Math.abs(value);
  const sign = isCurrency ? '$' : '';
  if (absValue >= 1_000_000_000_000_000) return `${sign}${(value / 1_000_000_000_000_000).toFixed(precision)}P`;
  if (absValue >= 1_000_000_000_000) return `${sign}${(value / 1_000_000_000_000).toFixed(precision)}T`;
  if (absValue >= 1_000_000_000) return `${sign}${(value / 1_000_000_000).toFixed(precision)}B`;
  if (absValue >= 1_000_000) return `${sign}${(value / 1_000_000).toFixed(precision)}M`;
  if (absValue >= 1_000) return `${sign}${(value / 1_000).toFixed(precision)}K`;
  return `${sign}${value.toFixed(isCurrency ? 2 : precision)}`;
};

export const formatPercentDisplay = (value?: number, defaultVal = 'N/A', precision: number = 1): string => {
  if (value === undefined || isNaN(value)) return defaultVal;
  return `${value > 0 ? '+' : ''}${value.toFixed(precision)}%`;
};

export const calculatePercentageChange = (open?: string, close?: string): number => {
  const openPrice = parseFloat(open || '0');
  const closePrice = parseFloat(close || '0');

  if (isNaN(openPrice) || isNaN(closePrice)) {
    return 0;
  }

  if (openPrice === 0) {
    if (closePrice !== 0) return 0;
    return 0;
  }

  return ((closePrice - openPrice) / openPrice) * 100;
};

export function mergeByLiquidity(a: TokenDayDataTrending[], b: TokenDayDataTrending[]) {
  const best = new Map<string, TokenDayDataTrending>();

  const insert = (row: TokenDayDataTrending) => {
    const id = row.token.id;
    const prev = best.get(id);
    if (!prev) {
      best.set(id, row);
      return;
    }

    const liqPrev = +(prev.token.totalValueLockedUSD ?? '0') || 0;
    const liqNew = +(row.token.totalValueLockedUSD ?? '0') || 0;
    if (liqNew > liqPrev) best.set(id, row);
  };

  a.forEach(insert);
  b.forEach(insert);
  return Array.from(best.values());
}

export function trimToDecimals(value: string, decimals: number): string {
  if (!value) return value;
  return value.indexOf('.') > -1 ? value.substring(0, value.indexOf('.') + decimals + 1) : value;
}

export const formatPercentage = (value: number | string, precision: number = 2): string => {
  const numberValue = parseFloat(String(value));
  if (isNaN(numberValue)) return '0.00%';
  return `${numberValue.toFixed(precision)}%`;
};

export const formatDuration = (secondsStr: string): string => {
  const totalSeconds = parseInt(secondsStr, 10);
  if (isNaN(totalSeconds) || totalSeconds <= 0) return '-';

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor(((totalSeconds % 86400) % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

export const formatDayLabel = (sec: number) => {
  const d = new Date(sec * 1000);
  const now = new Date();
  const opts: Intl.DateTimeFormatOptions =
    d.getFullYear() === now.getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: '2-digit' };
  return d.toLocaleDateString(undefined, opts);
};

const HYPEREVM_CHAIN_ID = 999;
const BSC_CHAIN_ID = 56;

export function toHexChainId(chainId: number) {
  return '0x' + chainId.toString(16);
}

export async function switchPrivyChain(wallet: any, chainId: number) {
  const current = Number(wallet?.chainId ?? 0);
  if (current === chainId) return;

  // Prefer Privy’s method
  if (wallet?.switchChain) {
    await wallet.switchChain(chainId);
    return;
  }

  // Fallback: raw request
  const p = await wallet?.getEthereumProvider?.();
  if (!p?.request) throw new Error('No wallet chain switch available');

  await p.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: toHexChainId(chainId) }],
  });
}

export async function getPrivyProviderOnChain(wallet: any, chainId: number) {
  await switchPrivyChain(wallet, chainId);

  // IMPORTANT: rebuild provider after switch
  const evmProvider = await wallet.getEthereumProvider();
  return new ethers.BrowserProvider(evmProvider);
}

export async function getPrivySignerOnChain(wallet: any, chainId: number) {
  const provider = await getPrivyProviderOnChain(wallet, chainId);
  const signer = await provider.getSigner(ethers.getAddress(wallet.address));
  const signerAddr = (await signer.getAddress()) as `0x${string}`;
  return { provider, signer, signerAddr };
}

export const removePrefix = (address: string) => {
  if (!address) return '';
  const parts = address.split('-');
  const normalized = parts.length === 2 ? parts[1] : address;
  return normalized.toLowerCase();
};

export const ensureChainPrefixed = (address?: string | null, chainId = '999') => {
  if (!address) return '';
  const trimmed = address.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  const hyphenIdx = lower.indexOf('-');

  if (hyphenIdx >= 0) {
    const prefix = lower.slice(0, hyphenIdx);
    const rest = lower.slice(hyphenIdx + 1);
    return rest ? `${prefix}-${rest}` : '';
  }

  return `${chainId}-${lower}`;
};
