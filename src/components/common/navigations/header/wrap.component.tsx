'use client';
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useBalance } from '@/hooks/useBalance';
import {
  formatPriceWithSubscript,
  formatTokenValue,
} from '@/utils/formatNumbers';
import { handleTokenImgError } from '@/utils/helperFunctions';
import { toast } from 'sonner';
import { TokenIcon } from '../../tokenIcon.component';

const WETH_ABI = [
  'function deposit() payable',
  'function withdraw(uint256 wad)',
  'function balanceOf(address) view returns (uint256)',
];

const DEFAULT_DECIMALS = 18;
const DEFAULT_WRAP_GAS_UNITS = BigInt(30000);
const DEFAULT_UNWRAP_GAS_UNITS = BigInt(32000);

function getTokenIconPath(symbol?: string) {
  const base = '/assets/icons/tokens/';
  const lower = (symbol || 'unknown').toLowerCase();
  return {
    svg: `${base}${lower}.svg`,
    png: `${base}${lower}.png`,
  };
}

export const Wrap = ({
  user,
  onBalanceUpdate,
  wrap,
  whypeAddress = '0x5555555555555555555555555555555555555555' as
    | string
    | undefined,
  whypeSymbol = 'WHYPE',
  hypeSymbol = 'HYPE',
  tokenDecimals = DEFAULT_DECIMALS,
}: {
  user: { wallet?: { address?: string } };
  onBalanceUpdate?: () => Promise<void>;
  wrap: boolean;
  whypeAddress?: string;
  whypeSymbol?: string;
  hypeSymbol?: string;
  tokenDecimals?: number;
}) => {
  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0] ?? null;

  const {
    balance: hypeBalStr,
    loading: hypeLoading,
    refetchBalance: refetchHypeBal,
  } = useBalance({});

  const {
    balance: whypeBalStr,
    loading: whypeLoading,
    refetchBalance: refetchWhypeBal,
  } = useBalance({
    tokenAddress: whypeAddress || '',
    decimals: tokenDecimals,
  });

  const isNativeSide = wrap;
  const inputSymbol = isNativeSide ? hypeSymbol : whypeSymbol;
  const inputIcon = getTokenIconPath('WHYPE');
  const outputSymbol = isNativeSide ? whypeSymbol : hypeSymbol;

  const inputBalance = useMemo(() => {
    const raw = isNativeSide ? hypeBalStr : whypeBalStr;
    const n = parseFloat(raw || '0');
    return Number.isFinite(n) ? n : 0;
  }, [isNativeSide, hypeBalStr, whypeBalStr]);

  const loadingBalance = isNativeSide ? hypeLoading : whypeLoading;

  const [amount, setAmount] = useState<string>('');
  const [amountErr, setAmountErr] = useState<string>('');
  const [touchedAmt, setTouchedAmt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gasNative, setGasNative] = useState<number | null>(null);
  const [estError, setEstError] = useState<string | null>(null);

  useEffect(() => {
    setAmount('');
    setAmountErr('');
    setTouchedAmt(false);
    setGasNative(null);
    setEstError(null);
  }, [wrap]);

  const getProvider = useCallback(async () => {
    if (!activeWallet) throw new Error('Connect wallet');
    const eip1193 = await activeWallet.getEthereumProvider();
    return new ethers.BrowserProvider(eip1193);
  }, [activeWallet]);

  const validateAmount = useCallback(
    (v: string) => {
      const num = parseFloat(v);
      if (!v) return 'Amount is required';
      if (!Number.isFinite(num) || num <= 0) return 'Invalid amount';
      if (num > inputBalance)
        return `Insufficient balance. Max: ${formatTokenValue(
          inputBalance,
          '0.00',
        )}`;
      return '';
    },
    [inputBalance],
  );

  const estimateGasCost = useCallback(
    async (val: string) => {
      try {
        setEstError(null);
        setGasNative(null);
        if (!val || !activeWallet) return;

        const provider = await getProvider();
        const signer = await provider.getSigner();

        const feeData = await provider.getFeeData();
        const price = feeData.maxFeePerGas ?? feeData.gasPrice ?? BigInt(0);

        if (isNativeSide) {
          if (!whypeAddress) throw new Error('WHYPE address is not set.');
          const c = new ethers.Contract(whypeAddress, WETH_ABI, signer);
          const value = ethers.parseUnits(val, tokenDecimals);
          let gasUnits: bigint;
          try {
            gasUnits = await c.deposit.estimateGas({ value });
          } catch {
            gasUnits = DEFAULT_WRAP_GAS_UNITS;
          }
          const wei = gasUnits * price;
          const native = Number(ethers.formatUnits(wei, tokenDecimals));
          setGasNative(native);
        } else {
          if (!whypeAddress) throw new Error('WHYPE address is not set.');
          const c = new ethers.Contract(whypeAddress, WETH_ABI, signer);
          const amt = ethers.parseUnits(val, tokenDecimals);
          let gasUnits: bigint;
          try {
            gasUnits = await c.withdraw.estimateGas(amt);
          } catch {
            gasUnits = DEFAULT_UNWRAP_GAS_UNITS;
          }
          const wei = gasUnits * price;
          const native = Number(ethers.formatUnits(wei, tokenDecimals));
          setGasNative(native);
        }
      } catch (e: any) {
        setEstError(
          e?.shortMessage || e?.reason || e?.message || 'Gas estimation failed',
        );
      }
    },
    [activeWallet, getProvider, isNativeSide, tokenDecimals, whypeAddress],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      if (amount && Number(amount) > 0) estimateGasCost(amount);
    }, 250);
    return () => clearTimeout(t);
  }, [amount, estimateGasCost]);

  const onMax = async () => {
    if (loadingBalance) return;
    if (inputBalance <= 0) return;

    if (isNativeSide) {
      try {
        const provider = await getProvider();
        const feeData = await provider.getFeeData();
        const price = feeData.maxFeePerGas ?? feeData.gasPrice ?? BigInt(0);
        const bufUnits = DEFAULT_WRAP_GAS_UNITS;
        const bufNative = Number(
          ethers.formatUnits(bufUnits * price, tokenDecimals),
        );
        const safe = Math.max(0, inputBalance - (bufNative || 0.00002));
        const safeStr = safe.toFixed(Math.min(tokenDecimals, 6));
        setAmount(safeStr);
        setTouchedAmt(true);
        setAmountErr(validateAmount(safeStr));
      } catch {
        const safe = Math.max(0, inputBalance - 0.00002);
        const safeStr = safe.toFixed(Math.min(tokenDecimals, 6));
        setAmount(safeStr);
        setTouchedAmt(true);
        setAmountErr(validateAmount(safeStr));
      }
    } else {
      const safeStr = inputBalance.toFixed(Math.min(tokenDecimals, 6));
      setAmount(safeStr);
      setTouchedAmt(true);
      setAmountErr(validateAmount(safeStr));
    }
  };

  const onSubmit = async () => {
    if (!authenticated) {
      await login();
      return;
    }
    const err = validateAmount(amount);
    setAmountErr(err);
    setTouchedAmt(true);
    if (err) return;

    try {
      setSubmitting(true);
      const provider = await getProvider();
      const signer = await provider.getSigner();

      if (!whypeAddress) throw new Error('WHYPE address is not set.');
      const c = new ethers.Contract(whypeAddress, WETH_ABI, signer);

      if (isNativeSide) {
        const value = ethers.parseUnits(amount, tokenDecimals);
        const tx = await c.deposit({ value });
        await tx.wait();
      } else {
        const amt = ethers.parseUnits(amount, tokenDecimals);
        const tx = await c.withdraw(amt);
        await tx.wait();
      }

      setAmount('');
      setAmountErr('');
      setTouchedAmt(false);
      setGasNative(null);
      toast.success(wrap ? 'Wrapped successfully' : 'Unwrapped successfully');
      // refresh balances

      await Promise.allSettled([
        refetchHypeBal?.(),
        refetchWhypeBal?.(),
        onBalanceUpdate?.(),
      ]);
    } catch (e: any) {
      toast.error(wrap ? 'Wrap failed' : 'Unwrap failed');
      setAmountErr(
        e?.shortMessage || e?.reason || e?.message || 'Transaction failed',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const youWillReceive = useMemo(() => {
    const a = parseFloat(amount || '0');
    if (!Number.isFinite(a) || a <= 0) return '0.00';

    return formatTokenValue(a, '0.00');
  }, [amount]);

  return (
    <div>
      <div
        className={`border border-default rounded-lg px-4 py-2 mb-2 transition-colors duration-200 ${
          amountErr && touchedAmt ? 'border-red-500' : 'border-default'
        }`}
      >
        <div className="flex items-end justify-between">
          <div className="flex items-center gap-2 bg-[#2B2B2B] rounded-full px-1.5 py-1">
            <TokenIcon symbol={inputSymbol} src={null} size={7} />
            <span className="font-semibold text-white pr-2">{inputSymbol}</span>
          </div>
          <input
            type="number"
            placeholder="0.0"
            className="w-full text-right text-4xl font-medium bg-transparent border-none outline-none"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (touchedAmt) setAmountErr(validateAmount(e.target.value));
            }}
            onBlur={() => {
              setTouchedAmt(true);
              setAmountErr(validateAmount(amount));
            }}
            step="0.000001"
            min="0"
          />
        </div>

        <div className="flex items-center justify-between pl-2 mt-2">
          <button
            type="button"
            onClick={onMax}
            className="text-muted text-sm font-medium disabled:opacity-50"
            title="Click to use max"
            disabled={loadingBalance}
          >
            {loadingBalance
              ? '…'
              : `${formatPriceWithSubscript(
                  inputBalance,
                  '0.00',
                )} ${inputSymbol}`}
          </button>
          <div className="mt-2 flex items-center gap-2 justify-end">
            {[20, 30, 40, 50].map((p) => (
              <button
                key={p}
                className="text-[10px] px-2 py-1 border border-default rounded-default card-bg"
                onClick={() => {
                  if (!inputBalance) return;
                  const portion = (inputBalance * p) / 100;
                  const dec = Math.min(tokenDecimals, 6);
                  setAmount(portion.toFixed(dec));
                  setTouchedAmt(true);
                  setAmountErr(validateAmount(portion.toFixed(dec)));
                }}
              >
                {p}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {amountErr && touchedAmt && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400 mb-2 uppercase"
        >
          {amountErr}
        </motion.p>
      )}

      {estError && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400 mb-2 px-2"
        >
          {estError}
        </motion.p>
      )}

      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-medium">
          <span>You will receive:</span>
          <span>
            {youWillReceive} {outputSymbol}
          </span>
        </div>
        {gasNative != null && (
          <div className="flex items-center justify-between text-[11px] text-muted mt-1">
            <span>Estimated gas (paid in {hypeSymbol}):</span>
            <span>
              {formatTokenValue(gasNative, '0.0000', 4)} {hypeSymbol}
            </span>
          </div>
        )}
      </div>

      {authenticated ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onSubmit}
          disabled={
            submitting ||
            loadingBalance ||
            !!validateAmount(amount) ||
            !whypeAddress
          }
          className="bg-[#F5F5F5] text-black font-semibold text-sm capitalize w-full rounded-default py-2 hover:bg-[#e0e0e0] transition-colors duration-200 border-none outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting
            ? wrap
              ? 'Wrapping…'
              : 'Unwrapping…'
            : wrap
            ? `Wrap`
            : `Unwrap`}
        </motion.button>
      ) : (
        <button
          onClick={login}
          className="bg-[#242527] text-muted font-semibold text-sm capitalize w-full rounded-default py-2 border border-default outline-none"
        >
          CONNECT WALLET
        </button>
      )}
    </div>
  );
};
