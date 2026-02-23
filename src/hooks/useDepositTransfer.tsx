import { BSC_ADAPTER, HBNB_COMPOSER } from '@/constants/constants';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

const HYPEREVM_CHAIN_ID = 999;
const HYPEREVM_RPC = 'https://rpc.hyperliquid.xyz/evm';
const HL_EXCHANGE_URL = 'https://api-ui.hyperliquid.xyz/exchange';

const BSC_CHAIN_ID = 56;
const BSC_CHAIN_ID_HEX = '0x38';
const BSC_RPC = 'https://binance.llamarpc.com';

const ARBITRUM_CHAIN_ID = 42161;
const ARBITRUM_CHAIN_ID_HEX = '0xa4b1';
const ARBITRUM_RPC = 'https://arb-one.api.pocket.network';

const HYPER_EVM_EID = 30100;

const USDC_ADDRESS_HYPEREVM = '0xb88339CB7199b77E23DB6E890353E22632Ba630f';
const USDH_ADDRESS_HYPEREVM = '0x111111a1a0667d36bD57c0A9f569b98057111111';

const USDC_ADDRESS_ARBITRUM = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';

const BRIDGE_ADDRESS_HYPEREVM = '0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24';
const BRIDGE_ADDRESS_ARBITRUM = '0x2df1c51E09aECF9cacB7bc98cB1742757f163dF7';

const WBNB_BSC = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
];

const BRIDGE_ABI = ['function deposit(uint256 amount, uint32 destinationDomain) external'];
const BRIDGE_ABI_ARBITRUM = ['function deposit(uint256 amount, address recipient) external'];

const WBNB_ABI = ['function deposit() payable', 'function approve(address spender, uint256 amount) returns (bool)'];

const IOFT_ABI = [
  'function quoteSend((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), bool payInLzToken) view returns (uint256 nativeFee, uint256 lzTokenFee)',
  'function send((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), (uint256 nativeFee, uint256 lzTokenFee), address refundAddress) payable',
];

const WORKER_ID_EXECUTOR = 1;
const OPTION_TYPE_LZRECEIVE = 1;
const OPTION_TYPE_LZCOMPOSE = 3;
const OPTIONS_TYPE_3 = 3;
const LZ_RECEIVE_GAS = BigInt(200000);
const LZ_COMPOSE_GAS = BigInt(200000);

function encodeLzReceiveOption(gas: bigint, value: bigint = BigInt(0)): string {
  return (
    value === BigInt(0)
      ? ethers.solidityPacked(['uint128'], [gas])
      : ethers.solidityPacked(['uint128', 'uint128'], [gas, value])
  ) as string;
}
function encodeLzComposeOption(index: number, gas: bigint, value: bigint = BigInt(0)): string {
  return (
    value === BigInt(0)
      ? ethers.solidityPacked(['uint16', 'uint128'], [index, gas])
      : ethers.solidityPacked(['uint16', 'uint128', 'uint128'], [index, gas, value])
  ) as string;
}
function addExecutorOption(options: string, optionType: number, optionData: string): string {
  const optionBytes = ethers.getBytes(optionData);
  const optionSize = optionBytes.length + 1;
  const header = ethers.solidityPacked(['uint8', 'uint16', 'uint8'], [WORKER_ID_EXECUTOR, optionSize, optionType]);
  return ethers.hexlify(ethers.concat([options, header, optionData])) as string;
}
function buildExecutorOptionsWithCompose(): string {
  let options = ethers.solidityPacked(['uint16'], [OPTIONS_TYPE_3]) as string;
  const receiveData = encodeLzReceiveOption(LZ_RECEIVE_GAS);
  options = addExecutorOption(options, OPTION_TYPE_LZRECEIVE, receiveData);
  const composeData = encodeLzComposeOption(0, LZ_COMPOSE_GAS);
  options = addExecutorOption(options, OPTION_TYPE_LZCOMPOSE, composeData);
  return options;
}
function addressToBytes32(addr: string): string {
  return ethers.zeroPadValue(addr, 32);
}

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
    sourceDex: '', // Perps
    destinationDex: 'spot', // Spot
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

