'use client';

import { ClientPortal } from '@/components/common/ClientPortal';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowDownCircle, CheckCircle, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';

export type BridgeModalStep =
  | 'idle'
  | 'wrapping'
  | 'approving'
  | 'bridging'
  | 'delivering'
  | 'unwrapping'
  | 'success'
  | 'error';

export type BridgeModalErrorStep = 'wrap' | 'approval' | 'bridge' | 'delivery' | 'unwrap' | null;

export type BridgeModalError = { step: BridgeModalErrorStep; message: string };

type TokenLike = {
  symbol: string;
  name: string;
  iconSvg: string;
  chain?: string;
};

type ChainKey = 'solana' | 'hyperevm' | 'bsc' | 'hypercore';

const CHAIN_META: Record<ChainKey, { label: string; iconUrl: string }> = {
  solana: {
    label: 'Solana',
    iconUrl: 'https://dd.dexscreener.com/ds-data/chains/solana.png',
  },
  hyperevm: {
    label: 'HyperEVM',
    iconUrl: 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png',
  },
  bsc: {
    label: 'BSC',
    iconUrl: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
  },
  hypercore: {
    label: 'Hyperliquid',
    iconUrl: 'https://app.debridge.com/assets/images/chain/hyperliquid.svg',
  },
};

export const BridgeConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,

  fromToken,
  toToken,
  amountIn,

  gasText,
  routeText,

  needsWrap,
  needsApproval,
  isApproved,

  currentStep,
  error,

  txHash,
  deliveryStatus,

  disabled,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;

  fromToken: TokenLike | null;
  toToken: TokenLike | null;
  amountIn: string;

  gasText?: string;
  routeText?: string;

  needsWrap?: boolean;
  needsApproval?: boolean;
  isApproved?: boolean;

  currentStep: BridgeModalStep;
  error: BridgeModalError;

  txHash?: string | null;
  deliveryStatus?: string | null;

  disabled?: boolean;
}) => {
  const [showMore, setShowMore] = useState(false);

  const canClose =
    currentStep !== 'wrapping' &&
    currentStep !== 'approving' &&
    currentStep !== 'bridging' &&
    currentStep !== 'delivering' &&
    currentStep !== 'unwrapping';

  useEffect(() => {
    if (!isOpen) {
      setShowMore(false);
    }
  }, [isOpen]);

  const title = useMemo(() => {
    if (currentStep === 'success') return 'Bridge Successful!';
    return "You're Bridging";
  }, [currentStep]);

  const buttonLabel = useMemo(() => {
    if (currentStep === 'error') return 'Retry';
    if (currentStep === 'success') return 'Success!';
    if (currentStep === 'wrapping') return 'Wrapping...';
    if (currentStep === 'approving') return 'Approving...';
    if (currentStep === 'bridging') return 'Bridging...';
    if (currentStep === 'delivering') return 'Waiting delivery...';
    if (currentStep === 'unwrapping') return 'Unwrapping...';

    // idle
    if (needsWrap) return 'Bridge';
    if (needsApproval && !isApproved) return 'Approve';
    return 'Bridge';
  }, [currentStep, needsWrap, needsApproval, isApproved]);

  const isButtonDisabled =
    (disabled && currentStep !== 'success') ||
    currentStep === 'wrapping' ||
    currentStep === 'approving' ||
    currentStep === 'bridging' ||
    currentStep === 'delivering' ||
    currentStep === 'unwrapping';

  const scanUrl = txHash ? `https://layerzeroscan.com/tx/${txHash}` : null;

  const StepRow = ({
    label,
    hint,
    active,
    complete,
    isError,
  }: {
    label: string;
    hint?: string;
    active: boolean;
    complete: boolean;
    isError: boolean;
  }) => {
    return (
      <div className="flex items-center gap-2">
        <motion.div
          animate={{
            boxShadow: active ? '0 0 20px rgba(5, 165, 255, 0.6)' : '0 0 0px rgba(5, 165, 255, 0)',
            scale: active ? 1.05 : 1,
          }}
          transition={{ duration: 0.3 }}
          className="border-default rounded-full border p-2">
          <div className="h-2 w-2 rounded-full bg-white/70" />
        </motion.div>

        <div className="flex-1">
          <motion.p
            animate={{
              color: isError ? '#EF4444' : active || complete ? '#FFFFFF' : '#9CA3AF',
            }}
            className="text-sm font-semibold tracking-wide">
            {label}
          </motion.p>

          <AnimatePresence mode="wait">
            {!!hint && !complete && !isError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}>
                <p className="text-xs font-medium tracking-wide">{hint}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
          {active && !isError && (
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

          {complete && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="text-green-500">
              <CheckCircle size={16} />
            </motion.span>
          )}

          {isError && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="text-red-500">
              <AlertCircle size={16} />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderTokenIcon = (token: TokenLike | null) => {
    if (!token?.iconSvg) return null;

    const key = (token.chain || '') as ChainKey;
    const chainMeta = key && (key in CHAIN_META ? CHAIN_META[key] : null);

    return (
      <div className="relative inline-block h-8 w-8">
        <img
          src={token.iconSvg}
          alt={token.symbol}
          className="h-8 w-8 rounded-full"
        />
        {chainMeta && (
          <img
            src={chainMeta.iconUrl}
            alt={chainMeta.label}
            title={chainMeta.label}
            className="main-bg absolute -right-1 -bottom-1 h-3 w-3 rounded-full ring-1 ring-black/60"
          />
        )}
      </div>
    );
  };

  // derive per-step state
  const wrapActive = currentStep === 'wrapping';
  const wrapComplete = !needsWrap || (currentStep !== 'idle' && currentStep !== 'wrapping' && error.step !== 'wrap');
  const wrapError = error.step === 'wrap';

  const approvalRelevant = !!needsApproval;
  const approvalActive = currentStep === 'approving';
  const approvalComplete =
    !approvalRelevant ||
    !!isApproved ||
    (currentStep !== 'idle' && currentStep !== 'approving' && error.step !== 'approval');
  const approvalError = error.step === 'approval';

  const bridgeActive = currentStep === 'bridging';
  const bridgeComplete = currentStep === 'delivering' || currentStep === 'unwrapping' || currentStep === 'success';
  const bridgeError = error.step === 'bridge';

  const deliveryActive = currentStep === 'delivering';
  const deliveryComplete = currentStep === 'unwrapping' || currentStep === 'success';
  const deliveryError =
    error.step === 'delivery' || (typeof deliveryStatus === 'string' && deliveryStatus.toUpperCase() === 'FAILED');

  // Unwrap step: only when HBNB -> BNB on BSC
  const fromSymbol = (fromToken?.symbol || '').toUpperCase();
  const toSymbol = (toToken?.symbol || '').toUpperCase();
  const showUnwrapStep =
    fromSymbol === 'HBNB' && toSymbol === 'BNB' && !!toToken?.chain && toToken.chain.toLowerCase() === 'bsc';

  const unwrapActive = showUnwrapStep && currentStep === 'unwrapping';
  const unwrapError = error.step === 'unwrap';
  const unwrapComplete = showUnwrapStep && currentStep === 'success' && !unwrapError;

  const handleBackdropClose = () => {
    if (canClose) onClose();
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
              if (e.target === e.currentTarget) handleBackdropClose();
            }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', duration: 0.35 }}
              className="border-default card-bg w-[92vw] max-w-md rounded-xl border p-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <motion.h2
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="text-lg font-semibold text-white">
                  {title}
                </motion.h2>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleBackdropClose}
                  disabled={!canClose}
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
                className="border-default card-bg mt-3 mb-2 flex items-center justify-between rounded-md border px-4 py-2">
                <div className="space-y-0.5">
                  <p className="text-xl font-semibold tracking-wide text-white">
                    {amountIn || '0'} {fromToken?.symbol ?? '—'}
                  </p>
                  <p className="text-muted text-sm font-medium tracking-wider">{fromToken?.name ?? ''}</p>
                </div>

                <div className="flex items-center gap-2">{renderTokenIcon(fromToken)}</div>
              </motion.div>

              {/* Arrow Divider */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-2 flex items-center justify-between">
                <span className="border-default w-full border-b" />
                <ArrowDownCircle
                  className="mx-2 -my-1 text-white/40"
                  size={34}
                />
                <span className="border-default w-full border-b" />
              </motion.div>

              {/* Token Out */}
              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="border-default card-bg mb-2 flex items-center justify-between rounded-md border px-4 py-2">
                <div className="space-y-0.5">
                  <p className="text-xl font-semibold tracking-wide text-white">
                    {' '}
                    {amountIn || '0'} {toToken?.symbol ?? '—'}
                  </p>
                  <p className="text-muted text-sm font-medium tracking-wider">{toToken?.name ?? ''}</p>
                </div>

                <div className="flex items-center gap-2">{renderTokenIcon(toToken)}</div>
              </motion.div>

              {/* Steps */}
              <div className="mt-3 space-y-3">
                {needsWrap && (
                  <StepRow
                    label={
                      wrapActive
                        ? 'Wrapping in wallet'
                        : wrapComplete
                          ? 'Wrapped'
                          : wrapError
                            ? 'Wrap failed'
                            : 'Wrap BNB → WBNB'
                    }
                    hint={wrapActive ? 'Confirm wrap in your wallet' : undefined}
                    active={wrapActive}
                    complete={wrapComplete && !wrapError}
                    isError={wrapError}
                  />
                )}

                {approvalRelevant && (
                  <StepRow
                    label={
                      approvalActive
                        ? 'Approving in wallet'
                        : approvalComplete
                          ? 'Approved'
                          : approvalError
                            ? 'Approval failed'
                            : 'Approve token'
                    }
                    hint={
                      approvalActive
                        ? 'Confirm approval in your wallet'
                        : !approvalComplete
                          ? 'Why approval? The bridge contract needs spending permission.'
                          : undefined
                    }
                    active={approvalActive}
                    complete={approvalComplete && !approvalError}
                    isError={approvalError}
                  />
                )}

                <StepRow
                  label={
                    bridgeActive
                      ? 'Sending Bridge Tx'
                      : bridgeComplete
                        ? 'Bridge Tx Sent'
                        : bridgeError
                          ? 'Bridge Tx Failed'
                          : 'Send Bridge Tx'
                  }
                  hint={bridgeActive ? 'Confirm transaction in your wallet' : undefined}
                  active={bridgeActive}
                  complete={bridgeComplete && !bridgeError}
                  isError={bridgeError}
                />

                <StepRow
                  label={
                    deliveryActive
                      ? `LayerZero Delivery${deliveryStatus ? `: ${deliveryStatus}` : ''}`
                      : deliveryComplete
                        ? 'Delivered'
                        : deliveryError
                          ? 'Delivery failed'
                          : 'Await delivery'
                  }
                  hint={deliveryActive ? 'This can take a bit depending on relayers.' : undefined}
                  active={deliveryActive}
                  complete={deliveryComplete && !deliveryError}
                  isError={deliveryError}
                />

                {showUnwrapStep && (
                  <StepRow
                    label={
                      unwrapActive
                        ? 'Unwrapping on BSC'
                        : unwrapComplete
                          ? 'Unwrapped to BNB'
                          : unwrapError
                            ? 'Unwrap failed'
                            : 'Unwrap WBNB → BNB'
                    }
                    hint={unwrapActive ? 'Final step: confirm unwrap in your wallet.' : undefined}
                    active={unwrapActive}
                    complete={unwrapComplete && !unwrapError}
                    isError={unwrapError}
                  />
                )}
              </div>

              {/* Error box */}
              <AnimatePresence>
                {currentStep === 'error' && !!error.message && (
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
                        <p className="text-xs font-semibold text-red-500">Bridge Error</p>
                        <p className="text-xs text-red-400">{error.message}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Show more */}
              <div
                className="mt-3 mb-1 flex cursor-pointer items-center justify-between"
                onClick={() => setShowMore((s) => !s)}>
                <span className="border-default w-full border-b" />
                <p className="text-muted text-xxs ml-2 font-medium tracking-wide whitespace-nowrap uppercase">
                  Show {showMore ? 'Less' : 'More'}
                </p>
                <span className="border-default ml-2 w-full border-b" />
              </div>

              <AnimatePresence>
                {showMore && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden">
                    <div className="border-default card-bg mt-2 space-y-2 rounded-md border p-3 text-xs text-white/80">
                      {!!routeText && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-white/60">Route</span>
                          <span className="font-medium uppercase">{routeText}</span>
                        </div>
                      )}
                      {!!gasText && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-white/60">Est. Gas</span>
                          <span className="font-medium">{gasText}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* CTA */}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={onClose}
                  disabled={!canClose}
                  className={twMerge(
                    'border-default hover:bg:white/5 w-1/2 rounded-md border bg-transparent py-2 text-sm font-semibold text-white/80',
                    !canClose && 'cursor-not-allowed opacity-50',
                  )}>
                  Close
                </button>

                <button
                  onClick={currentStep !== 'success' ? onConfirm : onClose}
                  disabled={isButtonDisabled}
                  className={twMerge(
                    'w-1/2 rounded-md bg-[#F5F5F5] py-2 text-sm font-semibold text-black uppercase',
                    isButtonDisabled && 'cursor-not-allowed opacity-50',
                  )}>
                  {currentStep === 'error' ? (
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw size={14} />
                      Retry
                    </span>
                  ) : (
                    buttonLabel
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
