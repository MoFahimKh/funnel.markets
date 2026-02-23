'use client';
import { create } from 'zustand';
import { getTour } from '@/constants/tour';

type State = {
  open: boolean;
  tourId?: string;
  stepIndex: number;
};

type Actions = {
  openTour: (tourId: string, startAt?: number) => void;
  close: () => void;
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  hasSeen: (tourId: string) => boolean;
};

const KEY = (id: string) => `tour:${id}:version`;

export const useFeatureUpdateStore = create<State & Actions>((set, get) => ({
  open: false,
  tourId: undefined,
  stepIndex: 0,

  openTour: (tourId, startAt = 0) => {
    set({ open: true, tourId, stepIndex: startAt });
    if (typeof document !== 'undefined')
      document.body.style.overflow = 'hidden';
  },

  close: () => {
    const { tourId } = get();
    if (tourId) {
      const tour = getTour(tourId);
      if (tour && typeof window !== 'undefined') {
        localStorage.setItem(KEY(tourId), String(tour.version));
      }
    }
    set({ open: false, tourId: undefined, stepIndex: 0 });
    if (typeof document !== 'undefined') document.body.style.overflow = '';
  },

  next: () => {
    const { stepIndex, tourId } = get();
    const tour = tourId ? getTour(tourId) : undefined;
    if (!tour) return;
    if (stepIndex < tour.steps.length - 1) {
      set({ stepIndex: stepIndex + 1 });
    } else {
      get().close();
    }
  },

  prev: () => set((s) => ({ stepIndex: Math.max(0, s.stepIndex - 1) })),
  goTo: (i) => set({ stepIndex: i }),

  hasSeen: (tourId) => {
    try {
      const tour = getTour(tourId);
      if (!tour || typeof window === 'undefined') return false;
      return localStorage.getItem(KEY(tourId)) === String(tour.version);
    } catch {
      return false;
    }
  },
}));
