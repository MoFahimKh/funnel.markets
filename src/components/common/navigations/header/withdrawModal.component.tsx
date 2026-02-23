import { formatAddressShort } from '@/helper/tokenHelper';
import { motion } from 'framer-motion';
import { Fuel } from 'lucide-react';
import { useState, useEffect, useRef, useMemo } from 'react';
import { useBalance } from '@/hooks/useBalance';
import { useAllErc20Balances } from '@/hooks/useErc20Balances';
import { useTokenWithdraw } from '@/hooks/useTokenWithdraw';
import { useGasEstimation } from '@/hooks/useGasEstimation';
import {
  formatTokenValue,
  formatPriceWithSubscript,
} from '@/utils/formatNumbers';
import { ethers } from 'ethers';
import { TokensDropDown, Token } from './tokensDropDown.component';
import { handleTokenImgError } from '@/utils/helperFunctions';

const HYPE_TOKEN: Token = {
  symbol: 'HYPE',
  iconSvg: '/assets/icons/tokens/hype.svg',
  iconPng: '/assets/icons/tokens/hype.png',
  decimals: 18,
  address: '', // Use empty string for native token
  name: 'Hype',
  balance: '0',
  loading: false,
  error: undefined,
};

function getTokenIconPath(symbol?: string) {
  const base = '/assets/icons/tokens/';
  const lowerSymbol = symbol?.toLowerCase();
  if (lowerSymbol) {
    return {
      svg: `${base}${lowerSymbol}.svg`,
      png: `${base}${lowerSymbol}.png`,
    };
  }
  return {
    svg: `${base}unknown.svg`,
    png: `${base}unknown.svg`,
  };
}

