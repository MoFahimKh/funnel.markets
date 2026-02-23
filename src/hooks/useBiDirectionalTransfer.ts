import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

// --- Constants ---
const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';

const HYPEREVM_CHAIN_ID = 999;

// --- Addresses ---
const HYPEREVM_BRIDGE_GENERIC = '0x2222222222222222222222222222222222222222';

// Specific Addresses for USDC CCTP (EVM -> Spot)
const USDC_ADDRESS_HYPEREVM = '0xb88339CB7199b77E23DB6E890353E22632Ba630f';
const BRIDGE_ADDRESS_USDC_CCTP = '0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24';

// --- ABIs ---
const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
];

const BRIDGE_ABI = ['function deposit(uint256 amount, uint32 destinationDomain) external'];

export type TransferDirection = 'spotToEvm' | 'evmToSpot';

// --- Helper: Internal Transfer (Perps -> Spot) ---
async function transferPerpsToSpot(amount: string, tokenString: string, signer: any, userAddress: string) {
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
    destination: userAddress,
    sourceDex: '', // Empty = Perps
    destinationDex: 'spot',
    token: tokenString,
    amount: amount,
    fromSubAccount: '',
    nonce: timestamp,
  };

  const signatureHex = await signer.signTypedData(domain, types, action);
  const sig = ethers.Signature.from(signatureHex);

  const payload = {
    action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
    nonce: timestamp,
    signature: { r: sig.r, s: sig.s, v: sig.v },
  };

  const res = await fetch(HL_EXCHANGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await res.json();
  if (result.status === 'err') throw new Error(result.response);
  return result;
}

