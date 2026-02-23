'use client';
import { useCallback, useEffect, useState } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';

const ROUTER_ABI = [
  'function exactInputSingle((address tokenIn,address tokenOut,uint24 fee,address recipient,uint256 amountIn,uint256 amountOutMinimum,uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)',
];

type ExactInputSingleParams = {
  tokenIn: string;
  tokenOut: string;
  fee: number;
  recipient: string;
  amountIn: bigint;
  amountOutMinimum: bigint;
  sqrtPriceLimitX96: bigint;
};

export function useSwapGasEstimation(opts: {
  routerAddress?: string;
  params: ExactInputSingleParams | null;
  nativeUsd?: number | null;
  enabled?: boolean;
}) {
  const { routerAddress, params, nativeUsd, enabled = true } = opts;
  const { wallets } = useWallets();
  const { ready, authenticated } = usePrivy();

  const [gasLimit, setGasLimit] = useState<bigint | null>(null);
  const [gasUsd, setGasUsd] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setErr] = useState<string | null>(null);

  const estimate = useCallback(async () => {
    if (!enabled || !routerAddress || !params) {
      setGasLimit(null);
      setGasUsd(null);
      setErr(null);
      return;
    }
    const w = wallets?.[0];
    if (!w || !ready || !authenticated) {
      setGasLimit(null);
      setGasUsd(null);
      setErr(null);
      return;
    }

    try {
      setLoading(true);
      setErr(null);

      const eip1193 = await w.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193);

      // quick sanity: router must be a contract
      const code = await provider.getCode(routerAddress);
      if (!code || code === '0x') {
        throw new Error('Router address has no code');
      }

      const signer = await provider.getSigner();
      const router = new ethers.Contract(routerAddress, ROUTER_ABI, signer);

      // Note: estimateGas will still revert if allowance/balance are insufficient.
      const gas: bigint = await router.exactInputSingle.estimateGas(params);

      setGasLimit(gas);

      const feeData = await provider.getFeeData();
      const price = feeData.maxFeePerGas ?? feeData.gasPrice ?? BigInt(0);
      const totalWei = gas * price;
      const native = Number(ethers.formatUnits(totalWei, 18));
      setGasUsd(nativeUsd ? native * nativeUsd : null);
    } catch (e: any) {
      setGasLimit(null);
      setGasUsd(null);
      setErr(e?.shortMessage || e?.reason || e?.message || 'estimation failed');
    } finally {
      setLoading(false);
    }
  }, [
    enabled,
    routerAddress,
    params,
    wallets,
    ready,
    authenticated,
    nativeUsd,
  ]);

  useEffect(() => {
    const t = setTimeout(() => {
      estimate();
    }, 300);
    return () => clearTimeout(t);
  }, [estimate]);

  return { gasLimit, gasUsd, loading, error, refetch: estimate };
}
