import { create } from 'zustand';

interface UserAccountData {
  userPrivyId: string | null;
  userId: string | null;
  referralCode: string | null; // User's own referral code
  referredById: string | null; // ID of who referred this user
  referredByCode: string | null; // Referral code of who referred this user
  telegramId: string | null;
  email: string | null;
  joinedAt: string | null;
  userFeeRebate: string | null; // User's fee rebate percentage
  userClaimedFee: string | null; // Total claimed fee rebate by the user
}

interface UserAccountStore {
  data: UserAccountData;
  loading: boolean;
  error: string | null;
  refetchTrigger: number;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setUserData: (userData: Partial<UserAccountData>) => void;
  updateReferredByCode: (code: string | null) => void;
  refetch: () => void;
  reset: () => void;
}

const initialData: UserAccountData = {
  userPrivyId: null,
  userId: null,
  referralCode: null,
  referredById: null,
  referredByCode: null,
  telegramId: null,
  email: null,
  joinedAt: null,
  userFeeRebate : null,
  userClaimedFee: null,
};

export const useUserAccountStore = create<UserAccountStore>((set, get) => ({
  data: initialData,
  loading: false,
  error: null,
  refetchTrigger: 0,

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error }),

  setUserData: (userData) =>
    set((state) => ({
      data: { ...state.data, ...userData },
      error: null,
    })),

  updateReferredByCode: (code) =>
    set((state) => ({
      data: { ...state.data, referredByCode: code },
    })),

  refetch: () =>
    set((state) => ({
      refetchTrigger: state.refetchTrigger + 1,
    })),

  reset: () => set({ data: initialData, loading: false, error: null }),
}));
