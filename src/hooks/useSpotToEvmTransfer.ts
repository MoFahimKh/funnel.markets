import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';
const HYPEREVM_BRIDGE_ADDRESS = '0x2000000000000000000000000000000000000000';

export function useSpotToEvmTransfer(tokenSymbol: string | null) {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);

  const wallet = wallets[0];
  const address = wallet?.address;

  // 1. Fetch Spot Balance for the selected token
  const fetchBalance = useCallback(async () => {
    if (!address || !tokenSymbol) return;
    try {
      const res = await fetch(HL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'spotClearinghouseState', user: address }),
      });
      const data = await res.json();

      const tokenBal = data?.balances?.find((b: any) => b.coin === tokenSymbol);
      setBalance(tokenBal?.total || '0');
    } catch (e) {
      console.error('Failed to fetch spot balance', e);
      setBalance('0');
    }
  }, [address, tokenSymbol]);

  useEffect(() => {
    fetchBalance();
    // Refresh interval
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  // 2. Withdraw (Spot -> HyperEVM)
  const transferToEvm = async (amount: string) => {
    if (!wallet || !address || !tokenSymbol) throw new Error('Invalid state');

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

      // Construct action: Destination is the Bridge Address
      const action = {
        hyperliquidChain: 'Mainnet',
        destination: HYPEREVM_BRIDGE_ADDRESS,
        sourceDex: 'spot',
        destinationDex: 'spot',
        token: tokenSymbol, // Dynamic token symbol (HYPE, USDC, PURR, etc.)
        amount: amount,
        fromSubAccount: '',
        nonce: timestamp,
      };

      // Sign
      const signatureHex = await signer.signTypedData(domain, types, action);
      const sig = ethers.Signature.from(signatureHex);

      // Post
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

  return { balance, transferToEvm, isLoading, refetch: fetchBalance };
}
