'use client';

import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { useDepositTransfer } from '@/hooks/useDepositTransfer';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, ChevronRight, Loader2, X } from 'lucide-react';
import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface TokenOption {
  symbol: string;
  name: string;
  iconColor: string;
  allowedNetworks: string[];
}

const TOKEN_OPTIONS: TokenOption[] = [
  {
    symbol: 'USDC',
    name: 'USD Coin',
    iconColor: 'bg-blue-500',
    allowedNetworks: ['HyperEVM', 'Arbitrum'],
  },
  {
    symbol: 'USDH',
    name: 'Hyperliquid USD',
    iconColor: 'bg-teal-500',
    allowedNetworks: ['HyperEVM', 'Arbitrum'],
  },
  {
    symbol: 'BNB',
    name: 'Binance Coin',
    iconColor: 'bg-yellow-500 text-black',
    allowedNetworks: ['BSC Mainnet'],
  },
];

const formatBalance = (val: string) => {
  const num = parseFloat(val);
  return isNaN(num) ? '0.00' : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
};

export default function DepositModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: Dispatch<SetStateAction<boolean>>;
}) {
  const [step, setStep] = useState<'select-token' | 'deposit-form'>('select-token');
  const [selectedToken, setSelectedToken] = useState<TokenOption | null>(null);

  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [isNetworkDropdownOpen, setIsNetworkDropdownOpen] = useState(false);
  const networkDropdownRef = useRef<HTMLDivElement>(null);

  useOnClickOutside(networkDropdownRef, () => setIsNetworkDropdownOpen(false));

  const { authenticated } = usePrivy();
  const { balance, depositFromHyperEVM, isLoading, refetch, loadingBalance } = useDepositTransfer(
    selectedToken?.symbol,
    selectedNetwork,
  );
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('select-token');
      setSelectedToken(null);
      setAmount('');
      setSelectedNetwork('');
      setIsNetworkDropdownOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (step === 'deposit-form' && selectedToken) {
      refetch();
    }
  }, [step, selectedToken, refetch]);

  const handleSelectToken = (token: TokenOption) => {
    setSelectedToken(token);
    // Default to the first allowed network
    setSelectedNetwork(token.allowedNetworks[0]);
    setStep('deposit-form');
    setAmount('');
  };

  const handleBack = () => {
    setStep('select-token');
    setAmount('');
    setSelectedNetwork('');
  };

  const onMax = () => setAmount(balance);

  const { wallets } = useWallets();

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) return;

    try {
      const wallet = wallets[0];
      const provider = await wallet.getEthereumProvider();

      if (selectedNetwork === 'HyperEVM') {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x3e7' }], // 999
        });
      } else if (selectedNetwork === 'Arbitrum') {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0xa4b1' }], // 42161
        });
      } else if (selectedNetwork === 'BSC Mainnet') {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x38' }], // 56
        });
      }

      await depositFromHyperEVM(amount);
      toast.success('Deposit initiated successfully');
      onClose(false);
    } catch (e: any) {
      console.error(e);
      if (e?.code === 'ACTION_REJECTED') toast.error('Transaction rejected by user');
      else toast.error(e.message || 'Deposit failed');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 pb-[calc(3.5rem+env(safe-area-inset-bottom))] backdrop-blur-sm md:items-center md:pb-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-h-[90dvh] w-full max-w-[520px] overflow-y-auto rounded-t-2xl border border-[#454545]/50 bg-[#0D0D0F] p-6 shadow-2xl md:w-xl md:rounded-lg">
            {/* Header */}
            <div className="mb-6 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                {step === 'deposit-form' && (
                  <button
                    onClick={handleBack}
                    className="group rounded-full p-1 transition-colors hover:bg-white/10">
                    <ArrowLeft
                      size={20}
                      className="text-white/50 transition-colors group-hover:text-white"
                    />
                  </button>
                )}
                <h1 className="text-[18px] leading-none font-bold text-white">
                  {step === 'select-token' ? 'Deposit Asset' : `Deposit ${selectedToken?.symbol}`}
                </h1>
              </div>
              <button
                onClick={() => onClose(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-transparent text-white/50 transition-colors hover:bg-white/10 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="relative min-h-[200px]">
              {/* STEP 1: TOKEN SELECTION */}
              {step === 'select-token' && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-2">
                  <p className="mb-2 text-xs font-medium tracking-wide text-[#727272] uppercase">Select Asset</p>
                  {TOKEN_OPTIONS.map((token) => (
                    <div
                      key={token.symbol}
                      onClick={() => handleSelectToken(token)}
                      className="group flex cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#1F1F1F] px-4 py-3 transition-all hover:border-white/10 hover:bg-[#2A2A2A]">
                      <div className="flex items-center gap-3">
                        <TokenIcon symbol={token?.symbol} />
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-white transition-colors group-hover:text-[#00FF26]">
                            {token.symbol}
                          </span>
                          <span className="text-xs text-white/50">{token.name}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <ChevronRight
                          size={16}
                          className="text-white/20 transition-colors group-hover:text-white"
                        />
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* STEP 2: DEPOSIT FORM */}
              {step === 'deposit-form' && selectedToken && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}>
                  {/* Amount Input */}
                  <div className="mb-6">
                    <label className="mb-1.5 block text-xs font-bold tracking-wide text-[#727272] uppercase">
                      Amount ({selectedToken.symbol})
                    </label>
                    <div className="border-default relative flex h-[64px] w-full items-center rounded-md border bg-[#1F1F1F] px-4 transition-colors focus-within:border-white/20">
                      <input
                        value={amount}
                        type="number"
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-transparent text-xl font-bold text-white outline-none placeholder:text-[#727272]/50"
                      />
                      <div className="flex flex-col items-end gap-1">
                        <button
                          onClick={onMax}
                          className="rounded bg-[#00FF26]/10 px-2 py-0.5 text-[10px] font-bold text-[#00FF26] transition-colors hover:bg-[#00FF26]/20">
                          MAX
                        </button>
                        {!loadingBalance && (
                          <div className="text-[11px] font-medium whitespace-nowrap text-[#727272]">
                            Available: {formatBalance(balance)}
                          </div>
                        )}
                        {loadingBalance && <InlineShimmer />}
                      </div>
                    </div>
                  </div>

                  {/* Network Dropdown */}
                  <div
                    className="relative mb-5"
                    ref={networkDropdownRef}>
                    <label className="mb-1.5 block text-xs font-bold tracking-wide text-[#727272] uppercase">
                      From Network
                    </label>
                    <button
                      onClick={() => setIsNetworkDropdownOpen(!isNetworkDropdownOpen)}
                      className="border-default flex h-[48px] w-full items-center justify-between rounded-md border bg-[#1F1F1F] px-4 transition-colors hover:bg-[#2A2A2A]">
                      <div className="flex items-center gap-2">
                        {/* Optional: Add network icon logic here if needed */}
                        <span className="text-sm font-bold text-white">{selectedNetwork}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        {authenticated ? (
                          <span className="rounded bg-[#00FF26]/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#00FF26] uppercase">
                            Connected
                          </span>
                        ) : (
                          <span className="rounded bg-white/40 px-2 py-0.5 text-[10px] font-bold tracking-wider text-gray-300 uppercase">
                            Not Connected
                          </span>
                        )}
                        <ChevronDown
                          size={16}
                          className={`text-white/50 transition-transform ${isNetworkDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </div>
                    </button>

                    {/* Dropdown Options */}
                    <AnimatePresence>
                      {isNetworkDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute top-[calc(100%+8px)] right-0 left-0 z-20 overflow-hidden rounded-md border border-[#454545]/50 bg-[#1F1F1F] shadow-xl">
                          {selectedToken.allowedNetworks.map((network) => (
                            <button
                              key={network}
                              onClick={() => {
                                setSelectedNetwork(network);
                                setIsNetworkDropdownOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-4 py-3 text-sm font-bold transition-colors ${
                                selectedNetwork === network
                                  ? 'bg-white/10 text-white'
                                  : 'text-white/50 hover:bg-white/5 hover:text-white'
                              }`}>
                              {network}
                              {selectedNetwork === network && authenticated && (
                                <div className="h-2 w-2 rounded-full bg-[#00FF26] shadow-[0_0_8px_#00FF26]" />
                              )}
                              {selectedNetwork === network && !authenticated && (
                                <div className="h-2 w-2 rounded-full bg-[#A9A9A9] shadow-[0_0_8px_#A9A9A9]" />
                              )}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    onClick={handleDeposit}
                    disabled={isLoading || !amount || parseFloat(amount) <= 0}
                    className="border-default flex h-[48px] w-full items-center justify-center gap-2 rounded-md border bg-white text-sm font-bold text-black uppercase transition-all hover:bg-white/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
                    {isLoading ? (
                      <>
                        <Loader2
                          size={16}
                          className="animate-spin"
                        />
                        CONFIRMING...
                      </>
                    ) : (
                      'Deposit to Spot'
                    )}
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
