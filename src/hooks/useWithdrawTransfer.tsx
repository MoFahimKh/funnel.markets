import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';

const HYPEREVM_BRIDGE_ADDRESS = '0x2222222222222222222222222222222222222222';
const USDC_BRIDGE_ADDRESS = '0x2000000000000000000000000000000000000000';
const HBNB_HYPEREVM_ADDRESS = '0x99603f5cb890faca5cc5495ccc74391cdffa28bc';
const HBNB_COMPOSER = '0xdbd8787034c44243e336b9e27c73330666063b78';
const BSC_EID = 30102;
const HYPER_EVM_EID = 30100;

const IOFT_ABI = [
  'function quoteSend((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), bool payInLzToken) view returns (uint256 nativeFee, uint256 lzTokenFee)',
  'function send((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), (uint256 nativeFee, uint256 lzTokenFee), address refundAddress) payable',
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

export function useWithdrawTransfer(tokenSymbol: string | null = 'USDC') {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const wallet = wallets[0];
  const address = wallet?.address;

  const fetchBalance = useCallback(async () => {
    if (!address) return;
    try {
      setBalanceLoading(true);
      const body = { type: 'spotClearinghouseState', user: address };
      const res = await fetch(HL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      let targetCoin = 'USDC';
      if (tokenSymbol === 'HBNB') targetCoin = 'HBNB';
      if (tokenSymbol === 'USDH') targetCoin = 'USDH';

      const coinBal = data?.balances?.find((b: any) => b.coin === targetCoin);

      setBalance(coinBal?.total || '0');
      setBalanceLoading(false);
    } catch (e) {
      console.error('Failed to fetch spot balance', e);
    }
  }, [address, tokenSymbol]);

  useEffect(() => {
    fetchBalance();
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  const withdrawToHyperEVM = async (amount: string) => {
    if (!wallet || !address) throw new Error('Wallet not connected');

    setIsLoading(true);
    try {
      const provider = await wallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();
      const timestamp = Date.now();

      if (tokenSymbol === 'USDC') {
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

        const action1 = {
          hyperliquidChain: 'Mainnet',
          destination: address,
          sourceDex: 'spot',
          destinationDex: '',
          token: 'USDC:0x6d1e7cde53ba9467b783cb7c530ce054',
          amount: amount,
          fromSubAccount: '',
          nonce: timestamp,
        };

        const sig1Hex = await signer.signTypedData(domain, types, action1);
        const sig1 = ethers.Signature.from(sig1Hex);

        await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { type: 'sendAsset', ...action1, signatureChainId: '0x3e7' },
            nonce: timestamp,
            signature: { r: sig1.r, s: sig1.s, v: sig1.v },
          }),
        });

        const action2 = {
          hyperliquidChain: 'Mainnet',
          destination: tokenSymbol === 'USDC' ? USDC_BRIDGE_ADDRESS : HYPEREVM_BRIDGE_ADDRESS,
          sourceDex: '',
          destinationDex: 'spot',
          token: 'USDC',
          amount: amount,
          fromSubAccount: '',
          nonce: timestamp + 1,
        };

        const sig2Hex = await signer.signTypedData(domain, types, action2);
        const sig2 = ethers.Signature.from(sig2Hex);

        const res2 = await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { type: 'sendAsset', ...action2, signatureChainId: '0x3e7' },
            nonce: timestamp + 1,
            signature: { r: sig2.r, s: sig2.s, v: sig2.v },
          }),
        });

        const result2 = await res2.json();
        if (result2.status !== 'ok') throw new Error(result2.response || 'Bridge failed');
      } else if (tokenSymbol === 'BNB') {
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
          destination: '0x2f976229339e0970597274070222097722740209',
          sourceDex: 'spot',
          destinationDex: 'spot',
          token: 'HBNB:0xbd6af8c18f3e56d2da95a3c81d18e814',
          amount: amount,
          fromSubAccount: '',
          nonce: timestamp,
        };

        const sigHex = await signer.signTypedData(domain, types, action);
        const sig = ethers.Signature.from(sigHex);

        await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
            nonce: timestamp,
            signature: { r: sig.r, s: sig.s, v: sig.v },
          }),
        });

        const network = await ethersProvider.getNetwork();
        if (Number(network.chainId) !== 999) {
          await provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x3e7' }],
          });
        }

        const ioft = new ethers.Contract(HBNB_HYPEREVM_ADDRESS, IOFT_ABI, signer);
        const erc20 = new ethers.Contract(HBNB_HYPEREVM_ADDRESS, ERC20_ABI, signer);

        const amountWei = ethers.parseUnits(amount, 18);
        const allowance = await erc20.allowance(address, HBNB_HYPEREVM_ADDRESS);

        if (allowance < amountWei) {
          const txApprove = await erc20.approve(HBNB_HYPEREVM_ADDRESS, ethers.MaxUint256);
          await txApprove.wait();
        }

        const toAddressBytes32 = ethers.zeroPadValue(address, 32);
        const sendParams = {
          dstEid: BSC_EID,
          to: toAddressBytes32,
          amountLD: amountWei,
          minAmountLD: amountWei,
          extraOptions: '0x',
          composeMsg: '0x',
          oftCmd: '0x',
        };

        const [nativeFee] = await ioft.quoteSend(sendParams, false);
        const tx = await ioft.send(sendParams, { nativeFee, lzTokenFee: 0 }, address, { value: nativeFee });
        await tx.wait();
      } else if (tokenSymbol === 'USDH') {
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
          destination: HYPEREVM_BRIDGE_ADDRESS,
          sourceDex: 'spot',
          destinationDex: 'spot',
          token: 'USDH:0x54e00a5988577cb0b0c9ab0cb6ef7f4b',
          amount: amount,
          fromSubAccount: '',
          nonce: timestamp,
        };

        const sigHex = await signer.signTypedData(domain, types, action);
        const sig = ethers.Signature.from(sigHex);

        const res = await fetch(HL_EXCHANGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: { type: 'sendAsset', ...action, signatureChainId: '0x3e7' },
            nonce: timestamp,
            signature: { r: sig.r, s: sig.s, v: sig.v },
          }),
        });

        const result = await res.json();
        if (result.status !== 'ok') throw new Error(result.response || 'Transfer failed');
      }

      fetchBalance();
    } finally {
      setIsLoading(false);
    }
  };

  return { balance, withdrawToHyperEVM, isLoading, refetch: fetchBalance, balanceLoading };
}
