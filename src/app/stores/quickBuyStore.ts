import { create } from 'zustand';

interface BuyAmountState {
  buyAmount: string;
  setBuyAmount: (amount: string) => void;
}

export const quickBuyAmountStore = create<BuyAmountState>((set) => ({
  buyAmount: '',
  setBuyAmount: (amount) => set({ buyAmount: amount }),
}));
