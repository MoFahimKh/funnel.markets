'use client';

import { TransferDirection, useBiDirectionalTransfer } from '@/hooks/useBiDirectionalTransfer';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const formatBalance = (val: string) => {
  const num = parseFloat(val);
  return isNaN(num) ? '0.00' : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
};

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenSymbol: string | null;
  tokenId?: string | null;
}

export const TransferModal = ({ isOpen, onClose, tokenSymbol, tokenId }: TransferModalProps) => {
  const [direction, setDirection] = useState<TransferDirection>('spotToEvm');
  const [amount, setAmount] = useState('');

  const { balance, executeTransfer, isLoading, refetch } = useBiDirectionalTransfer(tokenSymbol, direction, tokenId);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setDirection('spotToEvm');
      refetch();
    }
  }, [isOpen]);

  const handleToggle = () => {
    setDirection((prev) => (prev === 'spotToEvm' ? 'evmToSpot' : 'spotToEvm'));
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

  const isSpotToEvm = direction === 'spotToEvm';

  const fromLabel = isSpotToEvm ? 'Spot' : 'HyperEVM';
  const toLabel = isSpotToEvm ? 'HyperEVM' : 'Spot';

  const spotStyle = isSpotToEvm
    ? 'bg-gradient-to-br from-[#97FCE4] via-[#05A5FF] to-[#00DDFF]'
    : 'border border-[#97FCE4] bg-transparent';

  const evmStyle = !isSpotToEvm
    ? 'bg-gradient-to-br from-[#97FCE4] via-[#05A5FF] to-[#00DDFF]'
    : 'border border-[#97FCE4] bg-transparent';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}>
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="rounded-default border-default main-bg w-full max-w-lg border px-4 py-3 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold text-white">Transfer {tokenSymbol}</h2>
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
                <div className="flex items-center justify-start gap-3">
                  <div
                    onClick={() => {
                      setDirection('evmToSpot');
                      setAmount('');
                    }}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-all duration-300 ${evmStyle}`}
                  />
                  <p
                    className={`text-sm font-semibold transition-colors ${!isSpotToEvm ? 'text-white' : 'text-white/50'}`}>
                    Spot
                  </p>
                </div>

                <button
                  onClick={handleToggle}
                  className="group flex h-8 w-8 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-white/10">
                  <motion.div
                    animate={{ rotate: isSpotToEvm ? 0 : 180 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                    <ArrowRight
                      className="text-[#05C2FF] transition-colors group-hover:text-white"
                      size={18}
                    />
                  </motion.div>
                </button>

                <div className="flex items-center justify-end gap-3">
                  <p
                    className={`text-sm font-semibold transition-colors ${isSpotToEvm ? 'text-white' : 'text-white/50'}`}>
                    HyperEVM
                  </p>
                  <div
                    onClick={() => {
                      setDirection('spotToEvm');
                      setAmount('');
                    }}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-all duration-300 ${spotStyle}`}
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
              Available ({fromLabel})
              <span className="ml-1 text-white/40">
                {formatBalance(balance)} {tokenSymbol}
              </span>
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