export function useDepositTransfer(tokenSymbol: string | null = 'USDC', networkName: string = 'HyperEVM') {
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string>('0');
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'switching' | 'wrapping' | 'approving' | 'depositing'>('idle');

  const wallet = wallets[0];
  const address = wallet?.address;

  const isBnb = tokenSymbol === 'BNB';
  const isUsdh = tokenSymbol === 'USDH';
  const isArbitrum = networkName === 'Arbitrum';

  const fetchBalance = useCallback(async () => {
    if (!address) return;
    try {
      setLoadingBalance(true);
      if (isBnb) {
        const bscProvider = new ethers.JsonRpcProvider(BSC_RPC);
        const bal = await bscProvider.getBalance(address);
        setBalance(ethers.formatUnits(bal, 18));
        setLoadingBalance(false);
      } else if (isArbitrum) {
        const arbProvider = new ethers.JsonRpcProvider(ARBITRUM_RPC);
        const tokenAddress = isUsdh ? ethers.ZeroAddress : USDC_ADDRESS_ARBITRUM;
        if (tokenAddress === ethers.ZeroAddress) {
          setBalance('0');
          return;
        }
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, arbProvider);
        const rawBal = await tokenContract.balanceOf(address);
        setBalance(ethers.formatUnits(rawBal, 6));
        setLoadingBalance(false);
      } else {
        const hyperProvider = new ethers.JsonRpcProvider(HYPEREVM_RPC);
        const tokenAddress = isUsdh ? USDH_ADDRESS_HYPEREVM : USDC_ADDRESS_HYPEREVM;
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, hyperProvider);
        const rawBal = await tokenContract.balanceOf(address);
        setBalance(ethers.formatUnits(rawBal, 6));
        setLoadingBalance(false);
      }
    } catch (e) {
      console.warn('Failed to fetch balance', e);
      setBalance('0');
    }
  }, [address, isBnb, isUsdh, isArbitrum]);

  useEffect(() => {
    fetchBalance();
    const i = setInterval(fetchBalance, 10000);
    return () => clearInterval(i);
  }, [fetchBalance]);

  const deposit = async (amount: string) => {
    if (!wallet) throw new Error('Wallet not connected');

    setIsLoading(true);
    setStatus('idle');

    try {
      const provider = await wallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      if (isBnb) {
        // ... (BNB Logic Unchanged) ...
        setStatus('switching');
        const network = await ethersProvider.getNetwork();
        if (Number(network.chainId) !== BSC_CHAIN_ID) {
          try {
            await provider.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: BSC_CHAIN_ID_HEX }],
            });
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (error) {
            throw new Error('Please switch to BNB Chain');
          }
        }
        const amountWei = ethers.parseUnits(amount, 18);
        const wbnbContract = new ethers.Contract(WBNB_BSC, WBNB_ABI, signer);
        const ioftContract = new ethers.Contract(BSC_ADAPTER, IOFT_ABI, signer);
        setStatus('wrapping');
        const wrapTx = await wbnbContract.deposit({ value: amountWei });
        await wrapTx.wait();
        setStatus('approving');
        const approveTx = await wbnbContract.approve(BSC_ADAPTER, amountWei);
        await approveTx.wait();
        setStatus('depositing');
        const toAddressBytes32 = addressToBytes32(HBNB_COMPOSER);
        const abiCoder = ethers.AbiCoder.defaultAbiCoder();
        const composeMsg = abiCoder.encode(['uint256', 'address'], [0, address]);
        const extraOptions = buildExecutorOptionsWithCompose();
        const sendParams = {
          dstEid: HYPER_EVM_EID,
          to: toAddressBytes32,
          amountLD: amountWei,
          minAmountLD: amountWei,
          extraOptions: extraOptions,
          composeMsg: composeMsg,
          oftCmd: '0x',
        };
        const [nativeFee] = await ioftContract.quoteSend(sendParams, false);
        const sendTx = await ioftContract.send(sendParams, { nativeFee, lzTokenFee: 0 }, address, { value: nativeFee });
        await sendTx.wait();
      } else if (isArbitrum) {
        // ... (Arbitrum Logic Unchanged) ...
        setStatus('switching');
        const network = await ethersProvider.getNetwork();
        if (Number(network.chainId) !== ARBITRUM_CHAIN_ID) {
          try {
            await provider.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: ARBITRUM_CHAIN_ID_HEX }],
            });
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (switchError: any) {
            throw new Error('Please switch to Arbitrum One');
          }
        }
        const parsedAmount = ethers.parseUnits(amount, 6);
        const tokenAddress = isUsdh ? ethers.ZeroAddress : USDC_ADDRESS_ARBITRUM;
        if (tokenAddress === ethers.ZeroAddress) throw new Error('Token not supported on Arbitrum');
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
        const bridgeContract = new ethers.Contract(BRIDGE_ADDRESS_ARBITRUM, BRIDGE_ABI_ARBITRUM, signer);
        setStatus('approving');
        const currentAllowance = await tokenContract.allowance(address, BRIDGE_ADDRESS_ARBITRUM);
        if (currentAllowance < parsedAmount) {
          const approveTx = await tokenContract.approve(BRIDGE_ADDRESS_ARBITRUM, parsedAmount);
          await approveTx.wait();
        }
        setStatus('depositing');
        const depositTx = await bridgeContract.deposit(parsedAmount, address);
        await depositTx.wait();
      } else {
        // === HYPEREVM FLOW (Modified) ===
        setStatus('switching');
        const network = await ethersProvider.getNetwork();
        if (Number(network.chainId) !== HYPEREVM_CHAIN_ID) {
          try {
            await provider.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: '0x3e7' }],
            });
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (switchError: any) {
            throw new Error('Please switch to HyperEVM network');
          }
        }

        const parsedAmount = ethers.parseUnits(amount, 6);
        const tokenAddress = isUsdh ? USDH_ADDRESS_HYPEREVM : USDC_ADDRESS_HYPEREVM;
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
        const bridgeContract = new ethers.Contract(BRIDGE_ADDRESS_HYPEREVM, BRIDGE_ABI, signer);

        // 1. Approve
        setStatus('approving');
        const currentAllowance = await tokenContract.allowance(address, BRIDGE_ADDRESS_HYPEREVM);
        if (currentAllowance < parsedAmount) {
          const approveTx = await tokenContract.approve(BRIDGE_ADDRESS_HYPEREVM, parsedAmount);
          await approveTx.wait();
        }

        setStatus('depositing');
        const depositTx = await bridgeContract.deposit(parsedAmount, 0);
        await depositTx.wait();

        toast.loading('Moving funds to Spot...', { id: 'deposit-toast' });

        await new Promise((resolve) => setTimeout(resolve, 3000));

        const tokenString = isUsdh ? `USDH:${USDH_ADDRESS_HYPEREVM}` : `USDC:0x6d1e7cde53ba9467b783cb7c530ce054`;

        await transferPerpsToSpot(amount, tokenString, signer, address!);

        toast.dismiss('deposit-toast');
      }

      fetchBalance();
    } catch (error: any) {
      console.error('Deposit Error:', error);
      throw error;
    } finally {
      setIsLoading(false);
      setStatus('idle');
    }
  };

  return { balance, depositFromHyperEVM: deposit, isLoading, status, refetch: fetchBalance, loadingBalance };
}
