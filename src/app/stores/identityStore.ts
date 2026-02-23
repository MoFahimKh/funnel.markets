import { create } from 'zustand';

export interface IdentityState {
  address: string | null;
  hlName: string | null;
  hypeName: string | null;
  avatarUrl: string | null;
  lastFetchedAt: number;
  loading: boolean;
  error: string | null;

  setAddress: (addr: string | null) => void;
  setHLName: (name: string | null) => void;
  setHypeName: (name: string | null) => void;
  setAvatarUrl: (url: string | null) => void;
  setLoading: (b: boolean) => void;
  setError: (e: string | null) => void;
  needsHLRefresh: () => boolean;
  needsHypeRefresh: () => boolean;
  clearIdentity: () => void;
}

const TTL_MS = 24 * 60 * 60 * 1000;

export const useIdentityStore = create<IdentityState>()((set, get) => ({
  address: null,
  hlName: null,
  hypeName: null,
  avatarUrl: null,
  lastFetchedAt: 0,
  loading: false,
  error: null,

  setAddress: (addr) => set({ address: addr ?? null }),
  setHLName: (name) =>
    set({ hlName: name ?? null, lastFetchedAt: Date.now(), error: null }),
  setHypeName: (name) =>
    set({ hypeName: name ?? null, lastFetchedAt: Date.now(), error: null }),
  setAvatarUrl: (url) => set({ avatarUrl: url ?? null }),
  setLoading: (b) => set({ loading: !!b }),
  setError: (e) => set({ error: e }),

  needsHLRefresh: () => {
    const { hlName, lastFetchedAt } = get();
    if (!hlName) return true;
    return Date.now() - (lastFetchedAt || 0) > TTL_MS;
  },

  needsHypeRefresh: () => {
    const { hypeName, lastFetchedAt } = get();
    if (!hypeName) return true;
    return Date.now() - (lastFetchedAt || 0) > TTL_MS;
  },

  clearIdentity: () =>
    set({
      address: null,
      hlName: null,
      hypeName: null,
      avatarUrl: null,
      lastFetchedAt: 0,
      error: null,
    }),
}));
