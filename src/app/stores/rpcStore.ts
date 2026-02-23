import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface RegionState {
  region: 'Global' | 'US' | 'EU' | 'Asia';
  setRegion: (newRegion: 'Global' | 'US' | 'EU' | 'Asia') => void;
}

const isBrowser = typeof window !== 'undefined';

export const useRegionStore = create<RegionState>()(
  persist(
    (set) => ({
      region: 'Global',
      setRegion: (newRegion) => set({ region: newRegion }),
    }),
    {
      name: 'dapp-region-storage',
      storage: isBrowser ? createJSONStorage(() => localStorage) : undefined,
    },
  ),
);
