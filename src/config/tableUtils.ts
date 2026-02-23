// Table sorting utilities for use across all table components

/**
 * Parses a currency string (e.g., "$1.2M", "$900K", "$5,000", "N/A") to a number for sorting.
 * Returns -Infinity for N/A or missing values so they sort last.
 */
export function parseCurrency(val: string | number | undefined): number {
  if (!val || val === 'N/A') return -Infinity;
  let strVal = String(val).replace(/[$,]/g, '').trim().toUpperCase();
  let multiplier = 1;
  if (strVal.endsWith('B')) {
    multiplier = 1_000_000_000;
    strVal = strVal.slice(0, -1);
  } else if (strVal.endsWith('M')) {
    multiplier = 1_000_000;
    strVal = strVal.slice(0, -1);
  } else if (strVal.endsWith('K')) {
    multiplier = 1_000;
    strVal = strVal.slice(0, -1);
  }
  const num = parseFloat(strVal);
  return isNaN(num) ? -Infinity : num * multiplier;
}

/**
 * Parses a holders value (number or string with commas, or "N/A") to a number for sorting.
 * Returns -Infinity for N/A or missing values so they sort last.
 */
export function parseHolders(val: string | number | undefined): number {
  if (!val || val === 'N/A') return -Infinity;
  return typeof val === 'number' ? val : parseInt(val.replace(/,/g, ''));
}

/**
 * Parses a holding duration string (e.g., '10s', '5M', '2H', '3D') to seconds for sorting.
 * Returns -Infinity for N/A or missing values so they sort last.
 */
export function parseHoldDuration(val: string | undefined): number {
  if (!val || val === 'N/A') return -Infinity;
  if (val.endsWith('s')) return parseInt(val);
  if (val.endsWith('M')) return parseInt(val) * 60;
  if (val.endsWith('H')) return parseInt(val) * 3600;
  if (val.endsWith('D')) return parseInt(val) * 86400;
  return parseInt(val);
}

/**
 * Generic sort function that handles N/A and missing values, and can use a custom parse function for numeric sorts.
 * Falls back to string comparison if no parseFn is provided or values are not numbers.
 */
export function sortWithNA(
  a: any,
  b: any,
  direction: 'asc' | 'desc',
  parseFn?: (val: any) => number
) {
  const isANa = a === 'N/A' || a === undefined || a === null;
  const isBNa = b === 'N/A' || b === undefined || b === null;
  if (isANa && isBNa) return 0;
  if (isANa) return 1;
  if (isBNa) return -1;
  if (parseFn) {
    const aNum = parseFn(a);
    const bNum = parseFn(b);
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return direction === 'asc' ? aNum - bNum : bNum - aNum;
    }
  }
  return direction === 'asc'
    ? String(a).localeCompare(String(b))
    : String(b).localeCompare(String(a));
} 