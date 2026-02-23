import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PresetState {
  buyPresetAmounts: string[];
  sellPresetAmounts: string[];
  setBuyPresetAmounts: (newPresets: string[]) => void;
  setSellPresetAmounts: (newPresets: string[]) => void;
}

export const usePresetAmountStore = create<PresetState>()(
  persist(
    (set) => ({
      buyPresetAmounts: ['0.01', '0.1', '0.5', '1'],
      sellPresetAmounts: ['10', '25', '50', '100'],

      setBuyPresetAmounts: (amounts) => set({ buyPresetAmounts: amounts }),
      setSellPresetAmounts: (amounts) => set({ sellPresetAmounts: amounts }),
    }),
    {
      name: 'preset-amounts-storage',
    },
  ),
);
