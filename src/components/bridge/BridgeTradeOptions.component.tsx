import { AnimatePresence, motion } from 'framer-motion';
import { Wallet } from 'lucide-react';
import React from 'react';

interface BridgeTradeOptionsProps {
  isChecked: boolean;
  onToggle: (checked: boolean) => void;
}

export const BridgeTradeOptions: React.FC<BridgeTradeOptionsProps> = ({ isChecked, onToggle }) => (
  <div className="border-default rounded-lg border bg-[#1F1F1F] p-3">
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        id="trade-send"
        checked={isChecked}
        onChange={(e) => onToggle(e.target.checked)}
        className="h-4 w-4 rounded border-white/20 bg-transparent text-[#00C220] focus:ring-2 focus:ring-[#00C220]"
      />
      <label
        htmlFor="trade-send"
        className="cursor-pointer text-xs font-medium text-[#F5F5F5]">
        Bridge and Send to Another Address
      </label>
    </div>

    <AnimatePresence>
      {isChecked && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="overflow-hidden">
          <div className="mt-4 space-y-3">
            <motion.input
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              type="text"
              placeholder="Enter Optimism address*"
              className="w-full rounded-lg border border-[#454545]/50 bg-[#2B2B2B] px-3 py-2 text-white placeholder:text-gray-400 focus:border-[#00C220] focus:outline-none"
            />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center justify-between">
              <button className="flex items-center gap-2 rounded-lg border border-[#454545]/50 bg-[#2B2B2B] px-3 py-1.5 text-white transition-colors hover:bg-white/5">
                <Wallet className="h-4 w-4" />
                <span className="text-sm">CONNECT</span>
              </button>
              <span className="text-sm text-white">Type/Paste or Connect recipient address</span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);
