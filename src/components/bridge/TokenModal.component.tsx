import { BridgeToken } from '@/app/(pages)/bridge/page';
import useIsMobile from '@/hooks/useIsMobile';
import { formatPriceWithSubscriptBridge } from '@/utils/formatNumbers';
import { useWallet } from '@solana/wallet-adapter-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';

type ChainKey = 'solana' | 'hyperevm' | 'bsc' | 'hypercore';

interface ChainTab {
  key: ChainKey;
  label: string;
  iconUrl: string;
}

interface TokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokens: BridgeToken[];
  onTokenSelect: (token: BridgeToken) => void;
  disabledBySelection: BridgeToken | null;
}

export const TokenModal: React.FC<TokenModalProps> = ({
  isOpen,
  onClose,
  tokens,
  onTokenSelect,
  disabledBySelection,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeChain, setActiveChain] = useState<ChainKey | null>(null);
  const isMobile = useIsMobile();
  const walletContext = useWallet();
  const { connected } = walletContext;

  const chainTabs: ChainTab[] = useMemo(
    () => [
      {
        key: 'hypercore',
        label: 'Hyperliquid',
        iconUrl: 'https://app.debridge.com/assets/images/chain/hyperliquid.svg',
      },
      {
        key: 'hyperevm',
        label: 'HyperEVM',
        iconUrl: 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png',
      },
      {
        key: 'bsc',
        label: 'BSC',
        iconUrl: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      },
      {
        key: 'solana',
        label: 'Solana',
        iconUrl: 'https://dd.dexscreener.com/ds-data/chains/solana.png',
      },
    ],
    [],
  );

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return tokens.filter((t) => {
      if (activeChain && t.chain !== activeChain) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        (typeof t.address === 'string' && t.address.toLowerCase().includes(q))
      );
    });
  }, [tokens, searchTerm, activeChain]);

  const isDisabled = (t: BridgeToken) =>
    !!disabledBySelection && disabledBySelection.symbol === t.symbol && disabledBySelection.chain === t.chain;

  const drawerVariants = {
    hidden: { y: '100%' },
    visible: { y: 0 },
    exit: { y: '100%' },
  };

  const modalVariants = {
    hidden: { scale: 0.9, opacity: 0 },
    visible: { scale: 1, opacity: 1 },
    exit: { scale: 0.9, opacity: 0 },
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-black/50 p-0 backdrop-blur-sm md:items-center md:justify-center md:p-4"
            onClick={onClose}>
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={isMobile ? drawerVariants.visible : modalVariants.visible}
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              className={`overflow-hidden border border-[#454545]/50 bg-[#0D0D0F] ${
                isMobile
                  ? 'pb-safe max-h-[85vh] w-full rounded-t-3xl'
                  : 'max-h-[90vh] min-h-[560px] w-full max-w-lg rounded-md'
              }`}
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-[#454545]/50 p-4">
                <div className="flex items-center gap-3">
                  {!isMobile && (
                    <button
                      onClick={onClose}
                      className="rounded-md p-1 transition-colors hover:bg-white/10">
                      <ArrowLeft className="h-5 w-5 text-white" />
                    </button>
                  )}
                  <h2 className="text-base font-bold text-white uppercase md:text-lg">Select Chain & Token</h2>
                </div>
                {isMobile && (
                  <button
                    onClick={onClose}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                    <X
                      size={18}
                      className="text-white"
                    />
                  </button>
                )}
              </div>

              <div className="px-4 pt-4 md:px-8 md:pt-6">
                <div className="flex items-center gap-2">
                  {chainTabs.map((tab) => {
                    const active = activeChain === tab.key;
                    return (
                      <button
                        key={tab.key}
                        onClick={() => setActiveChain((prev) => (prev === tab.key ? null : tab.key))}
                        className={[
                          'rounded-default flex items-center gap-2 border px-3 py-1.5 transition-all',
                          active ? 'border-default bg-[#2B2B2B]' : 'border-[#2A2A2A] bg-[#171717] hover:bg-[#222]',
                        ].join(' ')}>
                        <div className="h-5 w-5 rounded-full">
                          <img
                            src={tab.iconUrl}
                            alt={tab.label}
                            className="h-full w-full rounded-full"
                          />
                        </div>
                        <span className="text-sm font-medium text-white/90">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-1 px-4 pt-4 md:px-8">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name or paste address"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-lg bg-[#1B1B1B] px-4 py-2.5 text-sm text-white placeholder:text-[#727272] focus:outline-none"
                  />
                  <Search className="absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2 text-[#727272]" />
                </div>
              </div>

              <div
                className={twMerge(
                  'overflow-y-auto px-4 pt-2 pb-4 md:px-8',
                  isMobile ? 'max-h-[calc(85vh-220px)]' : 'max-h-[64vh]',
                )}>
                <div className="space-y-2">
                  {filtered.map((t) => {
                    const disabled = isDisabled(t);
                    return (
                      <motion.button
                        key={`${t.chain}-${t.address}-${t.symbol}`}
                        onClick={() => {
                          if (disabled) return;
                          onTokenSelect({ ...t });
                          onClose();
                        }}
                        className={[
                          'flex w-full items-center justify-between rounded-md px-4 py-2 transition-colors',
                          disabled ? 'cursor-not-allowed bg-[#181818] opacity-50' : 'bg-[#1B1B1B] hover:bg-[#2B2B2B]',
                        ].join(' ')}
                        whileHover={!disabled ? { scale: 1.02 } : undefined}
                        whileTap={!disabled ? { scale: 0.98 } : undefined}>
                        <div className="flex items-center gap-3">
                          <div className="relative h-8 w-8">
                            <img
                              src={t.iconSvg}
                              alt={t.symbol}
                              className="h-8 w-8 rounded-full"
                            />
                            <div className="absolute -right-1 -bottom-1 flex h-3 w-3 items-center justify-center rounded-full bg-[#1F1F1F]">
                              <img
                                src={
                                  t.chain === 'solana'
                                    ? 'https://dd.dexscreener.com/ds-data/chains/solana.png'
                                    : t.chain === 'hyperevm'
                                      ? 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png'
                                      : t.chain === 'hypercore'
                                        ? 'https://app.debridge.com/assets/images/chain/hyperliquid.svg'
                                        : 'https://dd.dexscreener.com/ds-data/chains/bsc.png'
                                }
                                alt={t.chain}
                                className="h-2 w-2 rounded-full"
                              />
                            </div>
                          </div>
                          <div className="flex flex-col items-start">
                            <span className="font-medium text-white">
                              {t.name}{' '}
                              <span className="text-white/50">
                                ·{' '}
                                {t.chain === 'solana'
                                  ? 'Solana'
                                  : t.chain === 'hyperevm'
                                    ? 'HyperEVM'
                                    : t.chain === 'hypercore'
                                      ? 'Hyperliquid'
                                      : 'BSC'}
                              </span>
                            </span>
                            <span className="text-sm text-gray-400">{t.symbol}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          {t.chain !== 'solana' ? (
                            <span className="text-xs text-white/60">
                              {formatPriceWithSubscriptBridge(parseFloat(t.balance || '0'), '0.00')}
                            </span>
                          ) : (
                            <span className="text-xs text-white/60">
                              {connected ? (
                                <>{formatPriceWithSubscriptBridge(parseFloat(t.balance || '0'), '0.00')}</>
                              ) : (
                                'Connect Solana Wallet to See Balance'
                              )}
                            </span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}

                  {!filtered.length && (
                    <div className="py-6 text-center text-sm text-white/60">
                      No tokens found
                      {activeChain
                        ? ` on ${activeChain === 'solana' ? 'Solana' : activeChain === 'hyperevm' ? 'HyperEVM' : activeChain === 'hypercore' ? 'HyperCore' : 'BSC'}`
                        : ''}
                      .
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
