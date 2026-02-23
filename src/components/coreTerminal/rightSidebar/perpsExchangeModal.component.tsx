'use client';

import { PerpsTransferDirection, usePerpsTransfer } from '@/hooks/usePerpsTransfer';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const formatBalance = (val: string) => {
  const num = parseFloat(val);
  return isNaN(num) ? '0.00' : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
};

export const PerpsExchangeModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [direction, setDirection] = useState<PerpsTransferDirection>('perpsToSpot');
  const [amount, setAmount] = useState('');

  const { balance, executeTransfer, isLoading, refetch } = usePerpsTransfer(direction);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setDirection('perpsToSpot');
      refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleToggle = () => {
    setDirection((prev) => (prev === 'spotToPerps' ? 'perpsToSpot' : 'spotToPerps'));
    setAmount('');
  };

  const handleMax = () => setAmount(balance);

  const handleConfirm = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    try {
      await executeTransfer(amount);
      toast.success('Transfer successful');
      onClose();
    } catch (e: any) {
      console.error(e);
      if (e?.code === 'ACTION_REJECTED') toast.error('Transaction rejected by user');
      else toast.error(e.message || 'Transfer failed');
    }
  };

  const isSpotToPerps = direction === 'spotToPerps';

  const fromLabel = isSpotToPerps ? 'Spot' : 'Perpetuals';
  const toLabel = isSpotToPerps ? 'Perpetuals' : 'Spot';

  const spotStyle = !isSpotToPerps
    ? 'bg-gradient-to-br from-[#97FCE4] via-[#05A5FF] to-[#00DDFF]'
    : 'border border-[#97FCE4] bg-transparent';

  const perpsStyle = isSpotToPerps
    ? 'bg-gradient-to-br from-[#97FCE4] via-[#05A5FF] to-[#00DDFF]'
    : 'border border-[#97FCE4] bg-transparent';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 pb-[calc(3.5rem+env(safe-area-inset-bottom))] backdrop-blur-sm md:items-center md:pb-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}>
          <motion.div
            initial={{ y: 48, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 48, opacity: 0, scale: 0.98 }}
            className="border-default main-bg md:rounded-default max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border px-4 py-3 shadow-2xl md:py-4">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold text-white">Transfer USDC</h2>
              <button
                aria-label="Close"
                onClick={onClose}
                className="rounded-full p-1 text-white/60 transition hover:text-white">
                <X size={18} />
              </button>
            </div>

            <p className="mb-1.5 text-xs font-semibold text-white/60 capitalize">
              From <span className="text-white">{fromLabel}</span> To <span className="text-white">{toLabel}</span>
            </p>

            <div className="mb-3 rounded-md border border-neutral-500/10 bg-[#1b1b1b7b] px-3 py-3">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center">
                {/* Left Side: Spot (Always Left) */}
                <div className="flex items-center justify-start gap-3">
                  <div
                    onClick={() => {
                      setDirection('perpsToSpot');
                      setAmount('');
                    }}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-all duration-300 ${spotStyle}`}
                  />
                  <p
                    className={`text-sm font-semibold transition-colors ${!isSpotToPerps ? 'text-white' : 'text-white/50'}`}>
                    Spot
                  </p>
                </div>

                <button
                  onClick={handleToggle}
                  className="group flex h-8 w-8 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-white/10">
                  <motion.div
                    // 0deg = Right (Spot -> Perps)
                    // 180deg = Left (Perps -> Spot)
                    animate={{ rotate: isSpotToPerps ? 0 : 180 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                    <ArrowRight
                      className="text-[#05C2FF] transition-colors group-hover:text-white"
                      size={18}
                    />
                  </motion.div>
                </button>

                {/* Right Side: Perpetuals (Always Right) */}
                <div className="flex items-center justify-end gap-3">
                  <p
                    className={`text-sm font-semibold transition-colors ${isSpotToPerps ? 'text-white' : 'text-white/50'}`}>
                    Perpetuals
                  </p>
                  <div
                    onClick={() => {
                      setDirection('spotToPerps');
                      setAmount('');
                    }}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-all duration-300 ${perpsStyle}`}
                  />
                </div>
              </div>
            </div>

            <div className="border-default mb-1.5 flex items-center justify-between gap-1 rounded-md border bg-[#1B1B1B] px-3 py-2">
              <label className="text-muted text-xs font-semibold uppercase">Amount</label>
              <div className="flex w-full items-center gap-2">
                <input
                  type="number"
                  placeholder="0.0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full flex-1 bg-transparent px-3 text-right text-sm font-semibold text-white placeholder:text-white/30 focus:outline-none"
                />
                <button
                  onClick={handleMax}
                  className="rounded-default bg-[#00FF26] px-2 py-0.5 text-xs font-semibold text-black transition-colors hover:bg-[#00FF26]/80">
                  MAX
                </button>
              </div>
            </div>

            <div className="mb-5 flex items-center justify-between text-xs font-semibold tracking-wide text-neutral-600">
              Available ({fromLabel})<span className="ml-1 text-white/40">{formatBalance(balance)} USDC</span>
            </div>

            <button
              onClick={handleConfirm}
              disabled={isLoading || !amount || parseFloat(amount) <= 0}
              className="rounded-default flex w-full items-center justify-center gap-2 bg-white py-2 text-center text-sm font-semibold text-black hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50">
              {isLoading ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                  />
                  CONFIRMING...
                </>
              ) : (
                'CONFIRM'
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
