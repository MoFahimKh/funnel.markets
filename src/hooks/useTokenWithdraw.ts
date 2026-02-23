import { useState, useCallback } from 'react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { toast } from 'sonner';
import { ERC20_ABI, USDC_ON_HYPEREVM_ADDRESS } from '@/constants/constants';
import { formatTokenValue } from '@/utils/formatNumbers';

interface WithdrawOptions {
  tokenAddress?: string;
  decimals?: number;
  symbol: string;
}

interface WithdrawParams {
  toAddress: string;
  amount: string;
}

export const useTokenWithdraw = ({ tokenAddress, decimals = 18, symbol }: WithdrawOptions) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { wallets } = useWallets();
  const { ready, authenticated } = usePrivy();
  const activeWallet = wallets[0];

  const withdraw = useCallback(async ({ toAddress, amount }: WithdrawParams) => {
    if (!activeWallet || !ready || !authenticated) {
      throw new Error('Wallet not connected');
    }

    if (!ethers.isAddress(toAddress)) {
      throw new Error('Invalid destination address');
    }

    setIsProcessing(true);
    setError(null);

    try {
      const eip1193Provider = await activeWallet.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193Provider);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      let tx;
      const amountWei = ethers.parseUnits(amount, decimals);

      if (tokenAddress && ethers.isAddress(tokenAddress)) {
        // ERC20 token transfer
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
        
        // Check balance
        const balance = await tokenContract.balanceOf(userAddress);
        if (balance < amountWei) {
          throw new Error(`Insufficient token balance. Max: ${formatTokenValue(Number(ethers.formatUnits(balance, decimals)), '0.00')}`);
        }

        // Perform transfer
        tx = await tokenContract.transfer(toAddress, amountWei);
        toast.loading(`Transferring ${formatTokenValue(Number(amount), '0.00')} ${symbol}...`, { id: 'withdraw' });
      } else {
        // Native currency transfer
        const balance = await provider.getBalance(userAddress);
        const gasEstimate = await provider.estimateGas({
          to: toAddress,
          value: amountWei,
        });
        
        const gasPrice = await provider.getFeeData();
        const gasCost = gasEstimate * (gasPrice.gasPrice || BigInt(0));
        
        if (balance < amountWei + gasCost) {
          throw new Error(`Insufficient balance to cover amount and gas fees. Max: ${formatTokenValue(Number(ethers.formatUnits(balance - gasCost, decimals)), '0.00')}`);
        }

        tx = await signer.sendTransaction({
          to: toAddress,
          value: amountWei,
        });
        toast.loading(`Transferring ${formatTokenValue(Number(amount), '0.00')} ${symbol}...`, { id: 'withdraw' });
      }

      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        toast.success(`Successfully transferred ${formatTokenValue(Number(amount), '0.00')} ${symbol}!`, { id: 'withdraw' });
        return { success: true, txHash: receipt.hash };
      } else {
        throw new Error('Transaction failed');
      }
    } catch (err: any) {
      console.error('Withdraw error:', err);
      const errorMessage = err.reason || err.message || 'Transaction failed';
      setError(errorMessage);
      toast.error(errorMessage, { id: 'withdraw' });
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, [activeWallet, authenticated, ready, tokenAddress, decimals, symbol]);

  const clearError = useCallback(() => setError(null), []);

  return {
    withdraw,
    isProcessing,
    error,
    clearError,
  };
}; 