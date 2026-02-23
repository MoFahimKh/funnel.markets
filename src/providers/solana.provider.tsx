'use client';

import React, { useMemo } from 'react';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from '@solana/wallet-adapter-wallets';

import '@solana/wallet-adapter-react-ui/styles.css';

const RPC_ENDPOINT = 'https://mainnet.helius-rpc.com/?api-key=1f207793-2938-4dfd-b172-697b314a4197'

export default function SolanaWalletProvider({
  children,
}: { children: React.ReactNode }) {
  const rawWallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      // new MetaMaskWalletAdapter(), // ← add ONLY IF you really want it
    ],
    []
  );

  const wallets = useMemo(() => {
    const map = new Map<string, any>();
    for (const w of rawWallets) {
      const name = (w as any)?.name ?? (w as any)?.adapter?.name;
      if (!map.has(name)) map.set(name, w);
    }
    return Array.from(map.values());
  }, [rawWallets]);

  return (
    <ConnectionProvider endpoint={RPC_ENDPOINT}>
      <WalletProvider
        wallets={wallets}
        autoConnect={false}
        localStorageKey="solana-wallet"
        onError={(e) => console.error('Solana wallet error:', e)}
      >
    
        <WalletModalProvider /* featuredWallets={0} */>
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
