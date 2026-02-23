// stores/tokenDetailsStore.ts
import { create } from 'zustand';

// This helper function might be useful in your page component where you do the calculation,
// but it's no longer needed inside the store itself.
// You can move this to a shared utils file.
/*
const formatBigIntToNumber = (
  valueStr: string | undefined,
  decimals: number | undefined,
): number => {
  if (!valueStr || decimals === undefined || valueStr === '0') return 0;
  try {
    const val = BigInt(valueStr);
    if (val === BigInt(0)) return 0;
    const divisor = BigInt(10) ** BigInt(decimals);
    if (divisor === BigInt(0)) return 0; 
    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    return Number((val * scaleFactor) / divisor) / Number(scaleFactor);
  } catch {
    const num = parseFloat(valueStr);
    return isNaN(num) ? 0 : num;
  }
};
*/

// --- TypeScript Interfaces ---
// The structure of the data you will set in the store
export interface TokenDetails {
  id: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: number;
  priceUSD: number;
  liquidityUSD: number;
  marketCapUSD: number;
  volume24hUSD: number;
  holderCount: number;
  // Add any other details you need
  token0?: any;
  token1?: any;
  primaryToken?: any;
}

// The state for a single token entry in the store
export type TokenDetailsEntry = TokenDetails & {
  isLoading: boolean;
  error: string | null;
};

// The overall store state and actions
interface TokenDetailsState {
  activityRefetchCounter: number;
  details: Record<string, Partial<TokenDetailsEntry>>; // Keyed by tokenId, Partial to allow for setting loading state first

  // Setter for when you start fetching data on your page
  setTokenLoading: (tokenId: string) => void;

  // Setter for when you have successfully fetched and processed the data
  setTokenDetails: (tokenId: string, data: any) => void;

  // Setter for when an error occurs during fetching on your page
  setTokenError: (tokenId: string, error: string) => void;

  triggerActivityRefetch: () => void;
}

export const useTokenDetailsStore = create<TokenDetailsState>((set) => ({
  details: {},
  activityRefetchCounter: 0,

  setTokenLoading: (tokenId: string) => {
    if (!tokenId) return;
    set((state) => ({
      details: {
        ...state.details,
        [tokenId]: { ...state.details[tokenId], isLoading: true, error: null },
      },
    }));
  },

  setTokenDetails: (tokenId: string, data: any) => {
    if (!tokenId) return;

    set((state) => ({
      details: {
        ...state.details,
        0: { ...data, isLoading: false, error: null },
      },
    }));
  },

  setTokenError: (tokenId: string, error: string) => {
    if (!tokenId) return;
    set((state) => ({
      details: {
        ...state.details,
        [tokenId]: {
          ...state.details[tokenId],
          isLoading: false,
          error: error,
        },
      },
    }));
  },
  triggerActivityRefetch: () =>
    set((state) => ({
      activityRefetchCounter: state.activityRefetchCounter + 1,
    })),
}));
