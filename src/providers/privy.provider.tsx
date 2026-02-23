'use client';

import { useRegionStore } from '@/app/stores/rpcStore';
import { getHyperEvmChain, type Region } from '@/config/chains';
import { addRpcUrlOverrideToChain } from '@privy-io/chains';
import { PrivyProvider, useWallets } from '@privy-io/react-auth';
import { useEffect, useMemo } from 'react';
import { defineChain, type Chain } from 'viem';

function getBscChain(): Chain {
  const rpcUrl = 'https://binance.llamarpc.com';

  const base = defineChain({
    id: 56,
    name: 'BNB Chain',
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
    blockExplorers: { default: { name: 'BscScan', url: 'https://bscscan.com' } },
  });

  return addRpcUrlOverrideToChain ? addRpcUrlOverrideToChain(base, rpcUrl) : base;
}

export default function PrivyProviders({ children }: { children: React.ReactNode }) {
  const region = useRegionStore((s) => s.region as Region);
  const hyper = useMemo(() => getHyperEvmChain(region), [region]);
  const bsc = useMemo(() => getBscChain(), []);

  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID as string}
      key={hyper.id}
      config={{
        defaultChain: hyper,
        supportedChains: [hyper, bsc],
        appearance: { theme: 'dark' },
        loginMethods: ['wallet', 'email'],
        fundingMethodConfig: { moonpay: { useSandbox: true } },
        mfa: { noPromptOnMfaRequired: false },
        embeddedWallets: {
          ethereum: { createOnLogin: 'users-without-wallets' },
          showWalletUIs: false,
        },
      }}>
      <PrivyChainSync defaultChainId={hyper.id} />
      {children}
    </PrivyProvider>
  );
}

// IMPORTANT: don’t force-switch away from BSC forever.
// Only correct “weird/unknown” chains back to default.
function PrivyChainSync({ defaultChainId }: { defaultChainId: number }) {
  const { wallets } = useWallets();

  useEffect(() => {
    const embedded = wallets.find((w) => w.walletClientType === 'privy');
    if (!embedded) return;

    const embeddedId = Number(embedded.chainId);
    const allowed = new Set([defaultChainId, 56]); // ✅ allow BSC & HyperEVM

    if (!allowed.has(embeddedId)) {
      embedded.switchChain?.(defaultChainId).catch(() => {});
    }
  }, [wallets, defaultChainId]);

  return null;
}
