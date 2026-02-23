'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { TokenIcon } from '../common/tokenIcon.component';
import { feeTiers as allFeeTiers } from '@/constants/sampledata';

type Props = {
  feeTiers: typeof allFeeTiers;
  selectedFeeTier: any;
  onSelectFeeTier: (tier: any) => void;
  feeTierModal: boolean;
  setFeeTierModal: (v: boolean) => void;
  selectedToken1: any;
  selectedToken2: any;
  onOpenTokenModal: (slot: 1 | 2) => void;
  children?: React.ReactNode;
  bestFeeBps?: number | null;
};

const feeToBps = (raw: number | string) => {
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (s.endsWith('%')) return Math.round(parseFloat(s.slice(0, -1)) * 100);
    const n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    if (n <= 1) return Math.round(n * 1e4);
    return n <= 100 ? Math.round(n * 100) : Math.round(n);
  } else {
    const n = raw;
    if (!Number.isFinite(n)) return NaN;
    if (n <= 1) return Math.round(n * 1e4);
    return n <= 100 ? Math.round(n * 100) : Math.round(n);
  }
};

const ChooseDetails: React.FC<Props> = ({
  feeTiers,
  selectedFeeTier,
  onSelectFeeTier,
  feeTierModal,
  setFeeTierModal,
  selectedToken1,
  selectedToken2,
  onOpenTokenModal,
  children,
  bestFeeBps,
}) => {
  const canOpenFee = !!(selectedToken1 && selectedToken2);
  const selectedBps = Number.isFinite(feeToBps(selectedFeeTier?.fee ?? NaN))
    ? feeToBps(selectedFeeTier.fee)
    : NaN;

  return (
    <div>
      <div className="mb-4">
        <p className="text-[16px] sm:text-sm font-bold sm:font-semibold mb-1">
          Select pair
        </p>
        <p className="text-white/50 text-sm font-normal mb-4">
          Choose the tokens you want to provide liquidity for. You can search
          for any of the tokens from all supported networks.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {selectedToken1 ? (
            <motion.div
              onClick={() => onOpenTokenModal(1)}
              className="flex items-center justify-between px-4 bg-[#2B2B2B] rounded-lg sm:rounded-md border border-default py-2 cursor-pointer hover:bg-[#3B3B3B] transition-colors h-11"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center gap-2">
                <TokenIcon
                  src={selectedToken1.image ?? selectedToken1.imageUrl ?? null}
                  symbol={selectedToken1.symbol}
                />
                <span className="font-semibold text-white/80">
                  {selectedToken1.symbol}
                </span>
              </div>
              <ChevronDown size={16} />
            </motion.div>
          ) : (
            <motion.button
              onClick={() => onOpenTokenModal(1)}
              className="bg-[#F5F5F5] px-3 py-3 rounded-lg sm:rounded text-xs font-semibold flex items-center gap-1 justify-between text-black uppercase hover:bg-gray-200 transition-colors h-11"
              whileHover={{ scale: 1.01 }}
            >
              <p>Choose Token</p>
              <ChevronDown size={12} strokeWidth={3} />
            </motion.button>
          )}

          {selectedToken2 ? (
            <motion.div
              onClick={() => onOpenTokenModal(2)}
              className="flex items-center justify-between px-4 bg-[#2B2B2B] rounded-lg sm:rounded border border-default py-2 cursor-pointer hover:bg-[#3B3B3B] transition-colors h-11"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center gap-2">
                <TokenIcon
                  src={selectedToken2.image ?? selectedToken2.imageUrl ?? null}
                  symbol={selectedToken2.symbol}
                />
                <span className="font-semibold text-white/80">
                  {selectedToken2.symbol}
                </span>
              </div>
              <ChevronDown size={16} />
            </motion.div>
          ) : (
            <motion.button
              onClick={() => onOpenTokenModal(2)}
              className="bg-[#F5F5F5] px-3 py-3 rounded-lg sm:rounded text-xs font-semibold flex items-center gap-1 justify-between text-black uppercase hover:bg-gray-200 transition-colors h-11"
              whileHover={{ scale: 1.01 }}
            >
              <p>Choose Token</p>
              <ChevronDown size={12} strokeWidth={3} />
            </motion.button>
          )}
        </div>
      </div>

      <div className="mb-6 relative">
        <p className="text-sm font-semibold mb-1">Fee tier</p>
        <p className="text-muted text-sm mb-4 font-normal">
          The amount earned providing liquidity. Choose an amount that suits
          your risk tolerance and strategy.
        </p>

        <div className="border border-default rounded-lg px-4 py-2 flex items-center justify-between h-16">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <p className="text-white text-xs font-semibold">
                {selectedFeeTier?.label ??
                  `${(selectedFeeTier?.fee ?? 0) * 100}%`}{' '}
                fee tier
              </p>
            </div>
            <p className="text-muted font-medium text-xs">
              The % you will earn in fees
            </p>
          </div>

          <motion.button
            onClick={() => canOpenFee && setFeeTierModal(!feeTierModal)}
            disabled={!canOpenFee}
            className={twMerge(
              'main-bg px-3 py-1 rounded-default text-xs font-semibold flex items-center gap-1',
              !canOpenFee && 'opacity-50 cursor-not-allowed',
            )}
            whileHover={canOpenFee ? { scale: 1.01 } : undefined}
            whileTap={canOpenFee ? { scale: 0.98 } : undefined}
          >
            <p>More</p>
            <ChevronDown size={12} />
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {feeTierModal && (
            <motion.div
              key="fee-tier-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="grid md:grid-cols-2 gap-4 mt-3">
                {feeTiers.map((tier: any, idx: number) => {
                  const thisBps = feeToBps(tier?.fee ?? NaN);
                  const isSelected =
                    Number.isFinite(thisBps) &&
                    Number.isFinite(selectedBps) &&
                    thisBps === selectedBps;
                  const isBest = bestFeeBps != null && thisBps === bestFeeBps;

                  return (
                    <button
                      type="button"
                      key={tier.id ?? idx}
                      onClick={() => onSelectFeeTier(tier)}
                      className={twMerge(
                        'w-full text-left rounded-lg border border-default p-4 transition-colors',
                        'hover:bg-[#2B2B2B]',
                        isSelected ? 'main-bg' : 'bg-[#222222]',
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-white">
                              {tier?.label ?? `${(tier?.fee ?? 0) * 100}%`} fee
                              tier
                            </p>
                            {isBest && (
                              <span className="card-bg px-1.5 py-0.5 rounded-default text-[10px] font-semibold">
                                Best TVL
                              </span>
                            )}
                            {tier?.creatable && (
                              <span className="card-bg px-1.5 py-0.5 rounded-default text-[10px] font-semibold">
                                New Pool
                              </span>
                            )}
                          </div>
                          <div
                            className={twMerge(
                              'mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center',
                              isSelected ? 'bg-white' : 'bg-transparent',
                            )}
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-black" />
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {children}
    </div>
  );
};

export default ChooseDetails;
