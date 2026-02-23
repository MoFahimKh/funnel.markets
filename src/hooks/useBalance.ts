'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { ERC20_ABI } from '@/constants/constants';
import { useBalanceStore } from '@/app/stores/balanceStore';

interface UseBalanceOptions {
  tokenAddress?: string;
  decimals?: number;
}

export const useBalance = ({
  tokenAddress,
  decimals = 18,
}: UseBalanceOptions = {}) => {
  const [balance, setBalance] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  const { wallets } = useWallets();
  const { ready, authenticated } = usePrivy();
  const activeWallet = useMemo(() => wallets[0], [wallets]);

  // Get shared balance store
  const store = useBalanceStore();

  // Determine if this is a shared balance token
  const isHypeToken = !tokenAddress;
  const isSharedToken = isHypeToken;

  // Individual token fetching for non-shared tokens
  const fetchIndividualBalance = useCallback(async () => {
    if (!activeWallet || !ready || !authenticated || isSharedToken) {
      if (!isSharedToken) setBalance(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const eip1193Provider = await activeWallet.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193Provider);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      if (tokenAddress && ethers.isAddress(tokenAddress)) {
        // Check if contract exists
        const code = await provider.getCode(tokenAddress);
        if (code === '0x') {
          throw new Error('Token contract not found at this address');
        }

        // Fetch ERC20 token balance
        const tokenContract = new ethers.Contract(
          tokenAddress,
          ERC20_ABI,
          provider,
        );
        const rawBalance = await tokenContract.balanceOf(userAddress);
        setBalance(ethers.formatUnits(rawBalance, decimals));
      } else {
        setBalance(null);
      }
    } catch (err: any) {
      console.error('Failed to fetch balance:', err);
      setError(err.reason || err.message || 'Failed to fetch balance.');
      setBalance('0');
    } finally {
      setLoading(false);
    }
  }, [
    activeWallet,
    authenticated,
    ready,
    tokenAddress,
    decimals,
    isSharedToken,
  ]);

  // Initialize shared balance once
  const initializeSharedBalance = useCallback(async () => {
    if (
      !activeWallet ||
      !ready ||
      !authenticated ||
      !isSharedToken ||
      initializedRef.current
    ) {
      return;
    }

    initializedRef.current = true;

    try {
      const eip1193Provider = await activeWallet.getEthereumProvider();
      const provider = new ethers.BrowserProvider(eip1193Provider);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      // Fetch HYPE balance
      await store.fetchAllBalances(provider, userAddress);
    } catch (err) {
      console.error('Failed to initialize shared balance:', err);
      initializedRef.current = false;
    }
  }, [
    activeWallet,
    ready,
    authenticated,
    isSharedToken,
    store.fetchAllBalances,
  ]);

  // Update local state from shared store for shared tokens
  useEffect(() => {
    if (isSharedToken && isHypeToken) {
      setBalance(store.hype.balance);
      setLoading(store.hype.loading);
      setError(store.hype.error);
    }
  }, [
    isSharedToken,
    isHypeToken,
    store.hype.balance,
    store.hype.loading,
    store.hype.error,
  ]);

  // Initialize shared balance only once
  useEffect(() => {
    if (isSharedToken && activeWallet && ready && authenticated) {
      initializeSharedBalance();
    }

    // Reset initialization flag when auth state changes
    return () => {
      if (!authenticated) {
        initializedRef.current = false;
      }
    };
  }, [
    isSharedToken,
    activeWallet,
    ready,
    authenticated,
    initializeSharedBalance,
  ]);

  // Fetch individual balance for non-shared tokens
  useEffect(() => {
    if (!isSharedToken) {
      fetchIndividualBalance();
    }
  }, [fetchIndividualBalance, isSharedToken]);

  // Refetch function
  const refetchBalance = useCallback(async () => {
    if (!activeWallet || !ready || !authenticated) return;

    if (isSharedToken && isHypeToken) {
      try {
        const eip1193Provider = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193Provider);
        const signer = await provider.getSigner();
        const userAddress = await signer.getAddress();

        await store.fetchHypeBalance(provider, userAddress);
      } catch (err) {
        console.error('Failed to refetch shared balance:', err);
      }
    } else {
      await fetchIndividualBalance();
    }
  }, [
    activeWallet,
    ready,
    authenticated,
    isSharedToken,
    isHypeToken,
    store.fetchHypeBalance,
    fetchIndividualBalance,
  ]);

  return {
    balance,
    loading,
    error,
    refetchBalance,
  };
};
