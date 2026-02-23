import { SwapPageConstants } from '@/constants/swapPage';
import { formatTokenValue } from '@/utils/formatNumbers';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowDownCircle, CheckCircle, ChevronDown, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';
import { TokenIcon } from '../common/tokenIcon.component';
import { GradientText } from '../common/ui/textGradient.component';

interface ErrorState {
  step: 'approval' | 'swap' | null;
  message: string;
}

export const SwapConfirmationModal = ({
  isLiquidSwapEnable,
  isOpen,
  onClose,
  handleConfirm,
  tokenIn,
  tokenOut,
  amountIn,
  amountOut,
  amountInUSD,
  amountOutUSD,
  minReceive,
  gasUsd,
  slippagePct,
  slippageToleranceBps = 50,
  swapping,
  approving,
  wrapping,
  unwrapping,
  needsApproval,
  isApproved,
  setIsApproved,
  feeTier,
  getProvider,
  ensurePermit2Ready,
  sorMethodParams,
}: any) => {
  const [showMore, setShowMore] = useState(false);
  const [currentStep, setCurrentStep] = useState<'idle' | 'approving' | 'approved' | 'swapping' | 'success' | 'error'>(
    'idle',
  );

  const [localApproving, setLocalApproving] = useState(false);
  const [autoSwapTrigger, setAutoSwapTrigger] = useState(false);
  const [localSwapping, setLocalSwapping] = useState(false);
  const [error, setError] = useState<ErrorState>({ step: null, message: '' });

  const minReceivedText = useMemo(() => {
    const out = Number(amountOut);
    if (!Number.isFinite(out) || out <= 0) return '—';
    const min = out * (1 - (slippageToleranceBps ?? 0) / 10_000);
    return min.toFixed(6).replace(/\.?0+$/, '');
  }, [amountOut, slippageToleranceBps]);

  const { HYPE_NATIVE_ID, ERC20_ABI, SWAP_ROUTER, LIQUID_SWAP_ROUTER } = SwapPageConstants;

  useEffect(() => {
    if (currentStep === 'swapping' || currentStep === 'approving') return;
    if (isOpen) {
      setError({ step: null, message: '' });
      setLocalApproving(false);
      setLocalSwapping(false);

      if (currentStep !== 'success' && currentStep !== 'error') {
        if (isApproved) {
          setCurrentStep('approved');
        } else if (needsApproval) {
          setCurrentStep('idle');
        } else {
          setCurrentStep('approved');
        }
      }
    } else {
      setError({ step: null, message: '' });
      setCurrentStep('idle');
    }
  }, [isOpen, needsApproval, isApproved]);

  const handleApprove = async () => {
    try {
      setError({ step: null, message: '' });
      setLocalApproving(true);
      setCurrentStep('approving');

      const provider = await getProvider();
      const signer = await provider.getSigner();

      const isNativeIn = tokenIn.address === HYPE_NATIVE_ID;
      if (isNativeIn) {
        setIsApproved(true);
        setAutoSwapTrigger(true);
        return;
      }

      const inAddr = tokenIn.address as string;
      const decIn = tokenIn.decimals ?? 18;
      const amountInWei = ethers.parseUnits(amountIn, decIn);

      if (isLiquidSwapEnable) {
        const erc20 = new ethers.Contract(inAddr, ERC20_ABI, signer);
        const txA = await erc20.approve(LIQUID_SWAP_ROUTER, ethers.MaxUint256);
        await txA.wait();
      } else if (sorMethodParams?.to) {
        await ensurePermit2Ready(inAddr, amountInWei);
      } else {
        const erc20 = new ethers.Contract(inAddr, ERC20_ABI, signer);
        const txA = await erc20.approve(SWAP_ROUTER, ethers.MaxUint256);
        await txA.wait();
      }

      setIsApproved(true);
      setLocalApproving(false);
      setCurrentStep('approved');

      toast.success('Token Approved! Requesting swap...');
      setAutoSwapTrigger(true);
    } catch (e: any) {
      console.error('Approval error:', e);
      setLocalApproving(false);
      setError({ step: 'approval', message: e?.message || 'Approval failed' });
      setCurrentStep('error');
    }
  };

  useEffect(() => {
    if (autoSwapTrigger && isApproved && currentStep === 'approved' && !localSwapping) {
      setAutoSwapTrigger(false);
      handleSwap();
    }
  }, [autoSwapTrigger, isApproved, currentStep, localSwapping]);

  const handleSwap = async () => {
    if (localSwapping) return;

    setError({ step: null, message: '' });
    setLocalSwapping(true);
    setCurrentStep('swapping');

    try {
      await handleConfirm();

      setLocalSwapping(false);
      setCurrentStep('success');

      setTimeout(() => {
        onClose();
      }, 4000);
    } catch (e: any) {
      console.error('Swap error caught in modal:', e);
      setLocalSwapping(false);

      const isUserRejection = e?.code === 'ACTION_REJECTED' || e?.code === 4001 || /user rejected/i.test(e?.message);

      setError({
        step: 'swap',
        message: isUserRejection ? 'Transaction was rejected in wallet.' : e?.reason || e?.message || 'Swap failed',
      });

      setCurrentStep('error');
    }
  };

  const handleMainAction = async () => {
    if (currentStep === 'error') {
      if (error.step === 'approval') {
        await handleApprove();
      } else if (error.step === 'swap') {
        await handleSwap();
      }
    } else if (!needsApproval || isApproved) {
      await handleSwap();
    } else {
      await handleApprove();
    }
  };

  const getButtonLabel = () => {
    if (currentStep === 'error') return 'Retry';
    if (currentStep === 'success') return 'Success!';
    if (localApproving || currentStep === 'approving') return 'Approving...';
    if (localSwapping || currentStep === 'swapping') return 'Swapping...';
    if (swapping) return 'Swapping...';
    if (approving) return 'Approving...';
    if (wrapping) return 'Wrapping...';
    if (unwrapping) return 'Unwrapping...';
    if (!needsApproval) return 'Swap';
    if (!isApproved) return 'Approve';
    return 'Swap';
  };

  const isButtonDisabled =
    currentStep === 'success' ||
    (localApproving && currentStep !== 'error') ||
    (localSwapping && currentStep !== 'error') ||
    currentStep === 'approving' ||
    currentStep === 'swapping' ||
    (swapping && currentStep !== 'error') ||
    (approving && currentStep !== 'error') ||
    wrapping ||
    unwrapping;

  const feePercent = feeTier ? (feeTier / 10000).toFixed(2) : '0.30';
  const feeUSD = amountInUSD ? (amountInUSD * (Number(feePercent) / 100)).toFixed(6) : '0';

  const handleClose = () => {
    if (currentStep !== 'approving' && currentStep !== 'swapping') {
      onClose();
    }
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleClose();
            }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="border-default rounded-default w-full max-w-md border bg-gradient-to-b from-[#0D0D0F] via-[#0A0A0C] to-[#00001ccb] px-6 py-4">
              <div className="mb-4 flex items-start justify-between">
                <motion.h2
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="text-lg font-semibold text-white">
                  {currentStep === 'success' ? 'Swap Successful!' : "You're Swapping"}
                </motion.h2>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleClose}
                  disabled={currentStep === 'approving' || currentStep === 'swapping'}
                  className="disabled:cursor-not-allowed disabled:opacity-50">
                  <X
                    size={18}
                    className="cursor-pointer text-white transition-opacity duration-200 hover:text-gray-400"
                  />
                </motion.button>
              </div>

              {/* Token In */}
              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="border-default card-bg mb-2 flex items-center justify-between rounded-md border px-4 py-2">
                <div className="space-y-0.5">
                  <p className="text-xl font-semibold tracking-wide text-white">
                    {formatTokenValue(amountIn, '0.00', 8, 3, false, true) || '0'} {tokenIn.symbol}
                  </p>
                  <p className="text-muted text-sm font-medium tracking-wider">
                    ${formatTokenValue(amountInUSD, '0.00', 5, 3, false, true) || '0.00'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <TokenIcon
                    symbol={tokenIn.symbol}
                    size={10}
                  />
                </div>
              </motion.div>

              {/* Arrow Divider */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-2 flex items-center justify-between">
                <span className="border-default w-full border-b"></span>
                <ArrowDownCircle
                  className="mx-2 -my-1 text-white/40"
                  size={34}
                />
                <span className="border-default w-full border-b"></span>
              </motion.div>

              {/* Token Out */}
              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="border-default card-bg mb-2 flex items-center justify-between rounded-md border px-4 py-2">
                <div className="space-y-0.5">
                  <p className="text-xl font-semibold tracking-wide text-white">
                    {formatTokenValue(amountOut, '0.00', 8, 3, false, true) || '0'} {tokenOut.symbol}
                  </p>
                  <p className="text-muted text-sm font-medium tracking-wider">
                    ${formatTokenValue(amountOutUSD, '0.00', 5, 3, false, true) || '0.00'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <TokenIcon
                    symbol={tokenOut.symbol}
                    size={10}
                  />
                </div>
              </motion.div>

              {/* Transaction States */}
              {(needsApproval || currentStep !== 'idle') && (
                <TransactionalStates
                  needsApproval={needsApproval}
                  isApproved={isApproved}
                  currentStep={currentStep}
                  tokenIn={tokenIn}
                  localApproving={localApproving}
                  localSwapping={localSwapping}
                  error={error}
                />
              )}

              {/* Error Display */}
              <AnimatePresence>
                {currentStep === 'error' && error.message && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden">
                    <div className="mt-3 flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3">
                      <AlertCircle
                        size={14}
                        className="mt-0.5 flex-shrink-0 text-red-500"
                      />
                      <div className="flex-1 space-y-1">
                        <p className="text-xs font-semibold text-red-500">
                          {error.step === 'approval' ? 'Approval Error' : 'Swap Error'}
                        </p>
                        <p className="text-xs text-red-400">{error.message}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Show More Toggle */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-2 mb-1 flex cursor-pointer items-center justify-between"
                onClick={() => setShowMore(!showMore)}>
                <span className="border-default w-full border-b"></span>
                <p className="text-muted text-xxs ml-2 font-medium tracking-wide whitespace-nowrap uppercase">
                  Show {showMore ? 'less' : 'more'}
                </p>
                <motion.div
                  animate={{ rotate: showMore ? 180 : 0 }}
                  transition={{ duration: 0.3 }}>
                  <ChevronDown
                    className="-my-1 mr-2 ml-1 text-white/50"
                    size={14}
                    strokeWidth={2}
                  />
                </motion.div>
                <span className="border-default w-full border-b"></span>
              </motion.div>

              {/* Details */}
              <AnimatePresence>
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mb-4 space-y-2 overflow-hidden">
                  {/* <div className="flex items-center justify-between text-[11px] font-medium tracking-wider uppercase">
                    <p>Fee ({feePercent}%)</p>
                    <p>{feeUSD ? `$${feeUSD}` : '<$0.01'}</p>
                  </div> */}
                  <div className="flex items-center justify-between text-[11px] font-medium tracking-wider uppercase">
                    <p>Network cost</p>
                    <p>${gasUsd?.toFixed(5) || '0.00'}</p>
                  </div>
                  <AnimatePresence>
                    {showMore && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="space-y-2 overflow-hidden">
                        {minReceive !== null && (
                          <div className="flex items-center justify-between text-[11px] font-medium tracking-wider uppercase">
                            <p>Minimum received</p>
                            <p>
                              {minReceivedText} {tokenOut.symbol}
                            </p>
                          </div>
                        )}
                        {slippagePct !== null && (
                          <div className="flex items-center justify-between text-[11px] font-medium tracking-wider uppercase">
                            <p>Slippage</p>
                            <p>{slippagePct.toFixed(2)}%</p>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </AnimatePresence>

              {/* Action Button */}
              <motion.button
                whileHover={{ scale: isButtonDisabled ? 1 : 1.02 }}
                whileTap={{ scale: isButtonDisabled ? 1 : 0.98 }}
                onClick={handleMainAction}
                disabled={isButtonDisabled}
                className={twMerge(
                  'w-full rounded-md py-2 text-sm font-semibold tracking-wide capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                  currentStep === 'success'
                    ? 'bg-green-500 text-white !opacity-100'
                    : currentStep === 'error'
                      ? 'bg-yellow-500 text-black'
                      : 'bg-white text-black',
                )}>
                {currentStep === 'success' && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center gap-2 text-white">
                    <CheckCircle size={16} />
                    {getButtonLabel()}
                  </motion.span>
                )}
                {currentStep === 'error' && (
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw size={16} />
                    {getButtonLabel()}
                  </span>
                )}
                {currentStep !== 'success' && currentStep !== 'error' && getButtonLabel()}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};

const TransactionalStates = ({
  needsApproval,
  isApproved,
  currentStep,
  tokenIn,
  localApproving,
  localSwapping,
  error,
}: any) => {
  const approvalActive = currentStep === 'approving' || localApproving;
  const approvalComplete = isApproved && !approvalActive;
  const approvalError = error.step === 'approval';

  const swapActive = currentStep === 'swapping' || localSwapping;
  const swapComplete = currentStep === 'success';
  const swapError = error.step === 'swap';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="mt-4">
      {needsApproval && (
        <>
          <div className="flex items-center gap-2">
            <motion.div
              animate={{
                boxShadow: approvalActive
                  ? '0 0 20px rgba(5, 165, 255, 0.6)'
                  : approvalComplete
                    ? '0 0 0px rgba(5, 165, 255, 0)'
                    : '0 0 0px rgba(5, 165, 255, 0)',
                scale: approvalActive ? 1.05 : 1,
              }}
              transition={{ duration: 0.3 }}
              className="border-default rounded-full border">
              <TokenIcon
                symbol={tokenIn.symbol}
                size={8}
              />
            </motion.div>
            <div className="flex-1">
              <motion.p
                animate={{
                  color: approvalError ? '#EF4444' : approvalActive || approvalComplete ? '#FFFFFF' : '#9CA3AF',
                }}
                className="text-sm font-semibold tracking-wide capitalize">
                {approvalActive
                  ? 'Approving in wallet'
                  : approvalComplete
                    ? 'Approved'
                    : approvalError
                      ? 'Approval failed'
                      : 'Approve token'}
              </motion.p>
              <AnimatePresence mode="wait">
                {!approvalComplete && !approvalActive && !approvalError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}>
                    <GradientText className="text-xs font-medium tracking-wide">
                      Why do I have to approve a token?
                    </GradientText>
                  </motion.div>
                )}
                {approvalActive && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}>
                    <GradientText className="text-xs font-medium tracking-wide">
                      Confirm approval in your wallet
                    </GradientText>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
              {localApproving && !approvalError && (
                <motion.div
                  initial={{ scale: 0, rotate: 0 }}
                  animate={{ scale: 1, rotate: 360 }}
                  exit={{ scale: 0 }}
                  transition={{ rotate: { duration: 1, repeat: Infinity, ease: 'linear' } }}
                  className="flex items-center justify-center">
                  <LoaderCircle
                    size={16}
                    className="text-blue-500"
                  />
                </motion.div>
              )}
              {approvalComplete && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className="font-semibold text-green-500">
                  ✓
                </motion.span>
              )}
              {approvalError && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                  <AlertCircle
                    size={16}
                    className="text-red-500"
                  />
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            className="my-0.5 ml-4 rounded-full"
            initial={{ height: 1, width: 2, backgroundColor: 'rgba(255, 255, 255, 0.3)' }}
            animate={{
              height: 16,
              width: 2,
              backgroundColor:
                swapActive || swapComplete || (approvalComplete && !approvalError)
                  ? 'rgba(255, 255, 255, 0.8)'
                  : 'rgba(255, 255, 255, 0.3)',
            }}
            transition={{ duration: 0.5 }}
          />
        </>
      )}

      <div className="flex items-center gap-2">
        <motion.div
          animate={{
            backgroundColor: swapActive || swapComplete ? '#022D92' : swapError ? '#7F1D1D' : '#727272',
            boxShadow: swapActive ? '0 0 20px rgba(5, 165, 255, 0.6)' : '0 0 0px rgba(5, 165, 255, 0)',
            scale: swapActive ? 1.05 : 1,
          }}
          transition={{ duration: 0.3 }}
          className="flex h-8 w-8 items-center justify-center rounded-full">
          <img
            src="/assets/icons/compare_arrows.svg"
            alt=""
            className="h-4 w-4"
          />
        </motion.div>
        <div className="flex-1">
          <motion.p
            animate={{
              color: swapError ? '#EF4444' : swapActive || swapComplete ? '#FFFFFF' : '#9CA3AF',
            }}
            className="text-sm font-semibold tracking-wide capitalize">
            {swapActive
              ? 'Swapping in wallet'
              : swapComplete
                ? 'Swap complete'
                : swapError
                  ? 'Swap failed'
                  : 'Swap tokens'}
          </motion.p>
          <AnimatePresence mode="wait">
            {swapActive && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}>
                <GradientText className="text-xs font-medium tracking-wide">
                  Confirm transaction in your wallet
                </GradientText>
              </motion.div>
            )}
            {!swapActive && !swapComplete && !swapError && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-muted text-xs font-medium tracking-wide">
                Execute the swap
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">
          {localSwapping && !swapError && (
            <motion.div
              initial={{ scale: 0, rotate: 0 }}
              animate={{ scale: 1, rotate: 360 }}
              exit={{ scale: 0 }}
              transition={{ rotate: { duration: 1, repeat: Infinity, ease: 'linear' } }}
              className="flex items-center justify-center">
              <LoaderCircle
                size={16}
                className="text-blue-500"
              />
            </motion.div>
          )}
          {swapComplete && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              exit={{ scale: 0 }}
              transition={{ duration: 0.5 }}
              className="font-semibold text-green-500">
              ✓
            </motion.span>
          )}
          {swapError && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
              <AlertCircle
                size={16}
                className="text-red-500"
              />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
