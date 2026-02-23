import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';

export function useSendL1Transfer(tokenSymbol: string | null) {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);
  const [tokenIdMap, setTokenIdMap] = useState<Record<string, string>>({});

  const wallet = wallets[0];
  const address = wallet?.address;

  // 1. Fetch Spot Meta to map Symbol -> TokenId (Required for L1 Sends)
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const res = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
        });
        const [meta] = await res.json();

        const map: Record<string, string> = {};
        meta.tokens.forEach((t: any) => {
          // Construct the identifier: "SYMBOL:tokenId"
          map[t.name] = `${t.name}:${t.tokenId}`;
        });
        setTokenIdMap(map);
      } catch (e) {
        console.error('Failed to fetch spot meta', e);
      }
    };
    fetchMeta();
  }, []);

  // 2. Fetch Balance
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
      setBalance('0');
    }
  }, [address, tokenSymbol]);

  useEffect(() => {
    fetchBalance();
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  // 3. Execute Send
  const sendL1 = async (destinationAddress: string, amount: string) => {
    if (!wallet || !address || !tokenSymbol) throw new Error('Invalid state');

    // Resolve the full token identifier (e.g. USDC -> USDC:0x6d1...)
    const fullTokenId = tokenIdMap[tokenSymbol];
    if (!fullTokenId) throw new Error(`Could not resolve tokenId for ${tokenSymbol}`);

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

      const action = {
        hyperliquidChain: 'Mainnet',
        destination: destinationAddress,
        sourceDex: 'spot',
        destinationDex: 'spot',
        token: fullTokenId, // Must be "SYMBOL:TOKEN_ID"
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
        throw new Error(result.response?.data || result.response || 'Send failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { balance, sendL1, isLoading, refetch: fetchBalance };
}
