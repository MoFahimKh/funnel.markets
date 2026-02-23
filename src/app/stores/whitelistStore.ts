import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export function getUserKey(user: any): string | null {
  if (!user) return null;
  if (user.telegram?.id) return `telegram:${user.telegram.id}`;
  if (user.email?.address) return `email:${user.email.address}`;
  if (user.wallet?.address) return `wallet:${user.wallet.address}`;
  return null;
}

interface WhitelistState {
  whitelists: Record<string, string[]>;
  addToWhitelist: (userKey: string, tokenId: string) => void;
  removeFromWhitelist: (userKey: string, tokenId: string) => void;
  isWhitelisted: (userKey: string, tokenId: string) => boolean;
  getWhitelist: (userKey: string) => string[];
}

export const useWhitelistStore = create<WhitelistState>()(
  persist(
    (set, get) => ({
      whitelists: {},
      addToWhitelist: (userKey, tokenId) => {
        if (!userKey) return;
        set((state) => {
          const prev = state.whitelists[userKey] || [];
          if (prev.includes(tokenId)) return {};
          return {
            whitelists: {
              ...state.whitelists,
              [userKey]: [...prev, tokenId],
            },
          };
        });
      },
      removeFromWhitelist: (userKey, tokenId) => {
        if (!userKey) return;
        set((state) => {
          const prev = state.whitelists[userKey] || [];
          return {
            whitelists: {
              ...state.whitelists,
              [userKey]: prev.filter((id) => id !== tokenId),
            },
          };
        });
      },
      isWhitelisted: (userKey, tokenId) => {
        if (!userKey) return false;
        return (get().whitelists[userKey] || []).includes(tokenId);
      },
      getWhitelist: (userKey) => {
        if (!userKey) return [];
        return get().whitelists[userKey] || [];
      },
    }),
    {
      name: 'user-whitelists',
    },
  ),
); 