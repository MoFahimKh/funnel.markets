import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, CopyIcon } from 'lucide-react';
import { usePrivy } from '@privy-io/react-auth';
import { useBalance } from '@/hooks/useBalance';
import { formatTokenValue } from '@/utils/formatNumbers';

export const DepositModal = () => {
  const [addressCopied, setAddressCopied] = useState(false);
  const { user } = usePrivy();
  const [isLoading, setIsLoading] = useState(false);
  const depositAddress = user?.wallet?.address;
  const { balance: hypeBalance } = useBalance();

  const handleCopyAddress = useCallback(async () => {
    if (!depositAddress) return;
    setIsLoading(true);
    try {
      await navigator.clipboard.writeText(depositAddress);
      setAddressCopied(true);
      setTimeout(() => setAddressCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy address:', err);
    } finally {
      setIsLoading(false);
    }
  }, [depositAddress]);

  return (
    <div>
      <div className="flex items-center gap-4 mb-9">
        <button
          className="flex items-center justify-start gap-2 md:gap-4 px-4 py-2 border border-default rounded-default w-1/4 h-10 hover:bg-[#2B2B2B] transition-colors duration-200 shrink-0"
          type="button"
          tabIndex={-1}
        >
          <img
            src="/assets/icons/header/hype.png"
            alt="Hype"
            className="w-6 h-6 rounded-full shrink-0"
          />
          <span className="md:text-sm text-xs font-semibold uppercase shrink-0">
            Hype
          </span>
        </button>
        <div className="w-3/4 h-10 border border-default flex items-center justify-between px-4 py-2 rounded-default bg-[#0f0f0f]">
          <p className="uppercase font-semibold md:text-sm text-xs text-muted">
            Balance :
          </p>
          <span className="ml-2 md:text-sm text-xs font-medium">
            {formatTokenValue(parseFloat(hypeBalance || '0.00')) || '0.00'} HYPE
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 mb-6 relative">
        <p className="text-xs font-semibold text-[#00D395] absolute -top-5 left-1/2 -translate-x-1/2 uppercase">
          Copy Address
        </p>
        <div className="flex items-center gap-3 sm:gap-4 w-full">
          <p className="w-full text-xs sm:text-sm font-medium tracking-wider font-mono main-bg px-3 sm:px-4 py-2 rounded-default flex items-center justify-between overflow-hidden">
            <span className="truncate">
              {depositAddress || (
                <span className="text-muted">No deposit address found</span>
              )}
            </span>
            <Check
              size={16}
              strokeWidth={3}
              className={`bg-green-500 text-black rounded-full p-0.5 transition-opacity flex-shrink-0 ml-2 ${
                addressCopied ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden={!addressCopied}
            />
          </p>
          <button
            onClick={handleCopyAddress}
            disabled={isLoading || !depositAddress}
            className={`flex items-center bg-[#2B2B2B] border border-default justify-center p-2 rounded-default transition-colors duration-200 flex-shrink-0 ${
              isLoading || !depositAddress
                ? 'cursor-not-allowed opacity-50'
                : 'hover:bg-[#1e1e1e]'
            }`}
            aria-label="Copy deposit address"
            title="Copy deposit address"
            data-testid="copy-deposit-address-button"
            type="button"
          >
            <Copy size={18} />
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {addressCopied && 'Address copied to clipboard'}
        </span>
      </div>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-sm font-semibold text-center capitalize text-muted tracking-wide"
      >
        Only deposit HYPE or ERC-20s through the HyperEVM Network for this
        address.
      </motion.p>
    </div>
  );
};
