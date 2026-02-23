'use client';

import { useRegionStore } from '@/app/stores/rpcStore';
import { getHyperEvmChain, type Region } from '@/config/chains';
import { useWallets } from '@privy-io/react-auth';
import { useCallback, useMemo } from 'react';

function normalizeChainId(id: unknown): number | undefined {
  if (typeof id === 'number') return Number.isFinite(id) ? id : undefined;
  if (typeof id === 'string') {
    const s = id.trim().toLowerCase();
    if (s.startsWith('eip155:')) return Number(s.split(':')[1]) || undefined;
    if (s.startsWith('0x')) return parseInt(s, 16);
    const n = Number(s);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

type AnyWallet = {
  address?: string;
  chainType?: string;
  walletClientType?: string;
  connected?: boolean;
  chainId?: unknown;
  getEthereumProvider?: () => Promise<any>;
  switchChain?: (id: number) => Promise<any>;
};

export function useSwitchToHyperEvm() {
  const region = useRegionStore((s) => s.region as Region);
  const targetChain = useMemo(() => getHyperEvmChain(region), [region]);
  const { wallets } = useWallets();

  const isEvmWallet = (w?: AnyWallet) =>
    !!w && (w.chainType === 'ethereum' || String(w.address || '').startsWith('0x'));
  const isPhantomEvm = (w?: AnyWallet) => !!w && /phantom/i.test(String(w.walletClientType)) && isEvmWallet(w);

  const selectEvmWallet = (ws: AnyWallet[] = []) => {
    const evm = ws.filter((w) => isEvmWallet(w) && !isPhantomEvm(w));
    return evm.find((w) => w.walletClientType === 'privy') ?? evm.find((w) => w.connected) ?? evm[0] ?? undefined;
  };

  const primaryWallet = useMemo(() => selectEvmWallet(wallets as any), [wallets]);
  const currentChainId = useMemo(() => normalizeChainId(primaryWallet?.chainId), [primaryWallet]);

  const onWrongNetwork =
    !!primaryWallet && currentChainId !== undefined && currentChainId !== targetChain.id && currentChainId !== 56;
  const targetName = targetChain?.name ?? 'HyperEVM';

  const switchToHyperEvm = useCallback(async () => {
    try {
      const targetDec = Number(targetChain.id);
      const targetHex = `0x${targetDec.toString(16)}`;
      const provider = await primaryWallet?.getEthereumProvider?.();
      const hasReq = !!provider?.request;
      const reloadNow = () => {
        if (typeof window !== 'undefined') window.location.reload();
      };

      let detach: (() => void) | undefined;
      if (provider?.on && provider?.removeListener) {
        const onChainChanged = (id: unknown) => {
          const s = String(id).toLowerCase();
          if (s === targetHex || s === String(targetDec) || s.endsWith(`:${targetDec}`)) {
            provider.removeListener('chainChanged', onChainChanged);
            reloadNow();
          }
        };
        provider.on('chainChanged', onChainChanged);
        detach = () => provider.removeListener('chainChanged', onChainChanged);
      }

      if (primaryWallet?.switchChain) {
        await primaryWallet.switchChain(targetDec);
      } else if (hasReq) {
        try {
          await provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: targetHex }],
          });
        } catch (err: any) {
          const needsAdd =
            err?.code === 4902 || /unrecognized|unknown chain|not added/i.test(String(err?.message || ''));
          if (!needsAdd) throw err;

          const rpcUrls =
            targetChain?.rpcUrls?.default?.http ??
            // @ts-expect-error public might exist
            targetChain?.rpcUrls?.public?.http ??
            targetChain?.rpcUrls ??
            [];

          const blockExplorerUrls = [targetChain?.blockExplorers?.default?.url].filter(Boolean) as string[];

          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: targetHex,
                chainName: targetName,
                nativeCurrency: targetChain?.nativeCurrency ?? {
                  name: 'HYPE',
                  symbol: 'HYPE',
                  decimals: 18,
                },
                rpcUrls,
                blockExplorerUrls,
              },
            ],
          });

          await provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: targetHex }],
          });
        }
      }

      setTimeout(() => {
        detach?.();
        reloadNow();
      }, 800);
    } catch {}
  }, [primaryWallet, targetChain, targetName]);

  return { onWrongNetwork, targetName, switchToHyperEvm, currentChainId } as const;
}
