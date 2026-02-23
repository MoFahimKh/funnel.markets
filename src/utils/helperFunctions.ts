import { PnlRow } from '@/types/portfolio';

export const getFromTimestamp = (range: string): string => {
  const now = Math.floor(Date.now() / 1000);
  switch (range) {
    case '1M':
      return String(now - 60);
    case '5M':
      return String(now - 5 * 60);
    case '1H':
      return String(now - 3600);
    case '6H':
      return String(now - 6 * 3600);
    case '1D':
      return String(now - 24 * 3600);
    case '7D':
      return String(now - 7 * 24 * 3600);
    case '15D':
      return String(now - 15 * 24 * 3600);
    case '30D':
      return String(now - 30 * 24 * 3600);
    default:
      return String(now - 7 * 24 * 3600);
  }
};

export const getValueFromKey = (obj: Record<string, any>, key: string): any => {
  return key.split('.').reduce((o, k) => (o || {})[k], obj);
};

export const createPnlSorter = (key: keyof PnlRow | string) => {
  return (a: PnlRow, b: PnlRow): number => {
    let aValue = getValueFromKey(a, key as string);
    let bValue = getValueFromKey(b, key as string);

    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return aValue - bValue;
    }

    const parseValue = (val: any) => {
      if (typeof val === 'number') return val;
      if (typeof val !== 'string') return Number.MIN_SAFE_INTEGER;
      if (val === 'N/A' || val === '-') return Number.MIN_SAFE_INTEGER;

      if (val.includes('$') || val.includes(',')) {
        return parseFloat(val.replace(/[^0-9.-]+/g, ''));
      }
      if (val.includes('%')) {
        return parseFloat(val.replace('%', ''));
      }

      const num = parseFloat(val);
      return isNaN(num) ? val : num;
    };

    const numA = parseValue(aValue);
    const numB = parseValue(bValue);

    if (numA < numB) return -1;
    if (numA > numB) return 1;
    return 0;
  };
};

// Reusable handler for token image loading errors
export function handleTokenImgError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  iconPng?: string
) {
  if (iconPng && !e.currentTarget.src.endsWith('.png')) {
    e.currentTarget.src = iconPng;
  } else {
    e.currentTarget.src = '/assets/icons/tokens/unknown.svg';
  }
}
