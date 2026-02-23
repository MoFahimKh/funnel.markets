import { create } from 'zustand';

interface ChartRefreshState {
  refreshCounter: number;
  signalRefresh: () => void;
}

export const useChartRefreshStore = create<ChartRefreshState>((set) => ({
  refreshCounter: 0,
  signalRefresh: () =>
    set((s) => ({ refreshCounter: s.refreshCounter + 1 })),
}));