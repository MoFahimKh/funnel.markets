import { BridgeToken } from '@/app/(pages)/bridge/page';
import { Token } from '@/components/common/navigations/header/tokensDropDown.component';
import { formatPriceWithSubscriptBridge } from '@/utils/formatNumbers';
import { ChevronDown } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { TokenModal } from './TokenModal.component';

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

interface AmountInputProps {
  amount: string;
  onAmountChange: (value: string) => void;
  token: Token | null;
  placeholder?: string;
}

const AmountInput: React.FC<AmountInputProps> = ({ amount, onAmountChange, token, placeholder = '0.0' }) => (
  <div className="flex w-full max-w-[300px] min-w-[140px] flex-col items-end justify-between px-3">
    <input
      type="number"
      value={amount}
      onChange={(e) => onAmountChange(e.target.value)}
      placeholder={placeholder}
      className="w-full border-none bg-transparent text-right text-3xl font-semibold text-white outline-none placeholder:text-[#727272] md:text-[40px]"
    />
  </div>
);

interface BridgeTokenSectionProps {
  token: BridgeToken | null;
  onTokenSelect: (token: BridgeToken) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  tokens: BridgeToken[];
  showMaxButton?: boolean;
  onMaxClick?: () => void;
  label: string;
  readOnly?: boolean;
  balanceOverride?: string;
  disabledBySelection?: BridgeToken | null;
}

/**
 * Decide if a token option should be hidden based on the counterpart
 * selected on the other side of the bridge.
 *
 * Rules:
 * - Never show the exact same token (same chain + symbol) on the opposite side.
 * - If WBNB (BSC) is selected on one side, hide BNB (BSC) on the other, and vice versa.
 * - If HBNB (hypercore) is selected on one side, hide HBNB (hyperevm) on the other, and vice versa.
 */
const shouldHideTokenByCounterpart = (option: BridgeToken, counterpart?: BridgeToken | null): boolean => {
  if (!counterpart) return false;

  const optSym = option.symbol.toUpperCase();
  const optChain = option.chain;
  const cpSym = counterpart.symbol.toUpperCase();
  const cpChain = counterpart.chain;

  // 1) Hide exact same token on the opposite side
  if (optSym === cpSym && optChain === cpChain) return true;

  // 2) WBNB / BNB pair must not face each other
  const isBnbPairBlocked =
    // counterpart is WBNB on BSC → hide BNB (BSC)
    (optSym === 'BNB' && optChain === 'bsc' && cpSym === 'WBNB' && cpChain === 'bsc') ||
    // counterpart is BNB on BSC → hide WBNB (BSC)
    (optSym === 'WBNB' && optChain === 'bsc' && cpSym === 'BNB' && cpChain === 'bsc');

  if (isBnbPairBlocked) return true;

  // 3) HBNB (hypercore) ↔ HBNB (hyperevm) must not face each other
  const isHbnbCrossChainBlocked =
    optSym === 'HBNB' &&
    cpSym === 'HBNB' &&
    ((optChain === 'hypercore' && cpChain === 'hyperevm') || (optChain === 'hyperevm' && cpChain === 'hypercore'));

  if (isHbnbCrossChainBlocked) return true;

  return false;
};

export const BridgeTokenSection: React.FC<BridgeTokenSectionProps> = ({
  token,
  onTokenSelect,
  amount,
  onAmountChange,
  tokens,
  showMaxButton = false,
  onMaxClick,
  balanceOverride,
  disabledBySelection,
}) => {
  const [showModal, setShowModal] = useState(false);
  const balanceToShow = balanceOverride ?? token?.balance ?? '0';

  // Filter tokens according to the opposite-side selection rules
  const filteredTokens = useMemo(
    () => tokens.filter((t) => !shouldHideTokenByCounterpart(t, disabledBySelection ?? undefined)),
    [tokens, disabledBySelection],
  );

  const TokenSelector = () => (
    <button
      onClick={() => setShowModal(true)}
      className="flex w-fit flex-shrink-0 items-center gap-2 rounded-3xl bg-[#2B2B2B] px-3 py-2 transition-colors hover:bg-[#3B3B3B]">
      {token ? (
        <div className="flex items-center gap-2">
          <span className="relative inline-block h-6 w-6">
            <img
              src={token.iconSvg}
              alt={token.symbol}
              className="h-6 w-6 rounded-full"
            />
            <img
              src={CHAIN_META[token.chain].iconUrl}
              alt={CHAIN_META[token.chain].label}
              title={CHAIN_META[token.chain].label}
              className="main-bg absolute -right-1 -bottom-1 h-3 w-3 rounded-full ring-1 ring-black/60"
            />
          </span>
          <span className="font-medium text-white">{token.symbol}</span>
        </div>
      ) : (
        <span className="text-sm font-semibold tracking-wide text-white">Select Token</span>
      )}
      <ChevronDown
        fill="#ffffffbd"
        color="#ffffffbd"
        className="ml-2"
        size={14}
      />
    </button>
  );

  return (
    <>
      <div className="border-default flex h-[7rem] flex-col justify-between rounded-lg border bg-[#1F1F1F] md:h-[7.5rem]">
        <div className="flex w-full items-center justify-between gap-3 px-3 pt-2">
          <TokenSelector />
          <div className="flex flex-1 justify-end">
            <AmountInput
              amount={amount}
              onAmountChange={onAmountChange}
              token={token as any}
            />
          </div>
        </div>

        <div className="flex w-full items-center justify-between px-5 pb-4">
          <span className="truncate text-xs font-medium text-white md:text-sm">
            Balance: {formatPriceWithSubscriptBridge(parseFloat(balanceToShow || '0'), '0.00')}
          </span>

          {showMaxButton && onMaxClick && (
            <button
              onClick={onMaxClick}
              className="rounded bg-[#00FF374D]/40 px-2 py-1 text-xs font-medium text-[#00FF37] transition-colors hover:bg-[#00C220]/80">
              MAX
            </button>
          )}
        </div>
      </div>

      <TokenModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        tokens={filteredTokens}
        onTokenSelect={(t) => onTokenSelect({ ...t })}
        // still pass this down in case TokenModal has its own logic
        disabledBySelection={disabledBySelection ?? null}
      />
    </>
  );
};
