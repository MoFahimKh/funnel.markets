import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Fuel } from 'lucide-react';
import React, { useState } from 'react';

type Direction = 'SOLANA_TO_EVM' | 'EVM_TO_SOLANA' | 'BSC_TO_EVM' | 'EVM_TO_BSC';

interface BridgeTransactionDetailsProps {
  direction: Direction;
  fromToken?: { symbol: string; iconSvg: string; name: string; chain: string } | null;
  toToken?: { symbol: string; iconSvg: string; name: string; chain: string } | null;
  nativeFeeLamports?: bigint;
  nativeFeeWei?: bigint;
  quoting?: boolean;
  evmNativeSymbol?: string;
}

const SUB: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

export const formatPriceWithSubscriptBridge = (value: any, defaultVal: string | null = 'N/A') => {
  if (value == null || isNaN(value) || value === 0) {
    return defaultVal;
  }
  const absValue = Math.abs(value);
  if (absValue > 0 && absValue < 0.0001) {
    const sci = absValue.toExponential();
    const match = sci.match(/^([\d.]+)e-([0-9]+)$/);
    if (match) {
      const coeffStr = match[1].replace('.', '');
      const exponent = parseInt(match[2], 10);
      const zeros = exponent - 1;
      const sub = zeros
        .toString()
        .split('')
        .map((d) => SUB[d])
        .join('');
      const significantDigits = coeffStr.substring(0, 3);
      return `0.0${sub}${significantDigits}`;
    }
  }
  if (absValue < 1) {
    return absValue.toFixed(5);
  }
  if (absValue < 100) {
    return absValue.toFixed(4);
  }
  return absValue.toFixed(2);
};

export const BridgeTransactionDetails: React.FC<BridgeTransactionDetailsProps> = ({
  direction,
  fromToken,
  toToken,
  nativeFeeLamports,
  nativeFeeWei,
  quoting,
  evmNativeSymbol = 'ETH',
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const bothTokensSelected = Boolean(fromToken && toToken);

  let feeText = '0';
  if (quoting) {
    feeText = '…';
  } else if (direction === 'SOLANA_TO_EVM') {
    const lamports = nativeFeeLamports ?? BigInt(0);
    const solNum = parseFloat(ethers.formatUnits(lamports, 9));
    const formatted = formatPriceWithSubscriptBridge(solNum, '0');
    feeText = `~${formatted} SOL`;
  } else {
    const wei = nativeFeeWei ?? BigInt(0);
    const ethNum = parseFloat(ethers.formatUnits(wei, 18));
    const formatted = formatPriceWithSubscriptBridge(ethNum, '0');
    feeText = `~${formatted} ${evmNativeSymbol}`;
  }

  const fromChainBadge =
    fromToken?.symbol === 'WBNB' || fromToken?.symbol === 'BNB'
      ? 'https://dd.dexscreener.com/ds-data/chains/bsc.png'
      : (fromToken?.symbol === 'TOKABU' && fromToken?.chain === 'solana') ||
          (fromToken?.symbol === 'USDUC' && fromToken?.chain === 'solana')
        ? 'https://dd.dexscreener.com/ds-data/chains/solana.png'
        : 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png';

  const toChainBadge =
    toToken?.symbol === 'WBNB'
      ? 'https://dd.dexscreener.com/ds-data/chains/bsc.png'
      : (toToken?.symbol === 'TOKABU' && toToken?.chain === 'solana') ||
          (toToken?.symbol === 'USDUC' && toToken?.chain === 'solana')
        ? 'https://dd.dexscreener.com/ds-data/chains/solana.png'
        : 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png';

  return (
    <div className="border-default overflow-hidden rounded-lg border bg-[#1F1F1F]">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-2 rounded-md border border-[#454545]/50 bg-[#2B2B2B] px-2 py-1">
          <span className="text-xs font-medium text-white">{bothTokensSelected ? feeText : '0 HYPE'}</span>
          <Fuel
            className="h-4 w-4 text-white"
            size={13}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            className={`flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors ${
              bothTokensSelected ? 'hover:bg-white/5' : 'cursor-not-allowed opacity-50'
            }`}
            onClick={() => bothTokensSelected && setIsExpanded(!isExpanded)}
            disabled={!bothTokensSelected}>
            <span className="text-xs font-medium text-white">Routing</span>
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}>
              <ChevronDown
                color="#fff"
                fill="#fff"
                size={14}
              />
            </motion.div>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && bothTokensSelected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-[#454545]/50 bg-[#1F1F1F]">
            <div className="p-4">
              <div className="flex items-center justify-center">
                <div className="flex flex-col items-center justify-center gap-1">
                  <div className="flex items-center gap-2">
                    <div className="relative h-8 w-8">
                      <img
                        src={fromToken?.iconSvg}
                        alt={fromToken?.symbol || 'TOKEN'}
                        className="h-8 w-8 rounded-full"
                      />
                      <div className="absolute right-[-2px] bottom-[-2px] flex h-4 w-4 items-center justify-center rounded-full bg-[#1F1F1F]">
                        <img
                          src={fromChainBadge}
                          alt="from-chain"
                          className="h-3 w-3 rounded-full"
                        />
                      </div>
                    </div>
                    <span className="text-sm text-white">{fromToken?.symbol || 'TOKEN'}</span>
                  </div>
                  <span className="mt-1 text-xs text-gray-400 uppercase">{fromToken?.chain || 'Token'}</span>
                </div>

                <div className="mx-4 h-px flex-1 bg-gray-400"></div>

                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                  <img
                    src="/assets/images/funnelWhite.svg"
                    alt="Funnel"
                    className="h-4 w-4"
                  />
                </div>

                <div className="mx-4 h-px flex-1 bg-gray-400"></div>

                <div className="flex flex-col items-center justify-center gap-1">
                  <div className="flex items-center gap-2">
                    <div className="relative h-8 w-8">
                      <img
                        src={toToken?.iconSvg}
                        alt={toToken?.symbol || 'TOKEN'}
                        className="h-8 w-8 rounded-full"
                      />
                      <div className="absolute right-[-2px] bottom-[-2px] flex h-4 w-4 items-center justify-center rounded-full bg-[#1F1F1F]">
                        <img
                          src={toChainBadge}
                          alt="to-chain"
                          className="h-3 w-3 rounded-full"
                        />
                      </div>
                    </div>
                    <span className="text-sm text-white">{toToken?.symbol || 'TOKEN'}</span>
                  </div>
                  <span className="mt-1 text-xs text-gray-400 uppercase">{toToken?.chain || 'Token'}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
