import { TagType } from '@/components/common/tags.component';

const norm = (s?: string) => (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const matchPair = (pool: { token0Symbol: string; token1Symbol: string }, a: string, b: string) => {
  const s0 = norm(pool.token0Symbol);
  const s1 = norm(pool.token1Symbol);
  const A = norm(a);
  const B = norm(b);
  return (s0 === A && s1 === B) || (s0 === B && s1 === A);
};

export const getBadgesForPool = (
  pool?: {
    token0Symbol: string;
    token1Symbol: string;
  },
  src?: string,
): TagType[] => {
  if (!pool) return [];

  const out = new Set<TagType>();
  const isNew = (src ?? '').toLowerCase() === 'new';

  // Support on kHYPE/HYPE & HYPE/USD₮0
  if (
    matchPair(pool, 'kHYPE', 'WHYPE') ||
    matchPair(pool, 'WHYPE', 'USDUC') ||
    matchPair(pool, 'USOL', 'USDUC') ||
    matchPair(pool, 'WHYPE', 'USD₮0') ||
    matchPair(pool, 'UPUMP', 'kHYPE') ||
    matchPair(pool, 'mHYPE', 'WHYPE') ||
    matchPair(pool, 'WHYPE', 'wstHYPE') ||
    matchPair(pool, 'USOL', 'kHYPE') ||
    matchPair(pool, 'USDH', 'USDC') ||
    matchPair(pool, 'USDH', 'USD₮0') ||
    matchPair(pool, 'USDH', 'thBILL') ||
    matchPair(pool, 'USDH', 'WHYPE') ||
    matchPair(pool, 'USDH', 'kHYPE') ||
    matchPair(pool, 'feUSD', 'USDH') ||
    matchPair(pool, 'USDH', 'UETH') ||
    matchPair(pool, 'USDH', 'UXPL') ||
    matchPair(pool, 'USDH', 'UBTC') ||
    matchPair(pool, 'WHYPE', 'vkHYPE') ||
    matchPair(pool, 'vkHYPE', 'kHYPE')
  ) {
    out.add('SUPPORT');
  }

  // Burn on PiP/WHYPE
  if (
    matchPair(pool, 'PiP', 'WHYPE') ||
    matchPair(pool, 'WHYPE', 'OTTI') ||
    matchPair(pool, 'OTTI', 'kHYPE') ||
    matchPair(pool, 'RUB', 'WHYPE') ||
    matchPair(pool, 'CATBAL', 'WHYPE') ||
    matchPair(pool, 'USDH', 'OTTI')
  ) {
    out.add('BURN');
  }

  if (
    (isNew &&
      (matchPair(pool, 'Tokabu', 'WHYPE') ||
        matchPair(pool, 'Tokabu', 'KHYPE') ||
        matchPair(pool, 'HSTR', 'kHYPE') ||
        matchPair(pool, 'FLIP', 'kHYPE') ||
        matchPair(pool, 'WHYPE', 'LILLY') ||
        matchPair(pool, 'LILLY', 'kHYPE'))) ||
    matchPair(pool, 'USOL', 'Tokabu')
  ) {
    out.add('LISTING');
  }

  // 2X FUN POINTS on kHYPE/Tokabu & PiP/WHYPE
  if (matchPair(pool, 'USOL', 'USDUC')) {
    // out.add('2X FUN POINTS');
  }

  // if (matchPair(pool, 'mHYPE', 'WHYPE')) {
  //   out.add('1.5X FUN POINTS');
  // }

  return Array.from(out);
};

export const isHip1 = (pool?: { token0Symbol: string; token1Symbol: string }): boolean => {
  if (!pool) return false;

  if (
    matchPair(pool, 'Tokabu', 'WHYPE') ||
    matchPair(pool, 'Tokabu', 'KHYPE') ||
    matchPair(pool, 'HSTR', 'kHYPE') ||
    matchPair(pool, 'FLIP', 'kHYPE') ||
    matchPair(pool, 'WHYPE', 'LILLY') ||
    matchPair(pool, 'LILLY', 'kHYPE') ||
    matchPair(pool, 'USOL', 'Tokabu')
  ) {
    return true;
  }

  return false;
};