// --- Main Hook ---
export function useBiDirectionalTransfer(
  tokenSymbol: string | null,
  direction: TransferDirection,
  tokenId?: string | null,
) {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);
  const [tokenAddress, setTokenAddress] = useState<string | null>(null);

  const wallet = wallets[0];
  const address = wallet?.address;

  // 1. Resolve Token Addresses
  useEffect(() => {
    if (!tokenSymbol) return;
    if (tokenSymbol === 'HYPE') {
      setTokenAddress(null);
      return;
    }
    if (tokenSymbol === 'USDC') {
      setTokenAddress(USDC_ADDRESS_HYPEREVM);
      return;
    }

    const fetchMeta = async () => {
      try {
        const res = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
        });
        const [meta] = await res.json();
        const token = meta.tokens.find((t: any) => t.name === tokenSymbol);
        if (token?.evmContract?.address) {
          setTokenAddress(token.evmContract.address);
        }
      } catch (e) {
        console.error('Meta fetch failed', e);
      }
    };
    fetchMeta();
  }, [tokenSymbol]);

  // 2. Fetch Balances
  const fetchBalance = useCallback(async () => {
    if (!address || !tokenSymbol || !wallet) return;

    try {
      if (direction === 'spotToEvm') {
        // Fetch Spot Balance
        const res = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotClearinghouseState', user: address }),
        });
        const data = await res.json();
        const tokenBal = data?.balances?.find((b: any) => b.coin === tokenSymbol);
        setBalance(tokenBal?.total || '0');
      } else {
        // Fetch EVM Balance
        const provider = await wallet.getEthereumProvider();
        const ethersProvider = new ethers.BrowserProvider(provider);

        if (tokenSymbol === 'HYPE') {
          const bal = await ethersProvider.getBalance(address);
          setBalance(ethers.formatEther(bal));
        } else if (tokenAddress) {
          const contract = new ethers.Contract(tokenAddress, ERC20_ABI, ethersProvider);
          const bal = await contract.balanceOf(address);
          const decimals = await contract.decimals().catch(() => 18);
          setBalance(ethers.formatUnits(bal, decimals));
        }
      }
    } catch (e) {
      console.error('Balance fetch error', e);
      setBalance('0');
    }
  }, [address, tokenSymbol, direction, wallet, tokenAddress]);

  useEffect(() => {
    fetchBalance();
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  // 3. Execute Transfer
  const executeTransfer = async (amount: string) => {
    if (!wallet || !tokenSymbol) throw new Error('Not ready');
    setIsLoading(true);

    try {
      const provider = await wallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      // --- SPOT -> EVM ---
      if (direction === 'spotToEvm') {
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
          destination:
            tokenSymbol === 'HBNB'
              ? '0x200000000000000000000000000000000000017d'
              : tokenSymbol === 'USDH'
                ? '0x2000000000000000000000000000000000000168'
                : tokenSymbol === 'USDC'
                  ? '0x2000000000000000000000000000000000000000'
                  : HYPEREVM_BRIDGE_GENERIC, // Default 0x222...
          sourceDex: 'spot',
          destinationDex: 'spot',
          token: `${tokenSymbol}:${tokenId}`,
          amount: amount,
          fromSubAccount: '',
          nonce: timestamp,
        };

        const signatureHex = await signer.signTypedData(domain, types, action);
        const sig = ethers.Signature.from(signatureHex);

        const res = await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
            nonce: timestamp,
            signature: { r: sig.r, s: sig.s, v: sig.v },
          }),
        });
        const resData = await res.json();
        if (resData.status !== 'ok') throw new Error(resData.response || 'API Error');
        toast.success(`Bridge to EVM Initiated!`);
      }

      // --- EVM -> SPOT ---
      else {
        const net = await ethersProvider.getNetwork();
        if (Number(net.chainId) !== HYPEREVM_CHAIN_ID) {
          await provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x3e7' }],
          });
        }

        // >>> SPECIAL LOGIC: USDC (CCTP) <<<
        if (tokenSymbol === 'USDC') {
          const parsedAmount = ethers.parseUnits(amount, 6);
          const tokenContract = new ethers.Contract(USDC_ADDRESS_HYPEREVM, ERC20_ABI, signer);
          const bridgeContract = new ethers.Contract(BRIDGE_ADDRESS_USDC_CCTP, BRIDGE_ABI, signer);

          // A. Approve Bridge
          toast.loading('Approving USDC Bridge...', { id: 'transfer-toast' });
          const currentAllowance = await tokenContract.allowance(address, BRIDGE_ADDRESS_USDC_CCTP);
          if (currentAllowance < parsedAmount) {
            const approveTx = await tokenContract.approve(BRIDGE_ADDRESS_USDC_CCTP, parsedAmount);
            await approveTx.wait();
          }

          // B. Deposit to Bridge (CCTP)
          toast.loading('Depositing USDC to Bridge...', { id: 'transfer-toast' });
          const depositTx = await bridgeContract.deposit(parsedAmount, 0);
          await depositTx.wait();

          // C. Wait for Perps indexing
          toast.loading('Moving funds from Perps to Spot...', { id: 'transfer-toast' });
          await new Promise((resolve) => setTimeout(resolve, 3000));

          // D. Internal Transfer (Perps -> Spot)
          const tokenString = `USDC:0x6d1e7cde53ba9467b783cb7c530ce054`;
          await transferPerpsToSpot(amount, tokenString, signer, address!);

          toast.success('USDC Transferred to Spot!', { id: 'transfer-toast' });
        }
        // >>> STANDARD LOGIC: HYPE <<<
        else if (tokenSymbol === 'HYPE') {
          toast.loading('Bridging HYPE to Spot...', { id: 'transfer-toast' });
          const tx = await signer.sendTransaction({
            to: HYPEREVM_BRIDGE_GENERIC,
            value: ethers.parseEther(amount),
            data: '0x',
          });
          await tx.wait();
          toast.success('Transfer Complete!', { id: 'transfer-toast' });
        }
        // >>> STANDARD LOGIC: OTHER ERC20s <<<
        else {
          if (!tokenAddress) throw new Error('Token address not found');
          toast.loading(`Bridging ${tokenSymbol} to Spot...`, { id: 'transfer-toast' });

          const contract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
          const decimals = await contract.decimals().catch(() => 18);
          const parsedAmt = ethers.parseUnits(amount, decimals);

          const tx = await contract.transfer(HYPEREVM_BRIDGE_GENERIC, parsedAmt);
          await tx.wait();
          toast.success('Transfer Complete!', { id: 'transfer-toast' });
        }
      }

      fetchBalance();
    } catch (error: any) {
      console.error('Transfer Error', error);
      if (error.code === 'ACTION_REJECTED' || error.code === 4001 || error.message?.includes('user rejected')) {
        toast.dismiss('transfer-toast');
        throw error;
      } else {
        throw error;
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { balance, executeTransfer, isLoading, refetch: fetchBalance };
}
