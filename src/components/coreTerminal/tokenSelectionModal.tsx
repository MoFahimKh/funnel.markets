'use client';

import { useHyperliquidTokens } from '@/hooks/useHyperliquidTokens';
import { formatTokenValue } from '@/utils/formatNumbers';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import FunnelLoadingAnimationV3 from '../../../public/assets/animations/FunnelLoadingV3.json';

import Lottie from 'lottie-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { TokenIcon } from '../common/tokenIcon.component';

const STRICT_TOKENS = [
  'HYPE',
  'UBTC',
  'USOL',
  'UFART',
  'UMON',
  'UETH',
  'USDT',
  'USDH',
  'UPUMP',
  'FARTCOIN',
  'USDE',
  'MON',
  'PURR',
  'UXPL',
  'SEDA',
  'KNTQ',
  'XAUT',
  'UENA',
  'BUDDY',
  'SCHIZO',
  'OMNIX',
  'AXL',
  'XAUT0',
  'HPENGU',
  'SPX',
  'FEUSD',
  'KHYPE',
  'HAR',
  'HFUN',
  'PIP',
  'POINTS',
  'ATEHUN',
  'LIQD',
  'RUB',
  'SOLV',
  'USDHL',
  'UBONK',
  'JEFF',
  '2Z',
  'STABLE',
  'CATBAL',
];

export const TokenSelectionModal = ({ onClose }: { onClose: () => void }) => {
  const [activeCategory, setActiveCategory] = useState('Spot');
  const [mode, setMode] = useState<'Strict' | 'All'>('Strict');
  const [search, setSearch] = useState('');

  const router = useRouter();
  const { tokens, isLoading } = useHyperliquidTokens();

  const handleTokenSelect = (tokenSymbol: string, quoteSymbol: string) => {
    router.push(`/hype/core/${tokenSymbol}?quote=${encodeURIComponent(quoteSymbol)}`);
    onClose();
  };

  const CATEGORIES = [] as any[];

  const filteredTokens = useMemo(() => {
    let list = tokens;

    // 1. Filter by Mode (Strict vs All)
    if (mode === 'Strict') {
      list = tokens.filter((token) => STRICT_TOKENS.includes(token.symbol.toUpperCase()));
    }

    // 2. Filter by Search
    if (search.trim()) {
      const searchLower = search.toLowerCase().trim();
      list = list.filter((token) => token.market.toLowerCase().includes(searchLower));
    }

    return list;
  }, [tokens, search, mode]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 pb-[calc(3.5rem+env(safe-area-inset-bottom))] backdrop-blur-sm md:items-center md:pb-0"
        onClick={onClose}>
        <div
          className="border-default max-h-[90dvh] w-full rounded-t-2xl border bg-[#0E0E0E] px-4 py-3 shadow-[0_25px_120px_rgba(0,0,0,0.6)] md:w-[700px] md:max-w-[92vw] md:rounded-lg"
          onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="mb-4 flex items-center justify-between">
            <p className="text-lg font-semibold text-white">Tokens</p>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-white/70 hover:text-white">
              <X size={18} />
            </button>
          </div>

          {/* Search and Mode Toggle */}
          <div className="mb-4 flex items-center gap-3">
            <div className="border-default flex h-9 flex-1 items-center gap-2 rounded-lg border bg-[#1F1F1F] px-3 py-2">
              <Search
                size={16}
                className="text-white/40"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="w-full bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMode('Strict')}
                className={twMerge(
                  'rounded-default flex h-8 w-20 items-center justify-center text-sm font-semibold transition-colors',
                  mode === 'Strict' ? 'bg-[#21C197] text-black' : 'bg-[#2B2B2B] text-white/50',
                )}>
                Strict
              </button>
              <button
                onClick={() => setMode('All')}
                className={twMerge(
                  'rounded-default border-default flex h-8 w-20 items-center justify-center border text-sm font-semibold transition-colors',
                  mode === 'All' ? 'bg-white text-black' : 'bg-[#2B2B2B] text-white/50',
                )}>
                All
              </button>
            </div>
          </div>

          {/* Categories */}
          <div className="mb-4 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={twMerge(
                  'rounded-md px-3 py-1 text-sm font-semibold transition-colors',
                  activeCategory === category
                    ? 'border border-[#21C197]/30 bg-[#1B1B1B] text-[#21C197]'
                    : 'text-white/50 hover:text-white/80',
                )}>
                {category}
              </button>
            ))}
          </div>

          {/* Token Table */}
          <div className="border-default rounded-default overflow-hidden border">
            <div className="overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="min-w-max">
                <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1fr_0.2fr] border-b border-white/5 bg-[#0B0B0B] px-4 py-3 text-[10px] font-bold tracking-wider text-white/40 uppercase">
                  <span>Market</span>
                  <span className="text-right">Last Price</span>
                  <span className="text-right">24H Change</span>
                  <span className="text-right">Volume</span>
                  <span className="text-right">Market Cap</span>
                  <span />
                </div>
                <div className="invisible-scroll max-h-[360px] min-h-[100px] overflow-y-auto">
                  {isLoading ? (
                    <div className="flex h-[300px] w-full items-center justify-center">
                      <Lottie
                        animationData={FunnelLoadingAnimationV3}
                        loop
                        autoplay
                        style={{ width: '100px', height: '100px' }}
                      />
                    </div>
                  ) : (
                    filteredTokens.map((token) => (
                      <div
                        key={token.id}
                        onClick={() => handleTokenSelect(token.symbol, token.quoteSymbol)}
                        className="group grid cursor-pointer grid-cols-[1.4fr_1fr_1fr_1fr_1fr_0.2fr] items-center border-b border-white/5 px-4 py-3 text-sm text-white/80 transition-colors last:border-none hover:bg-white/5">
                        <div className="flex items-center gap-2">
                          <TokenIcon
                            symbol={token.symbol}
                            size={8}
                          />
                          <span className="font-semibold text-white uppercase">{token.market}</span>
                        </div>
                        <span className="text-ssm text-right font-medium text-white/90">${token.lastPrice}</span>
                        <span
                          className={twMerge(
                            'text-ssm text-right font-bold',
                            token.changePct >= 0 ? 'text-[#00FF26]' : 'text-[#FF3B3B]',
                          )}>
                          {token.changeDisplay}
                        </span>
                        <span className="text-ssm text-right font-medium text-white/70">
                          ${formatTokenValue(token.volume, '0.00a')}
                        </span>
                        <span className="text-ssm text-right font-medium text-white/70">
                          ${formatTokenValue(token.marketCap, '0.00a')}
                        </span>
                      </div>
                    ))
                  )}
                  {!isLoading && filteredTokens.length === 0 && (
                    <div className="px-4 py-6 text-center text-sm text-white/40">No tokens match your search.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
