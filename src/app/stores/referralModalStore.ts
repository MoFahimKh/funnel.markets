import { create } from 'zustand';

interface ReferralModalStore {
  showModal: boolean;
  pendingReferralCode: string | null;
  setShowModal: (show: boolean) => void;
  setPendingReferralCode: (code: string | null) => void;
  reset: () => void;
}

export const useReferralModalStore = create<ReferralModalStore>((set) => ({
  showModal: false,
  pendingReferralCode: null,
  setShowModal: (show) => set({ showModal: show }),
  setPendingReferralCode: (code) => set({ pendingReferralCode: code }),
  reset: () => set({ showModal: false, pendingReferralCode: null }),
})); 