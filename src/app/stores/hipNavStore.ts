'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type TrendFilterValue = '1' | '2' | '3' | '4';
export type TrendSortValue = '0' | '1' | '2' | '3';

type TrendNavState = {
  title: string;
  selectedFilter: TrendFilterValue;
  selectedSort: TrendSortValue;

  setTitle: (val: string) => void;
  setSelectedFilter: (val: TrendFilterValue) => void;
  setSelectedSort: (val: TrendSortValue) => void;
  reset: () => void;
};

export const useTrendNavStore = create<TrendNavState>()(
  persist(
    (set) => ({
      title: 'Accelerating Hyperliquid Spot Listings!',
      selectedFilter: '1',
      selectedSort: '0',

      setTitle: (val) => set({ title: val }),
      setSelectedFilter: (val) => set({ selectedFilter: val }),
      setSelectedSort: (val) => set({ selectedSort: val }),
      reset: () =>
        set({ title: 'Accelerating Hyperliquid Spot Listings!', selectedFilter: '1', selectedSort: '0' }),
    }),
    {
      name: 'trend-nav-store',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({
        title: s.title,
        selectedFilter: s.selectedFilter,
        selectedSort: s.selectedSort,
      }),
    },
  ),
);
