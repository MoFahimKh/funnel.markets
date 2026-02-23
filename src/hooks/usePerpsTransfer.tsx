import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';

export type PerpsTransferDirection = 'spotToPerps' | 'perpsToSpot';

export function usePerpsTransfer(direction: PerpsTransferDirection) {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);

  const wallet = wallets[0];
  const address = wallet?.address;

  // 1. Fetch Balance based on Direction
  const fetchBalance = useCallback(async () => {
    if (!address) return;
    try {
      let endpoint = '';
      let body = {};

      if (direction === 'spotToPerps') {
        // Fetch Spot USDC Balance
        endpoint = 'spotClearinghouseState';
        body = { type: endpoint, user: address };
      } else {
        // Fetch Perps USDC Balance
        endpoint = 'clearinghouseState';
        body = { type: endpoint, user: address };
      }

      const res = await fetch(HL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (direction === 'spotToPerps') {
        const usdc = data?.balances?.find((b: any) => b.coin === 'USDC');
        setBalance(usdc?.total || '0');
      } else {
        setBalance(data?.withdrawable || '0');
      }
    } catch (e) {
      console.error('Failed to fetch balance', e);
      setBalance('0');
    }
  }, [address, direction]);

  useEffect(() => {
    fetchBalance();
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  const executeTransfer = async (amount: string) => {
    if (!wallet || !address) throw new Error('Wallet not connected');

    setIsLoading(true);
    try {
      const provider = await wallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();
      const timestamp = Date.now();

      const domain = {
        name: 'HyperliquidSignTransaction',
        version: '1',
        chainId: 999,
        verifyingContract: ethers.ZeroAddress,
      };

      const types = {
        'HyperliquidTransaction:SendAsset': [
          { name: 'hyperliquidChain', type: 'string' },
          { name: 'destination', type: 'string' },
          { name: 'sourceDex', type: 'string' },
          { name: 'destinationDex', type: 'string' },
          { name: 'token', type: 'string' },
          { name: 'amount', type: 'string' },
          { name: 'fromSubAccount', type: 'string' },
          { name: 'nonce', type: 'uint64' },
        ],
      };

      const sourceDex = direction === 'spotToPerps' ? 'spot' : '';
      const destinationDex = direction === 'spotToPerps' ? '' : 'spot';

      const action = {
        hyperliquidChain: 'Mainnet',
        destination: address, // Self transfer
        sourceDex,
        destinationDex,
        token: 'USDC:0x6d1e7cde53ba9467b783cb7c530ce054', // USDC
        amount: amount,
        fromSubAccount: '',
        nonce: timestamp,
      };

      const signatureHex = await signer.signTypedData(domain, types, action);
      const sig = ethers.Signature.from(signatureHex);

      const payload = {
        action: {
          type: 'sendAsset',
          ...action,
          signatureChainId: '0x3e7',
        },
        nonce: timestamp,
        signature: { r: sig.r, s: sig.s, v: sig.v },
      };

      const res = await fetch(HL_EXCHANGE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (result.status === 'ok') {
        fetchBalance();
        return result;
      } else {
        throw new Error(result.response?.data || result.response || 'Transfer failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { balance, executeTransfer, isLoading, refetch: fetchBalance };
}
