'use client';

import { useSendL1Transfer } from '@/hooks/useSendL1Transfer';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const formatBalance = (val: string) => {
  const num = parseFloat(val);
  return isNaN(num) ? '0.00' : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
};

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenSymbol: string | null;
}

export const SendModal = ({ isOpen, onClose, tokenSymbol }: SendModalProps) => {
  const { balance, sendL1, isLoading, refetch } = useSendL1Transfer(tokenSymbol);

  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDestination('');
      setAmount('');
      refetch();
    }
  }, [isOpen, refetch, tokenSymbol]);

  const handleMax = () => setAmount(balance);

  const handleSend = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    if (!destination || !destination.startsWith('0x')) {
      toast.error('Invalid destination address');
      return;
    }
    try {
      await sendL1(destination, amount);
      toast.success(`Sent ${tokenSymbol} successfully`);
      onClose();
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || 'Send failed');
    }
  };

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
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            className="rounded-default border-default main-bg w-full max-w-lg border px-6 py-6 shadow-2xl">
            {/* Header */}
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Send {tokenSymbol}</h2>
              <button
                aria-label="Close"
                onClick={onClose}
                className="rounded-full p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <p className="mb-6 text-sm font-medium text-white/50">
              Send tokens to another account on the Hyperliquid L1.
            </p>

            {/* Destination Input */}
            <div className="mb-4">
              <div className="border-default group relative flex items-center rounded-lg border bg-[#1B1B1B] px-4 py-3 transition-colors focus-within:border-white/20 hover:border-white/10">
                <div className="flex w-full flex-col gap-1">
                  <label className="text-[10px] font-bold tracking-wider text-white/40 uppercase">Destination</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="0x..."
                    className="w-full bg-transparent font-mono text-sm font-medium text-white placeholder:text-white/20 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="border-default group relative flex items-center rounded-lg border bg-[#1B1B1B] px-4 py-3 transition-colors focus-within:border-white/20 hover:border-white/10">
                <div className="flex w-full flex-col gap-1">
                  <label className="text-[10px] font-bold tracking-wider text-white/40 uppercase">Amount</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent text-lg font-bold text-white placeholder:text-white/20 focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end">
                  <button
                    onClick={handleMax}
                    className="rounded bg-[#00FF26]/10 px-2 py-1 text-[10px] font-bold whitespace-nowrap text-[#00FF26] transition-colors hover:bg-[#00FF26]/20">
                    MAX: {formatBalance(balance)} {tokenSymbol}
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={handleSend}
              disabled={isLoading || !amount || parseFloat(amount) <= 0 || !destination}
              className="rounded-default flex w-full items-center justify-center gap-2 bg-white py-2 text-center text-sm font-semibold text-black hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50">
              {isLoading ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                  SENDING...
                </>
              ) : (
                'Send'
              )}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
