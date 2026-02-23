import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PresetSettings {
  slippage: string | null;
}

type PresetKey = 'P1' | 'P2' | 'P3';

interface PresetState {
  buyPresets: Record<PresetKey, PresetSettings>;
  sellPresets: Record<PresetKey, PresetSettings>;

  selectedBuyPreset: PresetKey;
  selectedSellPreset: PresetKey;

  setBuySlippage: (which: PresetKey, slip: string | null) => void;
  setSellSlippage: (which: PresetKey, slip: string | null) => void;

  setSelectedBuyPreset: (which: PresetKey) => void;
  setSelectedSellPreset: (which: PresetKey) => void;

  resetDefaults: () => void;
}

export const usePresetSettingsStore = create<PresetState>()(
  persist(
    (set, get) => ({
      buyPresets: {
        P1: { slippage: null },
        P2: { slippage: null },
        P3: { slippage: null },
      },
      sellPresets: {
        P1: { slippage: null },
        P2: { slippage: null },
        P3: { slippage: null },
      },
      selectedBuyPreset: 'P1',
      selectedSellPreset: 'P1',

      setBuySlippage: (which, slip) =>
        set((state) => ({
          buyPresets: {
            ...state.buyPresets,
            [which]: { ...state.buyPresets[which], slippage: slip },
          },
        })),

      setSellSlippage: (which, slip) =>
        set((state) => ({
          sellPresets: {
            ...state.sellPresets,
            [which]: { ...state.sellPresets[which], slippage: slip },
          },
        })),

      setSelectedBuyPreset: (which) => set({ selectedBuyPreset: which }),
      setSelectedSellPreset: (which) => set({ selectedSellPreset: which }),

      resetDefaults: () =>
        set({
          buyPresets: {
            P1: { slippage: null },
            P2: { slippage: null },
            P3: { slippage: null },
          },
          sellPresets: {
            P1: { slippage: null },
            P2: { slippage: null },
            P3: { slippage: null },
          },
          selectedBuyPreset: 'P1',
          selectedSellPreset: 'P1',
        }),
    }),
    {
      name: 'preset-settings-anonymous',
    },
  ),
);
