const SUB: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

function stripZeros(n: number, precision: number | null): string {
  return parseFloat(n.toFixed(precision ?? 4)).toString();
}

function stripZerosTruncate(n: number, precision: number | null): string {
  const p = precision ?? 4;
  const factor = Math.pow(10, p);
  const truncated = Math.trunc(n * factor) / factor;
  return truncated.toString();
}

export function formatTokenValue(
  value: number | null | undefined,
  defaultVal: string | null = null,
  precision: number | null = 2,
  subScriptPrecision: number | null = 3,
  gap: boolean = false,
  exact: boolean = false,
): string | null {
  if (value == null || isNaN(value)) {
    return defaultVal ? defaultVal : null;
  }

  const absValue = Math.abs(value);

  if (absValue >= 1_000_000_000) {
    const n = absValue / 1_000_000_000;
    return exact
      ? stripZerosTruncate(n, precision) + (gap ? ' ' : '') + 'B'
      : stripZeros(n, precision) + (gap ? ' ' : '') + 'B';
  }

  if (absValue >= 1_000_000) {
    const n = absValue / 1_000_000;
    return exact
      ? stripZerosTruncate(n, precision) + (gap ? ' ' : '') + 'M'
      : stripZeros(n, precision) + (gap ? ' ' : '') + 'M';
  }

  if (absValue >= 1_000) {
    const n = absValue / 1_000;
    return exact
      ? stripZerosTruncate(n, precision) + (gap ? ' ' : '') + 'K'
      : stripZeros(n, precision) + (gap ? ' ' : '') + 'K';
  }

  if (absValue > 0 && absValue < 0.01) {
    const sci = absValue.toExponential();
    const m = sci.match(/^([\d.]*)e-([0-9]+)$/);
    if (m) {
      const coeff = m[1].replace('.', '');
      const exp = parseInt(m[2], 10);
      const zeros = exp - 1;

      if (zeros > (subScriptPrecision ?? 3)) {
        const sub = zeros
          .toString()
          .split('')
          .map((d) => SUB[d])
          .join('');
        const firstSig = coeff.charAt(0);
        return `0.0${sub}${firstSig}`;
      }
    }
    return exact ? stripZerosTruncate(absValue, precision) : stripZeros(absValue, precision);
  }

  if (absValue % 1 === 0) {
    return absValue.toString();
  }

  return exact ? stripZerosTruncate(absValue, precision) : stripZeros(absValue, precision);
}

export const formatPriceWithSubscript = (value: any, defaultVal: string | null = 'N/A') => {
  if (value == null || isNaN(value) || value === 0) {
    return defaultVal;
  }

  const absValue = Math.abs(value);

  if (absValue > 0 && absValue < 0.0001) {
    const sci = absValue.toExponential();
    const match = sci.match(/^([\d.]+)e-([0-9]+)$/);
    if (match) {
      const coeffStr = match[1].replace('.', '');
      const exponent = parseInt(match[2], 10);
      const zeros = exponent - 1;

      const sub = zeros
        .toString()
        .split('')
        .map((d) => SUB[d])
        .join('');
      const significantDigits = coeffStr.substring(0, 3);
      return `0.0${sub}${significantDigits}`;
    }
  }

  if (absValue < 1) {
    return absValue.toFixed(6);
  }
  if (absValue < 100) {
    return absValue.toFixed(4);
  }

  return absValue.toFixed(2);
};

export const formatPriceWithSubscriptBridge = (value: any, defaultVal: string | null = 'N/A') => {
  if (value == null || isNaN(value) || value === 0) {
    return defaultVal;
  }

  const absValue = Math.abs(value);

  if (absValue > 0 && absValue < 0.0001) {
    const sci = absValue.toExponential();
    const match = sci.match(/^([\d.]+)e-([0-9]+)$/);
    if (match) {
      const coeffStr = match[1].replace('.', '');
      const exponent = parseInt(match[2], 10);
      const zeros = exponent - 1;

      const sub = zeros
        .toString()
        .split('')
        .map((d) => SUB[d])
        .join('');
      const significantDigits = coeffStr.substring(0, 3);
      return `0.0${sub}${significantDigits}`;
    }
  }

  if (absValue < 1) {
    return absValue.toFixed(5);
  }
  if (absValue < 100) {
    return absValue.toFixed(4);
  }

  return absValue.toFixed(2);
};

export const formatPriceWithSubscriptNew = (value: any, defaultVal: string | null = 'N/A') => {
  const n = Number(value);
  if (!Number.isFinite(n)) return defaultVal;
  if (Object.is(n, 0)) return defaultVal;

  const sign = n < 0 ? '-' : '';
  const mag = Math.abs(n);

  if (mag > 0 && mag < 0.0001) {
    const sci = mag.toExponential();
    const match = sci.match(/^([\d.]+)e-([0-9]+)$/);
    if (match) {
      const coeffStr = match[1].replace('.', '');
      const exponent = parseInt(match[2], 10);
      const zeros = exponent - 1;

      const sub = zeros
        .toString()
        .split('')
        .map((d) => SUB[d])
        .join('');
      const significantDigits = coeffStr.substring(0, 3);
      return `${sign}0.0${sub}${significantDigits}`;
    }
  }

  if (mag < 1) return `${sign}${mag.toFixed(4)}`;
  if (mag < 100) return `${sign}${mag.toFixed(4)}`;
  return `${sign}${mag.toFixed(2)}`;
};

export const formatSubgraphTokenAmount = (amountStr?: string, defaultVal = 'N/A') => {
  if (!amountStr) return defaultVal;
  const n = Number(amountStr);
  if (!Number.isFinite(n)) return defaultVal;
  return formatPriceWithSubscriptNew(n, '0');
};

export const formatUSD = (n?: number) => (n == null || isNaN(n) ? '$0' : `$${formatTokenValue(n, '0', 2, 2, true)}`);

export const formatUSDOrSub = (n?: number) => {
  if (n == null || isNaN(n)) return '$0';
  const v = formatTokenValue(n, '0', 2, 2, true);
  return `$${v}`;
};

// Formats a percentage value with sensible handling for tiny non-zero values.
// Example: 0.004 -> "<0.01%" (instead of "0%"), 1.234 -> "1.23%"
export const formatPercentTight = (n?: number, decimals: number = 2, minNonZero: number = 0.01): string => {
  if (n == null || isNaN(n)) return '0%';
  const abs = Math.abs(n);
  if (abs > 0 && abs < minNonZero) return `<${minNonZero.toFixed(decimals)}%`;
  return `${formatTokenValue(abs, '0', decimals)}%`;
};
