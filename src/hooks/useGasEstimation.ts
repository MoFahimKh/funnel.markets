import { useState, useEffect, useCallback } from 'react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { ERC20_ABI } from '@/constants/constants';

interface UseGasEstimationProps {
  tokenAddress?: string;
  toAddress: string;
  amount: string;
  symbol: string;
  decimals: number; 
  currentBalance: number;
}

export const useGasEstimation = ({
  tokenAddress,
  toAddress,
  amount,
  symbol,
  decimals, 
  currentBalance,
}: UseGasEstimationProps) => {
  const [gasEstimate, setGasEstimate] = useState<string>('0');
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimationError, setEstimationError] = useState<string | null>(null);

  const { wallets } = useWallets();
  const { ready, authenticated } = usePrivy();
  const activeWallet = wallets[0];

  const estimateGas = useCallback(async () => {
    if (
      !activeWallet ||
      !ready ||
      !authenticated ||
      !toAddress ||
      !amount ||
      parseFloat(amount) <= 0 ||
      !ethers.isAddress(toAddress)
    ) {
      setGasEstimate('0');
      setEstimationError(null);
      return;
    }

    const amountNum = parseFloat(amount);
    
    if (amountNum > currentBalance) {
      setGasEstimate('0');
      setEstimationError(null);
      return;
    }

    if (amountNum < 0.0001) {
      setGasEstimate('0');
      setEstimationError(null);
      return;
    }

    setIsEstimating(true);
    setEstimationError(null);

    try {
      const eip1193Provider = await activeWallet.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193Provider);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      let gasEstimate: bigint;
      const gasPrice = await provider.getFeeData();
      const currentGasPrice = gasPrice.gasPrice || ethers.parseUnits('20', 'gwei');

      if (!tokenAddress) {
        const amountWei = ethers.parseEther(amount);
        gasEstimate = await provider.estimateGas({
          from: userAddress,
          to: toAddress,
          value: amountWei,
        });
      } else {
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
        const amountWei = ethers.parseUnits(amount, decimals);
        gasEstimate = await tokenContract.transfer.estimateGas(toAddress, amountWei);
      }

      const totalGasCost = gasEstimate * currentGasPrice;
      const gasCostInHype = ethers.formatEther(totalGasCost);
      
      const gasWithBuffer = (parseFloat(gasCostInHype) * 1.1).toFixed(6);
      setGasEstimate(gasWithBuffer);

    } catch (err: any) {
      console.error('Gas estimation failed:', err);
      
      if (err.code === 'CALL_EXCEPTION') {
        setEstimationError('Transaction would fail');
      } else if (err.message?.includes('insufficient funds')) {
        setEstimationError('Insufficient balance');
      } else if (err.message?.includes('revert')) {
        setEstimationError('Invalid transaction');
      } else {
        setEstimationError('Estimation failed');
      }
      
      setGasEstimate('0');
    } finally {
      setIsEstimating(false);
    }
  }, [activeWallet, ready, authenticated, tokenAddress, toAddress, amount, symbol, currentBalance]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      estimateGas();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [estimateGas]);

  return {
    gasEstimate: parseFloat(gasEstimate),
    gasEstimateString: gasEstimate,
    isEstimating,
    estimationError,
    refetchGasEstimate: estimateGas,
  };
}; 