export const WithdrawModal = ({
  user,
  onBalanceUpdate,
}: {
  user: { wallet?: { address?: string } };
  onBalanceUpdate?: () => Promise<void>;
}) => {
  const userAddress = user?.wallet?.address;
  const erc20Tokens = useAllErc20Balances(userAddress);
  const erc20TokensTyped: Token[] = useMemo(
    () =>
      erc20Tokens.tokens.map((t) => ({
        symbol: t.symbol ?? '',
        iconSvg: getTokenIconPath(t.symbol).svg,
        iconPng: getTokenIconPath(t.symbol).png,
        decimals: t.decimals ?? 18,
        address: t.address ?? '',
        name: t.name ?? t.symbol ?? t.address?.slice(0, 6) ?? '',
        balance: t.balance ?? '0',
      })),
    [erc20Tokens.tokens],
  );

  const erc20TokensWithBalance = useMemo(
    () =>
      erc20TokensTyped.filter(
        (t: Token) =>
          t.balance && parseFloat(t.balance) > 0 && t.symbol !== 'WHYPE',
      ),
    [erc20TokensTyped],
  );

  const tokenList: Token[] = useMemo(
    () => [HYPE_TOKEN, ...erc20TokensWithBalance],
    [erc20TokensWithBalance],
  );

  const [selectedToken, setSelectedToken] = useState<Token>(tokenList[0]);

  useEffect(() => {
    const found = tokenList.find(
      (t: Token) =>
        t.address === selectedToken?.address &&
        t.symbol === selectedToken?.symbol,
    );
    if (!found && tokenList[0] && selectedToken !== tokenList[0]) {
      setSelectedToken(tokenList[0]);
    }
  }, [tokenList]);

  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [errors, setErrors] = useState({ address: '', amount: '' });
  const [touched, setTouched] = useState({ address: false, amount: false });

  const {
    balance,
    loading: balanceLoading,
    refetchBalance,
  } = useBalance({
    tokenAddress: selectedToken.address,
    decimals: selectedToken.decimals,
  });

  const {
    withdraw,
    isProcessing,
    error: withdrawError,
    clearError,
  } = useTokenWithdraw({
    tokenAddress: selectedToken.address,
    decimals: selectedToken.decimals,
    symbol: selectedToken.symbol,
  });

  const currentBalance = parseFloat(balance || '0');

  const {
    gasEstimate: gasFee,
    gasEstimateString,
    isEstimating: isEstimatingGas,
    estimationError: gasEstimationError,
  } = useGasEstimation({
    tokenAddress: selectedToken.address,
    toAddress: withdrawAddress,
    amount: withdrawAmount,
    symbol: selectedToken.symbol,
    decimals: selectedToken.decimals,
    currentBalance,
  });

  const { balance: hypeBalance, loading: hypeBalanceLoading } = useBalance({});

  const isNativeToken = !selectedToken.address;
  const insufficientHypeForGas =
    !isNativeToken &&
    !hypeBalanceLoading &&
    parseFloat(hypeBalance || '0') < gasFee;

  const maxWithdrawable = isNativeToken
    ? Math.max(0, currentBalance - gasFee)
    : currentBalance;

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setWithdrawAddress(value);
    if (touched.address) validateAddress(value);
    if (withdrawError) clearError();
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setWithdrawAmount(value);
    if (touched.amount) validateAmount(value);
    if (withdrawError) clearError();
  };

  const validateAddress = (address: string) => {
    if (!address) {
      setErrors((prev) => ({ ...prev, address: 'Address is required' }));
      return false;
    }
    if (!ethers.isAddress(address)) {
      setErrors((prev) => ({
        ...prev,
        address: 'Invalid Ethereum address',
      }));
      return false;
    }
    setErrors((prev) => ({ ...prev, address: '' }));
    return true;
  };

  const handleMaxClick = () => {
    if (maxWithdrawable <= 0) return;

    const decimals = selectedToken.decimals;
    const isNativeToken = !selectedToken.address;
    if (isNativeToken) {
      const safeDecimals = Math.min(decimals, 6);
      const roundedMax =
        Math.floor(maxWithdrawable * Math.pow(10, safeDecimals)) /
        Math.pow(10, safeDecimals);
      const maxAmount = roundedMax.toFixed(safeDecimals);
      setWithdrawAmount(maxAmount);
      setTouched((prev) => ({ ...prev, amount: true }));
      validateAmount(maxAmount);
    } else {
      const roundedMax =
        Math.floor(maxWithdrawable * Math.pow(10, decimals)) /
        Math.pow(10, decimals);
      const maxAmount = roundedMax.toFixed(decimals);
      setWithdrawAmount(maxAmount);
      setTouched((prev) => ({ ...prev, amount: true }));
      validateAmount(maxAmount);
    }
  };

  const validateAmount = (amount: string) => {
    const numAmount = parseFloat(amount);
    const decimals = selectedToken.decimals;
    const isNativeToken = !selectedToken.address;
    let roundedMax;
    if (isNativeToken) {
      const safeDecimals = Math.min(decimals, 6);
      roundedMax =
        Math.floor(maxWithdrawable * Math.pow(10, safeDecimals)) /
        Math.pow(10, safeDecimals);
    } else {
      roundedMax =
        Math.floor(maxWithdrawable * Math.pow(10, decimals)) /
        Math.pow(10, decimals);
    }
    if (!amount) {
      setErrors((prev) => ({ ...prev, amount: 'Amount is required' }));
      return false;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrors((prev) => ({ ...prev, amount: 'Invalid amount' }));
      return false;
    }
    if (numAmount > roundedMax) {
      setErrors((prev) => ({
        ...prev,
        amount: `Insufficient balance. Max: ${formatTokenValue(
          roundedMax,
          '0.00',
        )}`,
      }));
      return false;
    }
    setErrors((prev) => ({ ...prev, amount: '' }));
    return true;
  };

  const isFormValid = () => {
    return (
      withdrawAddress &&
      withdrawAmount &&
      !errors.address &&
      !errors.amount &&
      parseFloat(withdrawAmount) > 0 &&
      parseFloat(withdrawAmount) <= maxWithdrawable
    );
  };

  const handleWithdraw = async () => {
    if (!isFormValid()) return;

    try {
      const result = await withdraw({
        toAddress: withdrawAddress,
        amount: withdrawAmount,
      });

      if (result.success) {
        setWithdrawAddress('');
        setWithdrawAmount('');
        setTouched({ address: false, amount: false });

        await refetchBalance(); // for native HYPE
        if (erc20Tokens.refetch) {
          await erc20Tokens.refetch(); // for ERC20 tokens
        }

        if (onBalanceUpdate) {
          await onBalanceUpdate();
        }
      }
    } catch (error) {
      console.error('Withdraw failed:', error);
    }
  };

  useEffect(() => {
    setWithdrawAmount('');
    setWithdrawAddress('');
    setErrors({ address: '', amount: '' });
    setTouched({ address: false, amount: false });
    clearError();
  }, [selectedToken]);

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        {erc20TokensWithBalance.length > 0 ? (
          <TokensDropDown
            selectedToken={selectedToken}
            setSelectedToken={setSelectedToken}
            tokenList={tokenList}
            disabled={erc20Tokens.loading || isProcessing}
          />
        ) : (
          <button
            className="flex items-center justify-start gap-4 px-4 py-2 border border-default rounded-default w-1/4 h-10 hover:bg-[#2B2B2B] transition-colors duration-200"
            type="button"
            tabIndex={-1}
            disabled={erc20Tokens.loading || isProcessing}
          >
            <img
              src={selectedToken.iconSvg}
              alt={selectedToken.symbol}
              className="w-6 h-6 rounded-full flex-shrink-0"
              onError={(e) => handleTokenImgError(e, selectedToken.iconPng)}
            />
            <span className="text-sm font-semibold uppercase">
              {selectedToken.symbol}
            </span>
          </button>
        )}
        <div className="w-3/4 h-10 border border-default flex items-center justify-between px-4 py-2 rounded-default bg-[#0f0f0f]">
          <p className="uppercase font-semibold text-sm text-muted">
            Balance :
          </p>
          <span className="ml-2 text-sm font-medium">
            {balanceLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              `${formatPriceWithSubscript(
                parseFloat(balance || '0'),
                '0.00',
              )} ${selectedToken.symbol}`
            )}
          </span>
        </div>
      </div>

      <div
        className={`px-4 py-2 rounded-default mb-2 border transition-colors duration-200 ${
          errors.amount ? 'border-red-500' : 'border-default'
        }`}
      >
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-medium text-muted uppercase">
            Withdraw amount
          </p>
          <button
            onClick={handleMaxClick}
            className="border border-default px-1.5 py-1 text-xs text-green-300 rounded-default hover:bg-[#2B2B2B] transition-colors duration-200 font-medium disabled:opacity-50"
            disabled={maxWithdrawable <= 0 || balanceLoading || isEstimatingGas}
          >
            Max
          </button>
        </div>
        <div className="flex items-center justify-between gap-4 pr-2">
          <input
            type="number"
            placeholder="0.00"
            value={withdrawAmount}
            onChange={handleAmountChange}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, amount: true }));
              validateAmount(withdrawAmount);
            }}
            max={maxWithdrawable}
            step="0.0001"
            className="w-full text-xl font-medium outline-none bg-transparent h-full py-1 pr-4 placeholder:text-white/50 text-white"
            disabled={isProcessing}
          />
          <div className="flex items-center justify-center gap-2">
            <img
              src={selectedToken.iconSvg}
              alt={selectedToken.symbol}
              className="w-6 h-6 rounded-full flex-shrink-0"
              onError={(e) => handleTokenImgError(e, selectedToken.iconPng)}
            />
            <span className="text-sm font-medium">{selectedToken.symbol}</span>
          </div>
        </div>
      </div>

      {errors.amount && touched.amount && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400 mb-2 px-2"
        >
          {errors.amount}
        </motion.p>
      )}

      <div className="flex items-center justify-end w-full mb-4">
        <button className="flex items-center gap-1 border border-default px-2 py-1 bg-[#2B2B2B] rounded-default hover:bg-[#3B3B3B] transition-colors duration-200">
          <span className="text-xxs font-medium text-green-300">
            {isEstimatingGas
              ? 'Calculating...'
              : gasEstimationError
              ? 'Gas Est. Failed'
              : gasFee > 0
              ? `~${gasEstimateString}`
              : '--'}
          </span>
          {gasFee > 0 && !isEstimatingGas && (
            <img
              src="/assets/icons/header/hype.png"
              alt="HYPE"
              className="w-3 h-3 rounded-full"
            />
          )}
          <Fuel size={12} />
        </button>
      </div>

      <div
        className={`flex items-center justify-between bg-[#2B2B2B] rounded-default overflow-hidden mb-2 transition-colors duration-200 ${
          errors.address ? 'ring-1 ring-red-500' : ''
        }`}
      >
        <p className="font-semibold text-sm px-4 whitespace-nowrap">Address</p>
        <input
          type="text"
          value={withdrawAddress}
          onChange={handleAddressChange}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, address: true }));
            validateAddress(withdrawAddress);
          }}
          placeholder="0x..."
          className="w-full text-sm font-medium outline-none border-none text-right main-bg h-full py-2 px-4 placeholder:text-white/30"
          disabled={isProcessing}
        />
      </div>

      {errors.address && touched.address && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400 mb-2 px-2"
        >
          {errors.address}
        </motion.p>
      )}

      {withdrawError && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400 mb-2 px-2"
        >
          {withdrawError}
        </motion.p>
      )}

      <div className="mb-6">
        <div className="flex items-center justify-between text-xs text-muted mb-2">
          <span>Network Fee:</span>
          <span>
            {isEstimatingGas ? (
              <span className="animate-pulse">Estimating...</span>
            ) : gasEstimationError ? (
              <span className="text-red-400 text-xs">{gasEstimationError}</span>
            ) : gasFee > 0 ? (
              `~${gasEstimateString} HYPE`
            ) : (
              'Enter details to estimate'
            )}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs font-medium">
          <span>You will receive:</span>
          <span>
            {formatTokenValue(
              Math.max(0, parseFloat(withdrawAmount || '0') - gasFee),
              '0.00',
            )}{' '}
            {selectedToken.symbol}
          </span>
        </div>
      </div>

      {isFormValid() && !balanceLoading && !isEstimatingGas ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleWithdraw}
          disabled={isProcessing || insufficientHypeForGas}
          className="bg-[#F5F5F5] text-black font-semibold text-sm capitalize w-full rounded-default py-2 hover:bg-[#e0e0e0] transition-colors duration-200 border-none outline-none disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-4 h-4 border-2 border-black border-t-transparent rounded-full"
              />
              Processing...
            </>
          ) : (
            `Withdraw to ${
              formatAddressShort
                ? formatAddressShort(withdrawAddress)
                : withdrawAddress.slice(0, 6) +
                  '...' +
                  withdrawAddress.slice(-4)
            }`
          )}
        </motion.button>
      ) : (
        <button className="bg-[#242527] text-muted font-semibold text-sm capitalize w-full rounded-default py-2 border border-default outline-none cursor-not-allowed">
          {balanceLoading
            ? 'Loading balance...'
            : isEstimatingGas
            ? 'Estimating gas fees...'
            : !withdrawAddress && !withdrawAmount
            ? 'Enter amount and destination address'
            : !withdrawAddress
            ? 'Missing destination address'
            : !withdrawAmount
            ? 'Enter withdraw amount'
            : errors.address || errors.amount
            ? 'Fix errors to continue'
            : 'Complete form to withdraw'}
        </button>
      )}
    </div>
  );
};
