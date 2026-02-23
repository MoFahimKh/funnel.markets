import { create } from 'zustand';
import { ethers } from 'ethers';

interface TokenBalance {
  balance: string | null;
  loading: boolean;
  error: string | null;
}

interface BalanceStore {
  hype: TokenBalance;
  
  // Actions
  setHypeBalance: (balance: string | null) => void;
  setHypeLoading: (loading: boolean) => void;
  setHypeError: (error: string | null) => void;
  
  // Fetch functions
  fetchHypeBalance: (provider: ethers.BrowserProvider, userAddress: string) => Promise<void>;
  fetchAllBalances: (provider: ethers.BrowserProvider, userAddress: string) => Promise<void>;
  
  // Reset function
  resetBalances: () => void;
}

export const useBalanceStore = create<BalanceStore>((set, get) => ({
  hype: {
    balance: null,
    loading: false,
    error: null,
  },
  
  setHypeBalance: (balance) => set((state) => ({ 
    hype: { ...state.hype, balance } 
  })),
  
  setHypeLoading: (loading) => set((state) => ({ 
    hype: { ...state.hype, loading } 
  })),
  
  setHypeError: (error) => set((state) => ({ 
    hype: { ...state.hype, error } 
  })),
  
  fetchHypeBalance: async (provider, userAddress) => {
    const { setHypeBalance, setHypeLoading, setHypeError } = get();
    
    setHypeLoading(true);
    setHypeError(null);
    
    try {
      const rawBalance = await provider.getBalance(userAddress);
      const balance = ethers.formatEther(rawBalance);
      setHypeBalance(balance);
    } catch (err: any) {
      console.error('Failed to fetch HYPE balance:', err);
      setHypeError(err.reason || err.message || 'Failed to fetch HYPE balance');
      setHypeBalance(null);
    } finally {
      setHypeLoading(false);
    }
  },
  
  fetchAllBalances: async (provider, userAddress) => {
    const { fetchHypeBalance } = get();
    
    // Only fetch HYPE balance
    await fetchHypeBalance(provider, userAddress);
  },
  
  resetBalances: () => set({
    hype: { balance: null, loading: false, error: null },
  }),
})); 