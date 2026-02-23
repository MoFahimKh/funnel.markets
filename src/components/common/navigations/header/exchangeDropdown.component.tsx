import { formatTokenValue } from '@/utils/formatNumbers';
import { AnimatePresence, motion } from 'framer-motion';

export const ExchangeDropdown = ({
  depositeDropDownOpen,
  onClose,
  onDepositClick,
  onWithdrawClick,
  onWrapClick,
  user,
  hypeBalance = '0',
  usdValue = 0,
  usdValueError = false,
}: {
  depositeDropDownOpen: boolean;
  onClose: () => void;
  onDepositClick: () => void;
  onWithdrawClick: () => void;
  onWrapClick: () => void;
  user: any;
  hypeBalance: string | null;
  usdValue?: number;
  usdValueError?: boolean;
}) => {
  return (
    <AnimatePresence>
      {depositeDropDownOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="absolute right-11 top-full mt-1 min-w-60 main-bg border border-default rounded-default shadow-2xl z-50 overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-default space-y-1">
            <p className="font-medium text-xs text-muted">Total Value</p>
            <p className="text-base font-medium text-white">
              {usdValueError
                ? 'Error fetching value'
                : `$${formatTokenValue(usdValue, '0.00')}`}
            </p>
          </div>
          {/* <div className="flex justify-between items-center py-1 border-b border-default">
            <div className="flex items-center gap-2 px-3 py-2">
              <img
                src="/assets/icons/header/hype.png"
                alt="Hype"
                className="w-4 h-4 object-contain"
              />
              <p className="text-xs font-medium text-white">
                {formatTokenValue(parseFloat(hypeBalance || '0.00')) || 0} HYPE
              </p>
            </div>
            <img
              src="/assets/icons/header/interchange.svg"
              alt=""
              className="w-4 h-4"
            />
            <div className="flex items-center gap-2 px-3 py-2">
              <img
                src="/assets/icons/header/usdc.svg"
                alt="USDC"
                className="w-4 h-4 object-contain"
              />
              <p className="text-xs font-medium text-white">
                {formatTokenValue(parseFloat(usdcBalance || '0.00')) || 0} USDC
              </p>
            </div>
          </div> */}
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 17,
                duration: 0.2,
              }}
              onClick={onDepositClick}
              className="text-xs font-semibold w-full py-1 px-1 bg-[#F5F5F5] rounded-default text-black hover:bg-[#e0e0e0] transition-colors duration-200"
            >
              Deposit
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 17,
                duration: 0.2,
              }}
              onClick={onWithdrawClick}
              className="text-xs font-semibold w-full py-1 px-1 bg-[var(--color-card-secondary)] rounded-default border border-default text-white opacity-80 hover:opacity-100 transition-opacity duration-200"
            >
              Withdraw
            </motion.button>
          </div>
          <div className=" w-full px-3 py-2 -mt-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 17,
                duration: 0.2,
              }}
              onClick={onWrapClick}
              className="text-xs font-semibold w-full py-1 px-1 bg-[var(--color-card-secondary)] rounded-default border border-default text-white opacity-80 hover:opacity-100 transition-opacity duration-200"
            >
              Wrap/Unwrap
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
