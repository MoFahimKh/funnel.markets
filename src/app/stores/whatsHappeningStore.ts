import { create } from 'zustand';

type SectionId =
  | 'LISTING'
  | 'BURN-FLYWHEEL'
  | 'CREATOR-FLYWHEEL'
  | 'SUPPORT-POOLS';
type TokenKey = string;

type OpenMap = Record<TokenKey, Record<SectionId, boolean>>;

type Actions = {
  setFor: (key: TokenKey, next: Partial<Record<SectionId, boolean>>) => void;
  openOnly: (key: TokenKey, section: SectionId) => void;
  toggle: (key: TokenKey, section: SectionId) => void;
  closeAll: (key: TokenKey) => void;
};

type State = {
  openMap: OpenMap;
} & Actions;

export const useWhatsHappeningStore = create<State>((set, get) => ({
  openMap: {},

  setFor: (key, next) =>
    set((s) => ({
      openMap: {
        ...s.openMap,
        [key]: { ...(s.openMap[key] || {}), ...next },
      },
    })),

  openOnly: (key, section) =>
    set((s) => ({
      openMap: {
        ...s.openMap,
        [key]: {
          'LISTING': false,
          'BURN-FLYWHEEL': false,
          'CREATOR-FLYWHEEL': false,
          'SUPPORT-POOLS': false,
          [section]: true,
        },
      },
    })),

  toggle: (key, section) =>
    set((s) => {
      const curr = s.openMap[key] || {};
      return {
        openMap: {
          ...s.openMap,
          [key]: {
            ...curr,
            creator: false,
            hypercore: false,
            derivatives: false,
            [section]: !curr[section],
          },
        },
      };
    }),

  closeAll: (key) =>
    set((s) => ({
      openMap: {
        ...s.openMap,
        [key]: {
          'BURN-FLYWHEEL': false,
          'LISTING': false,
          'CREATOR-FLYWHEEL': false,
          'SUPPORT-POOLS': false,
        },
      },
    })),
}));
