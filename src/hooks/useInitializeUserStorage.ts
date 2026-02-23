import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useEffect } from 'react';

export const useInitializeUserStorage = () => {
  const { user, ready, authenticated } = usePrivy();
  const { wallets } = useWallets();

  useEffect(() => {
    if (ready && authenticated && user && wallets?.[0]?.address) {
      const userStorageKey = `preset-settings:${user.id}:${wallets[0].address}`;

      (usePresetSettingsStore.persist as any).setOptions({
        name: userStorageKey,
      });

      (usePresetSettingsStore.persist as any).rehydrate();
    } else if (ready && !authenticated) {
      (usePresetSettingsStore.persist as any).setOptions({
        name: 'preset-settings-anonymous',
      });

      (usePresetSettingsStore.persist as any).rehydrate();
    }
  }, [ready, authenticated, user, wallets]);
};
