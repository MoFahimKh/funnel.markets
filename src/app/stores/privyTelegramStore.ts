import { create } from 'zustand';

export const usePrivyTelegramStore = create<{
  createDone: boolean;
  setCreateDone: (done: boolean) => void;
}>((set) => ({
  createDone: false,
  setCreateDone: (done) => set({ createDone: done }),
})); 