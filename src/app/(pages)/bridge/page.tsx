'use client';

import { BN } from '@coral-xyz/anchor';
import { oft as lzOft } from '@layerzerolabs/oft-v2-solana-sdk';
import { publicKey as umiPublicKey } from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { getAssociatedTokenAddressSync, getMint, TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import axios from 'axios';
import bs58 from 'bs58';
import { ethers } from 'ethers';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

import { BridgeBanner } from '@/components/bridge/BridgeBanner.component';
import { BridgeTokenSection } from '@/components/bridge/BridgeTokenSection.component';
import {
  BridgeTransactionDetails,
  formatPriceWithSubscriptBridge,
} from '@/components/bridge/BridgeTransactionDetails.component';

import TradeAndSendSection, { TradeAndSendPayload } from '@/components/bridge/TradeAndSendSection.component';
import SwapButton from '@/components/common/swapInterchange.component';
import {
  ASDAS_HYPERCORE,
  BSC_ADAPTER,
  BSC_EID,
  BSC_RPC,
  HBNB_COMPOSER,
  HBNB_HYPEREVM_ADDRESS,
  HYPER_EVM_EID,
  HYPER_EVM_TOKABU,
  HYPERCORE_API,
  HYPERCORE_BRIDGE_ADDRESS,
  HYPERCORE_TESTNET_API,
  LZ_ENDPOINT_PROGRAM_ID,
  OFT_ADAPTERS,
  RPC_URL,
  SOLANA_EID,
} from '@/constants/constants';
import { getPrivySignerOnChain } from '@/helper/tokenHelper';
import { CCIP_SELECTOR_HYPERLIQUID, ccipQuote, ccipSend, USDUC_MINT_SOL } from '@/lib/ccipSolana';
import * as oft from '@/lib/oft';
import { patchUmiGetAccounts } from '@/lib/umiChunk';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { BridgeConfirmationModal, BridgeModalError } from './bridgeConfirmationModal';

// ==========================================
// CONSTANTS & ABIs
// ==========================================

export type ChainKey = 'solana' | 'hyperevm' | 'bsc' | 'hypercore';

export interface ChainMeta {
  key: ChainKey;
  label: string;
  iconUrl: string;
}

export interface BridgeToken {
  symbol: string;
  name: string;
  iconSvg: string;
  iconPng: string;
  decimals: number;
  address: string | 'dynamic';
  balance: string;
  chain: ChainKey;
}

// CCIP CONSTANTS
const CCIP_SOLANA_SELECTOR = '124615329519749607';
const CCIP_HYPEREVM_ROUTER = '0x13b3332b66389b1467ca6ebd6fa79775ccef65ec';
const DEST_SELECTOR_SOLANA = BigInt(CCIP_SOLANA_SELECTOR);
const SOLANA_USDUC_MINT = 'CB9dDufT3ZuQXqqSfa1c5kY935TEreyBw9XJXxHKpump';
const HYPEREVM_USDUC = '0x61ef9543F8919Bb06e374b3bb58A17725e34F9d9';
const USDUC_DECIMALS_SOL = 6;
const USDUC_DECIMALS_EVM = 6;

// LAYERZERO / EVM CONSTANTS
const HYPEREVM_RPC = process.env.NEXT_PUBLIC_RPC_GLOBAL || 'https://rpc.hyperliquid.xyz/evm';
const BSC_CHAIN_ID_HEX = '0x38';
const HYPEREVM_CHAIN_ID_HEX = '0x3e7';
const HL_SIGN_CHAIN_ID_HEX = '0x66eee'; // 421614
const HYPERCORE_HYPE_TOKEN_HEX = '0x0d01dc56dcaaca66ad901c959b4011ec';
const IOFT_HBNB_HYPEREVM = '0x99603F5Cb890faca5CC5495CcC74391cdffA28bC';

// ABIs
const ERC20_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
] as const;

const IOFT_ABI = [
  'function token() view returns (address)',
  'function decimals() view returns (uint8)',
  'function quoteSend((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), bool payInLzToken) view returns (uint256 nativeFee, uint256 lzTokenFee)',
  'function send((uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), (uint256 nativeFee, uint256 lzTokenFee), address refundAddress) payable',
] as const;

const ERC20_APPROVE_ABI = [
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
] as const;

const CCIP_ROUTER_ABI = [
  'function getFee(uint64, (bytes receiver, bytes data, (address token, uint256 amount)[] tokenAmounts, address feeToken, bytes extraArgs)) view returns (uint256)',
  'function ccipSend(uint64, (bytes receiver, bytes data, (address token, uint256 amount)[] tokenAmounts, address feeToken, bytes extraArgs)) payable returns (bytes32)',
] as const;

const WBNB_DEPOSIT_ABI = ['function deposit() payable'] as const;

// LAYERZERO OPTIONS
//@ts-expect-error : ignore
const LZ_RECEIVE_GAS = 90_000n;
//@ts-expect-error : ignore
const LZ_RECEIVE_VALUE = 0n;
//@ts-expect-error : ignore
const LZ_COMPOSE_GAS = 300_000n;
//@ts-expect-error : ignore
const LZ_COMPOSE_VALUE = 0n;
const WORKER_ID_EXECUTOR = 1;
const OPTION_TYPE_LZRECEIVE = 1;
const OPTION_TYPE_LZCOMPOSE = 3;
const OPTIONS_TYPE_3 = 3;

function encodeLzReceiveOption(gas: bigint, value: bigint): `0x${string}` {
  return (
    value === BigInt(0)
      ? ethers.solidityPacked(['uint128'], [gas])
      : ethers.solidityPacked(['uint128', 'uint128'], [gas, value])
  ) as `0x${string}`;
}

function encodeLzComposeOption(index: number, gas: bigint, value: bigint): `0x${string}` {
  return (
    value === BigInt(0)
      ? ethers.solidityPacked(['uint16', 'uint128'], [index, gas])
      : ethers.solidityPacked(['uint16', 'uint128', 'uint128'], [index, gas, value])
  ) as `0x${string}`;
}

function addExecutorOption(options: `0x${string}`, optionType: number, optionData: `0x${string}`): `0x${string}` {
  const optionBytes = ethers.getBytes(optionData);
  const optionSize = optionBytes.length + 1;
  const header = ethers.solidityPacked(['uint8', 'uint16', 'uint8'], [WORKER_ID_EXECUTOR, optionSize, optionType]);
  return ethers.hexlify(ethers.concat([options, header, optionData])) as `0x${string}`;
}

function buildExecutorOptionsWithCompose(): `0x${string}` {
  let options = ethers.solidityPacked(['uint16'], [OPTIONS_TYPE_3]) as `0x${string}`;
  if (LZ_RECEIVE_GAS > BigInt(0)) {
    const data = encodeLzReceiveOption(LZ_RECEIVE_GAS, LZ_RECEIVE_VALUE);
    options = addExecutorOption(options, OPTION_TYPE_LZRECEIVE, data);
  }
  if (LZ_COMPOSE_GAS > BigInt(0)) {
    const data = encodeLzComposeOption(0, LZ_COMPOSE_GAS, LZ_COMPOSE_VALUE);
    options = addExecutorOption(options, OPTION_TYPE_LZCOMPOSE, data);
  }
  return options;
}

const EXECUTOR_OPTIONS_WITH_COMPOSE = buildExecutorOptionsWithCompose();

// CCIP UTILS
const SVM_EXTRA_ARGS_V1_TAG = '0x1f3b3aba' as const;
const BYTES32_ZERO = ethers.ZeroHash;

type SVMExtraArgsV1 = {
  computeUnits: number;
  accountIsWritableBitmap: bigint;
  allowOutOfOrderExecution: boolean;
  tokenReceiver: `0x${string}`;
  accounts: `0x${string}`[];
};

function encodeSvmExtraArgsV1(args: SVMExtraArgsV1): `0x${string}` {
  const coder = ethers.AbiCoder.defaultAbiCoder();
  const encoded = coder.encode(
    [
      'tuple(uint32 computeUnits,uint64 accountIsWritableBitmap,bool allowOutOfOrderExecution,bytes32 tokenReceiver,bytes32[] accounts)',
    ],
    [args],
  );
  return ethers.hexlify(ethers.concat([SVM_EXTRA_ARGS_V1_TAG, encoded])) as `0x${string}`;
}

// GENERAL UTILS
async function ensureAllowance(signer: ethers.Signer, owner: string, ioftAddress: string, amountLD: bigint) {
  const ioft = new ethers.Contract(ioftAddress, IOFT_ABI, signer);
  const tokenAddr: string = await ioft.token();
  const erc20 = new ethers.Contract(tokenAddr, ERC20_APPROVE_ABI, signer);
  const current: bigint = await erc20.allowance(owner, ioftAddress);
  if (current < amountLD) {
    const txA = await erc20.approve(ioftAddress, ethers.MaxUint256);
    toast.message('Approval submitted', { description: txA.hash });
    await txA.wait();
  }
}

function toBaseUnits(amount: string, decimals: number): bigint {
  if (!amount) return BigInt(0);
  const [i, f = ''] = amount.split('.');
  const frac = (f + '0'.repeat(decimals)).slice(0, decimals);
  const s = `${i}${frac}`.replace(/^0+/, '') || '0';
  return BigInt(s);
}

function addressToBytes32(addr: string): Buffer {
  const hex = addr.replace(/^0x/, '');
  if (hex.length !== 40) throw new Error('Invalid EVM address');
  return Buffer.concat([Buffer.alloc(12, 0), Buffer.from(hex, 'hex')]);
}

const solanaPkToBytes32 = (base58Pk: string): `0x${string}` => {
  const u8 = bs58.decode(base58Pk);
  if (u8.length !== 32) throw new Error('Invalid Solana pubkey length');
  return ethers.hexlify(ethers.zeroPadValue(u8, 32)) as `0x${string}`;
};

const short = (addr?: string | null) => (addr ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : '');

function debounce<T extends (...a: any[]) => any>(fn: T, ms: number) {
  let t: any;
  return (...args: Parameters<T>) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function toFixedDown(number: any, decimals: any) {
  const factor = Math.pow(10, decimals);
  const roundedDownNumber = Math.floor(number * factor) / factor;
  return roundedDownNumber.toFixed(decimals);
}

async function getPrivyEthersProvider(wallet: any): Promise<ethers.BrowserProvider | null> {
  try {
    if (!wallet) return null;
    if (typeof wallet.getEthersProvider === 'function') {
      const p = await wallet.getEthersProvider();
      if (p) return p as ethers.BrowserProvider;
    }
    if (typeof wallet.getEthereumProvider === 'function') {
      const ethProv = await wallet.getEthereumProvider();
      if (ethProv) return new ethers.BrowserProvider(ethProv);
    }
    if (typeof (window as any).ethereum !== 'undefined') {
      return new ethers.BrowserProvider((window as any).ethereum);
    }
    return null;
  } catch (e) {
    warn('getPrivyEthersProvider failed', e);
    return null;
  }
}

// HYPERCORE TYPES & HELPERS
type HlChain = 'Mainnet' | 'Testnet';

const HL_DOMAIN = {
  name: 'HyperliquidSignTransaction',
  version: '1',
  verifyingContract: '0x0000000000000000000000000000000000000000',
} as const;

const HL_SEND_ASSET_TYPES = {
  EIP712Domain: [
    { name: 'name', type: 'string' },
    { name: 'version', type: 'string' },
    { name: 'chainId', type: 'uint256' },
    { name: 'verifyingContract', type: 'address' },
  ],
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
} as const;

function buildHlSendAssetTypedData(args: {
  chainIdNum: number;
  destination: `0x${string}`;
  token: string;
  amountUi: string;
  nonce: number;
  hyperliquidChain: HlChain;
  signatureChainIdHex: `0x${string}`;
}) {
  const message = {
    destination: args.destination.toLowerCase(),
    sourceDex: 'spot',
    destinationDex: 'spot',
    token: args.token,
    amount: args.amountUi,
    fromSubAccount: '',
    nonce: args.nonce,
    type: 'sendAsset',
    signatureChainId: args.signatureChainIdHex,
    hyperliquidChain: args.hyperliquidChain,
  };

  return {
    domain: { ...HL_DOMAIN, chainId: args.chainIdNum },
    primaryType: 'HyperliquidTransaction:SendAsset',
    types: HL_SEND_ASSET_TYPES,
    message,
  } as const;
}

async function hlSignTypedDataV4(provider: ethers.BrowserProvider, signerAddr: `0x${string}`, typedData: any) {
  const sigHex: string = await provider.send('eth_signTypedData_v4', [
    ethers.getAddress(signerAddr),
    JSON.stringify(typedData),
  ]);
  const recovered = ethers.verifyTypedData(
    typedData.domain,
    { 'HyperliquidTransaction:SendAsset': typedData.types['HyperliquidTransaction:SendAsset'] },
    typedData.message,
    sigHex,
  );
  if (ethers.getAddress(recovered) !== ethers.getAddress(signerAddr)) {
    throw new Error(`HL signature mismatch: recovered ${recovered}, expected ${signerAddr}`);
  }
  return { sigHex, sig: ethers.Signature.from(sigHex) };
}

async function hlExchangeSendAsset(
  provider: ethers.BrowserProvider,
  signerAddr: `0x${string}`,
  args: {
    destination: `0x${string}`;
    token: string;
    amountUi: string;
    hyperliquidChain: HlChain;
  },
) {
  const net = await provider.getNetwork();
  const chainIdNum = Number(net.chainId);
  const signatureChainIdHex = `0x${chainIdNum.toString(16)}` as `0x${string}`;
  const nonce = Date.now();

  const typedData = buildHlSendAssetTypedData({
    chainIdNum,
    destination: args.destination,
    token: args.token,
    amountUi: args.amountUi,
    nonce,
    hyperliquidChain: args.hyperliquidChain,
    signatureChainIdHex,
  });

  const { sig } = await hlSignTypedDataV4(provider, signerAddr, typedData);

  const body = {
    action: {
      type: 'sendAsset',
      hyperliquidChain: args.hyperliquidChain,
      signatureChainId: signatureChainIdHex,
      sourceDex: 'spot',
      destinationDex: 'spot',
      fromSubAccount: '',
      destination: args.destination.toLowerCase(),
      token: args.token,
      amount: args.amountUi,
      nonce,
    },
    nonce,
    isFrontend: true,
    expiresAfter: null,
    signature: { r: sig.r, s: sig.s, v: sig.v },
    vaultAddress: null,
  };

  const r = await axios.post(`${HYPERCORE_TESTNET_API}/exchange`, body, {
    headers: { 'Content-Type': 'application/json' },
  });

  return r.data;
}

const MIN_HYPE_GAS_WEI = ethers.parseEther('0.001');
const TOPUP_HYPE_UI = '0.001';

async function ensureHyperEvmGasTopupFromHypercore(provider: ethers.BrowserProvider, signerAddr: `0x${string}`) {
  const bal = await provider.getBalance(signerAddr);
  if (bal >= MIN_HYPE_GAS_WEI) return;

  toast.loading('Topping up HYPE gas…', { id: 'rb-gas' });
  const res = await hlExchangeSendAsset(provider, signerAddr, {
    destination: '0x2222222222222222222222222222222222222222',
    token: `HYPE:${HYPERCORE_HYPE_TOKEN_HEX}`,
    amountUi: TOPUP_HYPE_UI,
    hyperliquidChain: 'Mainnet',
  });
  if (res?.status === 'err') throw new Error(res?.response || 'HYPE top-up /exchange failed');

  let tries = 0;
  while (tries++ < 45) {
    const nowBal = await provider.getBalance(signerAddr);
    if (nowBal >= MIN_HYPE_GAS_WEI) {
      toast.success('HYPE gas topped up', { id: 'rb-gas' });
      return;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('HYPE top-up submitted but not received yet. Retry in a bit.');
}

async function hypercoreSendAsset(
  provider: ethers.BrowserProvider,
  signerAddr: `0x${string}`,
  {
    tokenSymbol,
    tokenAddrHex,
    amountUi,
    destination,
    hyperliquidChain = 'Mainnet',
  }: {
    tokenSymbol: string;
    tokenAddrHex: `0x${string}`;
    amountUi: string;
    destination: `0x${string}`;
    hyperliquidChain?: 'Mainnet' | 'Testnet';
  },
) {
  const net = await provider.getNetwork();
  const chainIdNum = Number(net.chainId);
  const signatureChainId = `0x${chainIdNum.toString(16)}`;
  const nonce = Date.now();

  const message = {
    destination: destination.toLowerCase(),
    sourceDex: 'spot',
    destinationDex: 'spot',
    token: `${tokenSymbol.toUpperCase()}:${tokenAddrHex.toLowerCase()}`,
    amount: amountUi,
    fromSubAccount: '',
    nonce,
    type: 'sendAsset',
    signatureChainId,
    hyperliquidChain,
  };

  const typedData = {
    domain: {
      name: 'HyperliquidSignTransaction',
      version: '1',
      chainId: chainIdNum,
      verifyingContract: '0x0000000000000000000000000000000000000000',
    },
    primaryType: 'HyperliquidTransaction:SendAsset',
    types: {
      EIP712Domain: [
        { name: 'name', type: 'string' },
        { name: 'version', type: 'string' },
        { name: 'chainId', type: 'uint256' },
        { name: 'verifyingContract', type: 'address' },
      ],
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
    },
    message,
  };

  const sigHex: string = await provider.send('eth_signTypedData_v4', [
    ethers.getAddress(signerAddr),
    JSON.stringify(typedData),
  ]);

  const sig = ethers.Signature.from(sigHex);
  const recovered = ethers.verifyTypedData(
    typedData.domain as any,
    { 'HyperliquidTransaction:SendAsset': typedData.types['HyperliquidTransaction:SendAsset'] } as any,
    message as any,
    sigHex,
  );
  if (ethers.getAddress(recovered) !== ethers.getAddress(signerAddr)) {
    throw new Error(`Recovered ${recovered} != signer ${signerAddr}`);
  }

  const body = {
    action: {
      type: 'sendAsset',
      hyperliquidChain,
      signatureChainId,
      sourceDex: 'spot',
      destinationDex: 'spot',
      fromSubAccount: '',
      destination: destination.toLowerCase(),
      token: `${tokenSymbol.toUpperCase()}:${tokenAddrHex.toLowerCase()}`,
      amount: amountUi,
      nonce,
    },
    nonce,
    isFrontend: true,
    expiresAfter: null,
    signature: { r: sig.r, s: sig.s, v: sig.v },
    vaultAddress: null,
  };

  const r = await axios.post(`${HYPERCORE_TESTNET_API}/exchange`, body, {
    headers: { 'Content-Type': 'application/json' },
  });
  return r.data;
}

const DEBUG = true;
const log = (...args: any[]) => DEBUG && console.log('[Bridge]', ...args);
const warn = (...args: any[]) => DEBUG && console.warn('[Bridge]', ...args);

// API VARS
const LZ_API_KEY = (process.env.NEXT_PUBLIC_LZ_API_KEY as string | undefined) || '';
const LZ_API_BASE = (process.env.NEXT_PUBLIC_LZ_API_BASE as string | undefined) || 'https://scan.layerzero-api.com';

async function fetchLzMessageStatus(txHash: string): Promise<string> {
  const headers = LZ_API_KEY ? { 'x-api-key': LZ_API_KEY } : {};
  const candidates = [
    `${LZ_API_BASE}/v1/messages/tx/${txHash}`,
    `${LZ_API_BASE}/v1/messages/search?srcTxHash=${txHash}`,
    `${LZ_API_BASE}/v1/messages/search?dstTxHash=${txHash}`,
  ];
  for (const url of candidates) {
    try {
      const r = await axios.get(url, { headers });
      const item = r?.data?.data?.[0] || r?.data?.data || r?.data?.message || r?.data?.result?.[0];
      const status = item?.status?.name || item?.status || item?.execution?.status || item?.state || 'UNKNOWN';
      if (typeof status === 'string') return status.toUpperCase();
    } catch (e) {}
  }
  return 'PROCESSING';
}

type BridgeModalStep =
  | 'idle'
  | 'wrapping'
  | 'approving'
  | 'bridging'
  | 'delivering'
  | 'unwrapping'
  | 'success'
  | 'error';

const CHAINS: Record<ChainKey, ChainMeta> = {
  solana: { key: 'solana', label: 'Solana', iconUrl: 'https://dd.dexscreener.com/ds-data/chains/solana.png' },
  hyperevm: { key: 'hyperevm', label: 'HyperEVM', iconUrl: 'https://dd.dexscreener.com/ds-data/chains/hyperevm.png' },
  bsc: { key: 'bsc', label: 'BSC', iconUrl: 'https://dd.dexscreener.com/ds-data/chains/bsc.png' },
  hypercore: {
    key: 'hypercore',
    label: 'Hyperliquid',
    iconUrl: 'https://app.debridge.com/assets/images/chain/hyperliquid.svg',
  },
};

const isEvmToken = (t: BridgeToken | null) =>
  (t?.chain === 'hyperevm' || t?.chain === 'bsc') && !!t?.address && t.address.toLowerCase().startsWith('0x');

type Direction = 'SOLANA_TO_EVM' | 'EVM_TO_SOLANA';

// ==========================================
// STATE HOOKS (Moved here to be accessible)
// ==========================================

const useTokenData = () => {
  const [tokens, setTokens] = useState<BridgeToken[]>([
    {
      symbol: 'BNB',
      name: 'BNB',
      iconSvg: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      iconPng: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      decimals: 18,
      address: 'dynamic',
      balance: '0.0',
      chain: 'bsc',
    },
    {
      symbol: 'WBNB',
      name: 'Wrapped BNB',
      iconSvg: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      iconPng: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      decimals: 18,
      address: 'dynamic',
      balance: '0.0',
      chain: 'bsc',
    },
    {
      symbol: 'HBNB',
      name: 'HBNB',
      iconSvg: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      iconPng: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      decimals: 18,
      address: ASDAS_HYPERCORE,
      balance: '0.0',
      chain: 'hypercore',
    },
    {
      symbol: 'HBNB',
      name: 'HBNB',
      iconSvg: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      iconPng: 'https://dd.dexscreener.com/ds-data/chains/bsc.png',
      decimals: 18,
      address: HBNB_HYPEREVM_ADDRESS,
      balance: '0.0',
      chain: 'hyperevm',
    },
    {
      symbol: 'USDUC',
      name: 'USDUC',
      iconSvg: '/assets/icons/tokens/usduc.png',
      iconPng: '/assets/icons/tokens/usduc.png',
      decimals: USDUC_DECIMALS_SOL,
      address: SOLANA_USDUC_MINT,
      balance: '0.0',
      chain: 'solana',
    },
    {
      symbol: 'USDUC',
      name: 'USDUC',
      iconSvg: '/assets/icons/tokens/usduc.png',
      iconPng: '/assets/icons/tokens/usduc.png',
      decimals: USDUC_DECIMALS_EVM,
      address: HYPEREVM_USDUC,
      balance: '0.0',
      chain: 'hyperevm',
    },
    {
      symbol: 'TOKABU',
      name: 'TOKABU',
      iconSvg: '/assets/icons/tokens/tokabu.png',
      iconPng: '/assets/icons/tokens/tokabu.png',
      decimals: 6,
      address: 'dynamic',
      balance: '0.0',
      chain: 'solana',
    },
    {
      symbol: 'TOKABU',
      name: 'TOKABU',
      iconSvg: '/assets/icons/tokens/tokabu.png',
      iconPng: '/assets/icons/tokens/tokabu.png',
      decimals: 18,
      address: HYPER_EVM_TOKABU,
      balance: '0.0',
      chain: 'hyperevm',
    },
  ]);

  return { tokens, setTokens, CHAINS };
};

const useBridgeState = () => {
  const [direction, setDirection] = useState<Direction>('SOLANA_TO_EVM');
  const [fromToken, setFromToken] = useState<BridgeToken | null>(null);
  const [toToken, setToToken] = useState<BridgeToken | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');

  const handleMaxClick = () => {
    if (fromToken?.balance) {
      setFromAmount(toFixedDown(fromToken.balance, 5));
    }
  };

  const isFormValid = () => Boolean(fromToken && fromAmount && parseFloat(fromAmount) > 0);

  return {
    direction,
    setDirection,
    fromToken,
    setFromToken,
    toToken,
    setToToken,
    fromAmount,
    setFromAmount,
    toAmount,
    setToAmount,
    handleMaxClick,
    isFormValid,
  };
};

// --- CONSTANTS & ABIs ---
const WBNB_BSC = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';
const WBNB_WITHDRAW_ABI = ['function withdraw(uint256 wad) public'] as const;

// --- HELPER: Read Chain ID ---
async function readChainIdHex(wallet: any): Promise<string> {
  try {
    // Try Privy specific method first
    if (wallet.walletClientType === 'privy') {
      const prov = await wallet.getEthereumProvider();
      const hex = await prov.request({ method: 'eth_chainId' });
      return hex;
    }
    const v = await wallet.send('eth_chainId', []);
    return String(v);
  } catch {
    const ethProv = await wallet.getEthereumProvider();
    const providerAny = new ethers.BrowserProvider(ethProv as any, 'any');
    const v = await providerAny.send('eth_chainId', []);
    return String(v);
  }
}

// --- HELPER: Unwrap WBNB on BSC ---
async function unwrapWbnbToBnbOnBsc(wallet: any, amountUi: string) {
  // 1. Build provider/signer
  const ethProv = await wallet.getEthereumProvider();
  const providerAny = new ethers.BrowserProvider(ethProv as any, 'any');
  const signer = await providerAny.getSigner();

  // 2. Unwrap
  const wbnb = new ethers.Contract(WBNB_BSC, WBNB_WITHDRAW_ABI, signer);
  const amount = ethers.parseUnits(amountUi, 18);

  const tx = await wbnb.withdraw(amount);
  toast.message('Unwrapping WBNB...', { description: tx.hash });
  return tx.wait();
}

const BridgePage: React.FC = () => {
  // STATE & DATA
  const { tokens, setTokens } = useTokenData();
  const tokensRef = useRef(tokens);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);

  const {
    direction,
    setDirection,
    fromToken,
    setFromToken,
    toToken,
    setToToken,
    fromAmount,
    setFromAmount,
    toAmount,
    setToAmount,
    handleMaxClick,
    isFormValid,
  } = useBridgeState();

  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const activeEvmWallet = useMemo(() => {
    return wallets.find((w) => w.walletClientType === 'external') || wallets[0];
  }, [wallets]);
  const evmAddress = activeEvmWallet?.address ?? '';

  const [evmNativeBalance, setEvmNativeBalance] = useState<bigint>(BigInt(0));
  const [historyTrigger, setHistoryTrigger] = useState(0);

  const [sendOverride, setSendOverride] = useState<TradeAndSendPayload>({
    enabled: false,
    kind: null,
    raw: '',
    toBytes32: null,
    error: null,
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmStep, setConfirmStep] = useState<BridgeModalStep>('idle');
  const [confirmError, setConfirmError] = useState<BridgeModalError>({ step: null, message: '' });
  const [confirmTxHash, setConfirmTxHash] = useState<string | null>(null);

  const [needsApproval, setNeedsApproval] = useState(false);
  const [isApproved, setIsApproved] = useState(false);

  const hasOverride = !!(sendOverride?.enabled && sendOverride?.toBytes32);
  const overrideInvalid = !!(sendOverride?.enabled && !sendOverride?.toBytes32);

  const { connection: conn } = useConnection();
  const walletContext = useWallet();
  const { publicKey, connected, connecting, disconnect, select, connect, wallet, sendTransaction } = walletContext;
  const { visible, setVisible } = useWalletModal();
  const solanaAddress = publicKey?.toBase58() ?? null;

  const openSolanaModal = useCallback(() => {
    try {
      select(null);
    } catch {}
    setVisible(true);
  }, [select, setVisible]);

  const umi = useMemo(() => {
    const u = createUmi(RPC_URL);
    patchUmiGetAccounts(u, 5);
    return u;
  }, []);

  // Add this ref near your other hooks (top of component)
  const connectingRef = useRef(false);

  // Use this Effect instead of the previous one
  useEffect(() => {
    // 1. Reset lock if wallet is deselected
    if (!wallet) {
      connectingRef.current = false;
      return;
    }

    // 2. Stop if already connected, connecting, or if we are already running this logic
    if (connected || connecting || connectingRef.current) return;

    // 3. Ensure the adapter is actually ready/installed (prevents firing on 'NotDetected')
    const readyState = wallet.adapter.readyState;
    if (readyState !== 'Installed' && readyState !== 'Loadable') return;

    // 4. Lock and Connect
    connectingRef.current = true;

    connect().catch((e) => {
      // Reset lock on error (e.g., user closed the popup) so they can try again
      console.error('Solana connect error:', e);
      connectingRef.current = false;
    });
  }, [wallet, connected, connecting, connect]);

  const chainLockRef = useRef(false);

  // AUTO PAIRING & SWITCHING
  const needsWrap = fromToken?.chain === 'bsc' && String(fromToken.symbol || '').toUpperCase() === 'BNB';

  const isWbnbOrBnbToHyperEvmHbnb =
    fromToken?.chain === 'bsc' &&
    ['BNB', 'WBNB'].includes(String(fromToken.symbol || '').toUpperCase()) &&
    toToken?.chain === 'hyperevm' &&
    String(toToken.address || '').toLowerCase() === HBNB_HYPEREVM_ADDRESS.toLowerCase();

  useEffect(() => {
    if (chainLockRef.current) return;
    if (!fromToken) return;

    const sym = String(fromToken.symbol || '').toUpperCase();
    const isUSDUC = sym === 'USDUC';

    // Chain Switching Logic
    (async () => {
      try {
        const provider = await getPrivyEthersProvider(activeEvmWallet);
        if (!provider) return;

        if (fromToken.chain === 'bsc' && (sym === 'WBNB' || sym === 'BNB')) {
          await ensureSwitchToBscMainnet(provider);
        }
        if ((fromToken.chain === 'hypercore' && sym === 'HBNB') || (fromToken.chain === 'hyperevm' && sym === 'HBNB')) {
          await ensureSwitchToHyperEvm(provider);
        }
      } catch (e) {
        warn('auto chain switch failed', e);
      }
    })();

    // 1. BSC (BNB/WBNB) -> HyperCore (HBNB)
    if (fromToken.chain === 'bsc' && (sym === 'WBNB' || sym === 'BNB')) {
      // FIX: Always force direction for BSC source, otherwise quoting won't trigger correctly
      setDirection('EVM_TO_SOLANA');

      if (toToken?.chain !== 'hypercore' && toToken?.chain !== 'hyperevm') {
        const desired =
          tokens.find((t) => t.chain === 'hypercore' && String(t.symbol).toUpperCase() === 'HBNB') || null;
        setToToken(desired);
      }
      return;
    }

    // 2. HyperEVM/HyperCore (HBNB) -> BSC (BNB)
    if (sym === 'HBNB') {
      const bnbDest = tokens.find((t) => t.chain === 'bsc' && t.symbol === 'BNB');

      if (bnbDest) {
        if (toToken?.chain !== 'bsc' || (toToken.symbol !== 'BNB' && toToken.symbol !== 'WBNB')) {
          setToToken(bnbDest);
        }

        // FIX: Always set direction to EVM_TO_SOLANA for HBNB.
        // This ensures the UI treats it as an outgoing EVM/Hypercore flow (showing HYPE gas instead of SOL).
        setDirection('EVM_TO_SOLANA');
      }
      return;
    }

    // 3. USDUC (Sol) -> USDUC (HyperEVM)
    if (fromToken.chain === 'solana' && isUSDUC) {
      setDirection('SOLANA_TO_EVM');
      const desired = tokens.find((t) => t.chain === 'hyperevm' && String(t.symbol).toUpperCase() === 'USDUC') || null;
      setToToken(desired);
      return;
    }

    // 4. USDUC (HyperEVM) -> USDUC (Sol)
    if (fromToken.chain === 'hyperevm' && isUSDUC) {
      setDirection('EVM_TO_SOLANA');
      const desired = tokens.find((t) => t.chain === 'solana' && String(t.symbol).toUpperCase() === 'USDUC') || null;
      setToToken(desired);
      return;
    }

    // 5. Standard LZ OFT Pairing (Tokabu, etc)
    const fromIsEvm = isEvmToken(fromToken);
    const desired = tokens.find((t) => isEvmToken(t) !== fromIsEvm && t.symbol === fromToken.symbol) || null;
    if (desired) {
      setDirection(fromIsEvm ? 'EVM_TO_SOLANA' : 'SOLANA_TO_EVM');
      if (!toToken || toToken.symbol !== fromToken.symbol || isEvmToken(toToken) === fromIsEvm) {
        setToToken(desired);
      }
    }
  }, [fromToken?.chain, fromToken?.symbol, tokens, activeEvmWallet, setDirection, setToToken, toToken]);

  useEffect(() => {
    setToAmount(fromAmount || '');
  }, [fromAmount]);

  // OFT STORE FETCHING
  const [adapterProgramId, setAdapterProgramId] = useState<string | null>(null);
  const [mintPk, setMintPk] = useState<PublicKey | null>(null);
  const [escrowPk, setEscrowPk] = useState<PublicKey | null>(null);

  useEffect(() => {
    const solSide = direction === 'SOLANA_TO_EVM' ? fromToken : toToken;
    (async () => {
      if (!solSide) return;
      if (solSide.symbol === 'USDUC') {
        // CCIP, no OFT store needed
        setAdapterProgramId(null);
        setMintPk(null);
        setEscrowPk(null);
        return;
      }
      const adapter = OFT_ADAPTERS[solSide.symbol as keyof typeof OFT_ADAPTERS];
      if (!adapter) {
        setAdapterProgramId(null);
        setMintPk(null);
        setEscrowPk(null);
        return;
      }
      try {
        const storePda = umiPublicKey(adapter.oftstore);
        const store = await lzOft.accounts.fetchOFTStore({ rpc: umi.rpc } as any, storePda as any);
        setAdapterProgramId(adapter.programId);
        setMintPk(new PublicKey(store.tokenMint));
        setEscrowPk(new PublicKey(store.tokenEscrow));
      } catch (e: any) {
        setAdapterProgramId(null);
        setMintPk(null);
        setEscrowPk(null);
      }
    })();
  }, [direction, fromToken?.symbol, toToken?.symbol, umi]);

  // BALANCE FETCHING
  async function fetchHyperCoreTokenBalance(
    evmAddress: string,
    acceptableNames: string[] = ['HBNB'],
  ): Promise<{ ui: string; tokenId: string | null; displaySymbol: string | null }> {
    try {
      const infoUrl = `${HYPERCORE_API}/info`;
      const [stateRes, metaRes] = await Promise.all([
        axios.post(infoUrl, { type: 'spotClearinghouseState', user: evmAddress }),
        axios.post(infoUrl, { type: 'spotMeta' }),
      ]);

      const state = stateRes?.data ?? {};
      const meta = metaRes?.data ?? {};
      const balances: any[] = Array.isArray(state?.balances) ? state.balances : [];
      const tokens: any[] =
        (Array.isArray(meta?.tokens) && meta.tokens) || (Array.isArray(meta?.data?.tokens) && meta.data.tokens) || [];

      const namesU = acceptableNames.map((s) => String(s).toUpperCase());
      const balHit = balances.find((b) => namesU.includes(String(b?.coin || '').toUpperCase()));
      if (balHit) {
        return {
          ui: String(balHit.total ?? '0'),
          tokenId: balHit?.token != null ? String(balHit.token) : null,
          displaySymbol: String(balHit?.coin ?? ''),
        };
      }
      return { ui: '0', tokenId: null, displaySymbol: null };
    } catch (e) {
      console.warn('[Bridge] fetchHyperCoreTokenBalance failed (guarded):', e);
      return { ui: '0', tokenId: null, displaySymbol: null };
    }
  }

  useEffect(() => {
    if (tokens.length === 0) return;

    if (fromToken) {
      const freshFrom = tokens.find((t) => t.symbol === fromToken.symbol && t.chain === fromToken.chain);
      if (freshFrom && freshFrom.balance !== fromToken.balance) {
        setFromToken(freshFrom);
      }
    }

    if (toToken) {
      const freshTo = tokens.find((t) => t.symbol === toToken.symbol && t.chain === toToken.chain);
      if (freshTo && freshTo.balance !== toToken.balance) {
        setToToken(freshTo);
      }
    }
  }, [tokens, fromToken, toToken, setFromToken, setToToken]);

  const fetchAllBalances = useCallback(async () => {
    const snapshot = tokensRef.current;
    const hasSol = !!solanaAddress;
    const hasEvm = !!activeEvmWallet;
    const updates: Record<string, { balance?: string; decimals?: number }> = {};

    if (hasSol) {
      const solTokens = snapshot.filter((t) => t.chain === 'solana');
      for (const t of solTokens) {
        try {
          let mint: PublicKey | null = null;
          if (t.symbol === 'USDUC') {
            mint = new PublicKey(SOLANA_USDUC_MINT);
          } else {
            const adapter = OFT_ADAPTERS[t.symbol as keyof typeof OFT_ADAPTERS];
            if (adapter) {
              const storePda = umiPublicKey(adapter.oftstore);
              const store = await lzOft.accounts.fetchOFTStore({ rpc: umi.rpc } as any, storePda as any);
              mint = new PublicKey(store.tokenMint);
            } else if (t.address && !t.address.toLowerCase().startsWith('0x') && t.address !== 'dynamic') {
              mint = new PublicKey(t.address);
            }
          }

          if (!mint) {
            updates[`solana:${t.symbol}`] = { balance: '0.0' };
            continue;
          }

          const owner = new PublicKey(solanaAddress!);
          const ataClassic = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID);
          const infoClassic = await conn.getAccountInfo(ataClassic);
          const ata2022 = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_2022_PROGRAM_ID);
          const info2022 = infoClassic ? null : await conn.getAccountInfo(ata2022);
          const ata = infoClassic ? ataClassic : info2022 ? ata2022 : ataClassic;
          const tokenProgram = infoClassic ? TOKEN_PROGRAM_ID : info2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;

          let decimals = t.decimals ?? 6;
          try {
            const mintInfo = await getMint(conn, mint, 'confirmed', tokenProgram);
            decimals = Number(mintInfo.decimals ?? decimals);
          } catch {}

          let ui = '0';
          try {
            const bal = await conn.getTokenAccountBalance(ata);
            ui = bal.value.uiAmountString ?? (Number(bal.value.amount) / 10 ** decimals).toString();
          } catch {
            ui = '0';
          }
          updates[`solana:${t.symbol}`] = { balance: ui || '0', decimals };
        } catch {
          updates[`solana:${t.symbol}`] = { balance: '0.0' };
        }
      }
    }

    if (hasEvm && evmAddress) {
      const provider = new ethers.JsonRpcProvider(BSC_RPC); // BSC read default
      const hyperProvider = new ethers.JsonRpcProvider(HYPEREVM_RPC); // HyperEVM read

      try {
        const [bnbWei] = await Promise.all([provider.getBalance(evmAddress)]);
        updates['bsc:BNB'] = { balance: ethers.formatEther(bnbWei), decimals: 18 };

        const ioft = new ethers.Contract(BSC_ADAPTER, IOFT_ABI, provider);
        const tokenAddr: string = await ioft.token();
        const erc20 = new ethers.Contract(tokenAddr, ERC20_ABI, provider);
        const [bal, dec] = await Promise.all([erc20.balanceOf(evmAddress), erc20.decimals()]);
        updates['bsc:WBNB'] = { balance: ethers.formatUnits(bal, dec), decimals: Number(dec) };
      } catch (e) {
        updates['bsc:BNB'] = { balance: '0.0' };
        updates['bsc:WBNB'] = { balance: '0.0' };
      }

      try {
        const { ui } = await fetchHyperCoreTokenBalance(evmAddress);
        updates['hypercore:HBNB'] = { balance: ui, decimals: 18 };
      } catch (e) {
        updates['hypercore:HBNB'] = { balance: '0.0' };
      }

      try {
        // HBNB on HyperEVM
        const hbnb = new ethers.Contract(HBNB_HYPEREVM_ADDRESS, ERC20_ABI, hyperProvider);
        const [bal, dec] = await Promise.all([hbnb.balanceOf(evmAddress), hbnb.decimals()]);
        updates['hyperevm:HBNB'] = { balance: ethers.formatUnits(bal, dec), decimals: Number(dec) };

        // USDUC on HyperEVM
        const usduc = new ethers.Contract(HYPEREVM_USDUC, ERC20_ABI, hyperProvider);
        const [balU, decU] = await Promise.all([usduc.balanceOf(evmAddress), usduc.decimals()]);
        updates['hyperevm:USDUC'] = { balance: ethers.formatUnits(balU, decU), decimals: Number(decU) };

        // TOKABU on HyperEVM
        const tokabu = new ethers.Contract(HYPER_EVM_TOKABU, ERC20_ABI, hyperProvider);
        const [balT, decT] = await Promise.all([tokabu.balanceOf(evmAddress), tokabu.decimals()]);
        updates['hyperevm:TOKABU'] = { balance: ethers.formatUnits(balT, decT), decimals: Number(decT) };

        // Native HYPE balance
        const hypeBal = await hyperProvider.getBalance(evmAddress);
        console.log('HYPE balance:', hypeBal);
        setEvmNativeBalance(hypeBal);
      } catch (e) {
        updates['hyperevm:HBNB'] = { balance: '0.0' };
      }
    }

    setTokens((prev) => {
      let changed = false;
      const next = prev.map((t) => {
        const u = updates[`${t.chain}:${t.symbol}`];
        if (!u) return t;
        const nb = u.balance ?? t.balance;
        const nd = u.decimals ?? t.decimals;
        if (nb !== t.balance || (u.decimals !== undefined && nd !== t.decimals)) changed = true;
        return { ...t, balance: nb, decimals: nd };
      });
      return changed ? next : prev;
    });
  }, [conn, activeEvmWallet, solanaAddress, evmAddress, umi, setTokens]);

  // 1. Standard fetch when wallet/network changes
  useEffect(() => {
    fetchAllBalances();
  }, [activeEvmWallet, solanaAddress, fetchAllBalances, connected]);

  useEffect(() => {
    if (historyTrigger > 0) {
      log('Refreshing balances due to transaction activity...');

      fetchAllBalances();

      const intervals = [1000, 3000, 7000, 15000, 30000];
      const timers = intervals.map((ms) => setTimeout(fetchAllBalances, ms));

      return () => timers.forEach(clearTimeout);
    }
  }, [historyTrigger, fetchAllBalances]);

  // FEE QUOTING
  const [nativeFeeLamports, setNativeFeeLamports] = useState<bigint | null>(null);
  const [nativeFeeWei, setNativeFeeWei] = useState<bigint | null>(null);
  const [quotingSol, setQuotingSol] = useState(false);
  const [quotingEvm, setQuotingEvm] = useState(false);

  const gasSymbol = fromToken?.chain === 'bsc' ? 'BNB' : fromToken?.chain === 'hyperevm' ? 'HYPE' : 'HYPE';
  const gasText = useMemo(() => {
    if (direction === 'SOLANA_TO_EVM') return '—';
    if (quotingEvm) return '…';
    const wei = nativeFeeWei ?? BigInt(0);
    const n = parseFloat(ethers.formatUnits(wei, 18));
    const pretty = formatPriceWithSubscriptBridge(n, '0');
    return `~${pretty} ${gasSymbol}`;
  }, [direction, quotingEvm, nativeFeeWei, gasSymbol]);

  const doQuoteSol = useCallback(
    debounce(async () => {
      try {
        if (direction !== 'SOLANA_TO_EVM') return;
        if (!fromToken?.decimals || !solanaAddress || !fromAmount) {
          setNativeFeeLamports(null);
          return;
        }

        setQuotingSol(true);
        // CCIP
        if (fromToken.symbol === 'USDUC') {
          const amt = toBaseUnits(fromAmount, USDUC_DECIMALS_SOL);
          if (amt <= BigInt(0)) {
            setNativeFeeLamports(null);
            return;
          }
          const receiver = hasOverride ? (sendOverride.toBytes32 as string) : evmAddress;
          const amountBN = new BN(amt.toString());
          const fee = await ccipQuote(
            { connection: conn, wallet: walletContext as any },
            {
              destSelector: CCIP_SELECTOR_HYPERLIQUID,
              tokenMint: USDUC_MINT_SOL,
              amount: amountBN,
              receiver,
            },
          );
          setNativeFeeLamports(BigInt(fee.toString()));
          return;
        }

        // LZ
        if (!adapterProgramId || !mintPk || !escrowPk || !HYPER_EVM_EID) {
          setNativeFeeLamports(null);
          return;
        }
        const amt = toBaseUnits(fromAmount, fromToken.decimals);
        const toBytes = hasOverride
          ? Buffer.from((sendOverride.toBytes32 as `0x${string}`).slice(2), 'hex')
          : addressToBytes32(evmAddress);

        const { nativeFee } = await oft.quote(
          umi,
          {
            payer: new PublicKey(solanaAddress).toBase58(),
            tokenMint: mintPk.toBase58(),
            tokenEscrow: escrowPk.toBase58(),
          },
          { to: toBytes, dstEid: HYPER_EVM_EID, amountLd: amt, minAmountLd: amt },
          { oft: adapterProgramId! },
        );
        setNativeFeeLamports(nativeFee);
      } catch {
        setNativeFeeLamports(null);
      } finally {
        setQuotingSol(false);
      }
    }, 350),
    [
      direction,
      fromAmount,
      fromToken,
      solanaAddress,
      adapterProgramId,
      mintPk,
      escrowPk,
      evmAddress,
      umi,
      hasOverride,
      sendOverride,
      walletContext,
      conn,
    ],
  );

  function getReadProvider(chain: 'bsc' | 'hyperevm') {
    return new ethers.JsonRpcProvider(chain === 'bsc' ? BSC_RPC : HYPEREVM_RPC);
  }

  async function assertContract(provider: ethers.Provider, addr: string, label: string) {
    const code = await provider.getCode(addr);
    if (!code || code === '0x') {
      throw new Error(`[Bridge] ${label} not deployed on this RPC: ${addr}`);
    }
  }

  const doQuoteEvm = useCallback(
    debounce(async () => {
      try {
        if (!fromToken || !toToken || !fromAmount || Number(fromAmount) <= 0) {
          setNativeFeeWei(null);
          return;
        }

        // Only quote if FROM is on an EVM chain
        const fromChain = fromToken.chain;
        if (fromChain !== 'bsc' && fromChain !== 'hyperevm') return;

        setQuotingEvm(true);

        // USDUC: HyperEVM -> Sol (CCIP)
        if (fromToken.symbol === 'USDUC' && fromChain === 'hyperevm') {
          // Use Read Provider for Quoting so it works without wallet connection
          const provider = getReadProvider('hyperevm');
          const router = new ethers.Contract(CCIP_HYPEREVM_ROUTER, CCIP_ROUTER_ABI, provider);
          const amount = ethers.parseUnits(fromAmount, USDUC_DECIMALS_EVM);
          const tokenReceiver = solanaPkToBytes32(solanaAddress || '11111111111111111111111111111111'); // Fallback for quote
          const message = {
            receiver: BYTES32_ZERO,
            data: '0x',
            tokenAmounts: [{ token: HYPEREVM_USDUC, amount }],
            feeToken: ethers.ZeroAddress,
            extraArgs: encodeSvmExtraArgsV1({
              computeUnits: 0,
              //@ts-expect-error : ignore
              accountIsWritableBitmap: 0n,
              allowOutOfOrderExecution: true,
              tokenReceiver,
              accounts: [],
            }),
          };
          const fee = await router.getFee(DEST_SELECTOR_SOLANA, message);
          setNativeFeeWei(fee);
          return;
        }

        // HBNB: BSC -> HyperEVM (LZ Compose)
        if (fromChain === 'bsc' && fromToken.symbol.includes('BNB')) {
          const provider = getReadProvider('bsc');
          const ioft = new ethers.Contract(BSC_ADAPTER, IOFT_ABI, provider);
          const amountLD = ethers.parseUnits(fromAmount, 18);
          const receiver =
            hasOverride && sendOverride.raw
              ? ethers.getAddress(sendOverride.raw as string)
              : ethers.getAddress(evmAddress || ethers.ZeroAddress);

          const toBytes32 = addressToBytes32(HBNB_COMPOSER);
          const to = ethers.hexlify(toBytes32) as `0x${string}`;
          const abi = ethers.AbiCoder.defaultAbiCoder();
          //@ts-expect-error : ignore
          const composeMsg = abi.encode(['uint256', 'address'], [0n, receiver]) as `0x${string}`;

          const params = {
            dstEid: HYPER_EVM_EID,
            to,
            amountLD,
            //@ts-expect-error : ignore
            minAmountLD: (amountLD * 9n) / 10n,
            extraOptions: EXECUTOR_OPTIONS_WITH_COMPOSE,
            composeMsg,
            oftCmd: '0x',
          } as const;
          const [nativeFee] = await ioft.quoteSend(params, false);
          setNativeFeeWei(nativeFee);
          return;
        }
        //@ts-expect-error : ignore
        if ((fromChain === 'hyperevm' || fromChain === 'hypercore') && fromToken.symbol === 'HBNB') {
          const provider = getReadProvider('hyperevm');
          const ioft = new ethers.Contract(IOFT_HBNB_HYPEREVM, IOFT_ABI, provider);
          const amountLD = ethers.parseUnits(fromAmount, 18);
          const receiver =
            hasOverride && sendOverride.raw
              ? ethers.getAddress(sendOverride.raw as string)
              : ethers.getAddress(evmAddress || ethers.ZeroAddress);
          const to = ethers.zeroPadValue(receiver, 32) as `0x${string}`;
          const params = {
            dstEid: BSC_EID,
            to,
            amountLD,
            minAmountLD: amountLD,
            extraOptions: '0x',
            composeMsg: '0x',
            oftCmd: '0x',
          } as const;
          const [nativeFee] = await ioft.quoteSend(params, false);
          setNativeFeeWei(nativeFee);
          return;
        }

        // TOKABU: HyperEVM -> Solana (LZ Simple)
        if (fromChain === 'hyperevm' && fromToken.symbol === 'TOKABU') {
          const provider = getReadProvider('hyperevm');
          const ioft = new ethers.Contract(HYPER_EVM_TOKABU, IOFT_ABI, provider);
          const amountLD = ethers.parseUnits(fromAmount, 18);
          const params = {
            dstEid: SOLANA_EID,
            to: hasOverride
              ? (sendOverride.toBytes32 as `0x${string}`)
              : solanaPkToBytes32(solanaAddress || '11111111111111111111111111111111'),
            amountLD,
            minAmountLD: amountLD,
            extraOptions: '0x',
            composeMsg: '0x',
            oftCmd: '0x',
          } as const;
          const [nativeFee] = await ioft.quoteSend(params, false);
          setNativeFeeWei(nativeFee);
          return;
        }

        setNativeFeeWei(null);
      } catch (e) {
        setNativeFeeWei(null);
      } finally {
        setQuotingEvm(false);
      }
    }, 350),
    [fromToken, toToken, fromAmount, evmAddress, hasOverride, sendOverride, solanaAddress],
  );

  useEffect(() => {
    if (!fromToken || !toToken || !fromAmount || Number(fromAmount) <= 0) {
      setNativeFeeLamports(null);
      setNativeFeeWei(null);
      return;
    }
    if (direction === 'SOLANA_TO_EVM') doQuoteSol();
    else doQuoteEvm();
  }, [fromAmount, direction, fromToken, toToken, doQuoteSol, doQuoteEvm]);

  // BRIDGE EXECUTION
  const [bridging, setBridging] = useState(false);
  const [bridgeSig, setBridgeSig] = useState<string | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<string | null>(null);
  const [transxDetails, setTransxDetails] = useState<any>({});

  const getScanUrl = (txHash: string) => `https://layerzeroscan.com/tx/${txHash}`;
  const updateStatusToast = (id: string | number, status: string, url: string) => {
    if (status === 'DELIVERED') {
      toast.success('Bridge delivered', {
        id,
        duration: 7000,
        action: { label: 'Open Scan', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') },
      });
      setTransxDetails({ hash: id, status: 'FULFILLED' });
    } else if (status === 'FAILED') {
      setTransxDetails({ hash: id, status: 'FAILED' });
      toast.error('Bridge failed', {
        id,
        duration: Infinity,
        action: { label: 'Open Scan', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') },
      });
    } else {
      toast.message(`LayerZero: ${status}`, {
        id,
        duration: Infinity,
        action: { label: 'Open Scan', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') },
      });
    }
  };

  const pollStatus = async (txHash: string, onUpdate?: (s: string) => void) => {
    try {
      let tries = 0;
      let last = '';
      const MAX = 120;
      while (tries++ < MAX) {
        const name = await fetchLzMessageStatus(txHash);
        if (name !== last) {
          last = name;
          setBridgeStatus(name);
          onUpdate?.(name);
          if (name === 'DELIVERED') fetchAllBalances();
        }
        if (name === 'DELIVERED' || name === 'FAILED') return name;
        await new Promise((r) => setTimeout(r, 2000));
      }
      return last || 'PROCESSING';
    } catch {
      onUpdate?.('PROCESSING');
      return 'PROCESSING';
    }
  };

  async function ensureSwitchToBscMainnet(provider: ethers.BrowserProvider) {
    try {
      await provider.send('wallet_switchEthereumChain', [{ chainId: BSC_CHAIN_ID_HEX }]);
    } catch {
      await provider.send('wallet_addEthereumChain', [
        {
          chainId: BSC_CHAIN_ID_HEX,
          chainName: 'BNB Chain',
          nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
          rpcUrls: [BSC_RPC],
          blockExplorerUrls: ['https://bscscan.com'],
        },
      ]);
      await provider.send('wallet_switchEthereumChain', [{ chainId: BSC_CHAIN_ID_HEX }]);
    }
  }

  async function ensureSwitchToHyperEvm(provider: ethers.BrowserProvider) {
    try {
      await provider.send('wallet_switchEthereumChain', [{ chainId: HYPEREVM_CHAIN_ID_HEX }]);
    } catch {
      await provider.send('wallet_addEthereumChain', [
        {
          chainId: HYPEREVM_CHAIN_ID_HEX,
          chainName: 'HyperEVM',
          nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
          rpcUrls: [HYPEREVM_RPC],
          blockExplorerUrls: ['https://hyperevmscan.io/'],
        },
      ]);
      await provider.send('wallet_switchEthereumChain', [{ chainId: HYPEREVM_CHAIN_ID_HEX }]);
    }
  }

  async function oftSendFromHyperEvmToBase(
    signer: ethers.Signer,
    ioftAddr: string,
    amountUi: string,
    dstEid: number,
    toBaseAddr: string,
  ) {
    const ioft = new ethers.Contract(ioftAddr, IOFT_ABI, signer);

    let decimals = 18;
    try {
      decimals = Number(await ioft.decimals());
    } catch {}

    const amountLD = ethers.parseUnits(amountUi, decimals);

    // Standard LayerZero Send (No Compose/Unwrap logic here)
    const params = {
      dstEid,
      //@ts-expect-error : ignore
      to: addressToBytes32(toBaseAddr) as `0x${string}`,
      amountLD,
      minAmountLD: amountLD,
      extraOptions: '0x',
      composeMsg: '0x',
      oftCmd: '0x',
    } as const;

    let nativeFee: bigint = ethers.parseEther('0.01');
    let lzTokenFee: bigint = BigInt(0);

    try {
      const fees = await ioft.quoteSend(params, false);
      if (Array.isArray(fees)) {
        nativeFee = fees[0] as bigint;
        lzTokenFee = fees[1] as bigint;
      }
    } catch (e) {
      console.warn('Quote failed, using default fee', e);
    }

    const owner = await signer.getAddress();
    const tx = await ioft.send(params, { nativeFee, lzTokenFee }, owner, { value: nativeFee });
    return tx.wait();
  }

  const handleReverseBridge = useCallback(async () => {
    if (bridging) return;

    try {
      if (!fromToken || !toToken || !fromAmount || Number(fromAmount) <= 0) throw new Error('Invalid input');
      const wallet = wallets[0];
      setConfirmError({ step: null, message: '' });
      setConfirmTxHash(null);
      setConfirmStep('bridging');
      setBridging(true);

      const signerAddr = ethers.getAddress(wallet.address) as `0x${string}`;

      // Check if user wants native BNB at the end
      const wantsUnwrapToBnb = toToken.chain === 'bsc' && String(toToken.symbol).toUpperCase() === 'BNB';

      // 1) HyperCore -> HyperEVM (if needed)
      if (fromToken.chain === 'hypercore') {
        const providerAny = new ethers.BrowserProvider(await wallet.getEthereumProvider());
        const res = await hypercoreSendAsset(providerAny, signerAddr, {
          tokenSymbol: 'HBNB',
          tokenAddrHex: ASDAS_HYPERCORE,
          amountUi: fromAmount,
          destination: HYPERCORE_BRIDGE_ADDRESS,
          hyperliquidChain: 'Mainnet',
        });
        if (res?.status === 'err') throw new Error(res?.response || 'HyperCore send failed');
        await ensureHyperEvmGasTopupFromHypercore(providerAny, signerAddr);
      }

      // 2) HyperEVM -> BSC (Standard LayerZero Send)
      const { signer: hyperSigner } = await getPrivySignerOnChain(wallet, 999);

      const receipt = await oftSendFromHyperEvmToBase(hyperSigner, IOFT_HBNB_HYPEREVM, fromAmount, BSC_EID, signerAddr);

      const txHash = receipt?.hash;
      setConfirmTxHash(txHash);
      setConfirmStep('delivering');

      const url = getScanUrl(txHash);
      const toastId = `lz-${txHash}`;

      toast.loading('Waiting for LayerZero delivery…', {
        id: toastId,
        duration: Infinity,
        action: { label: 'Open Scan', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') },
      });

      const finalStatus = await pollStatus(txHash, (s) => updateStatusToast(toastId, s, url));

      if (String(finalStatus).toUpperCase() !== 'DELIVERED') {
        setConfirmError({ step: 'delivery', message: 'LayerZero delivery failed' });
        setConfirmStep('error');
        return;
      }

      // 3) UNWRAP LOGIC (HBNB -> BNB)
      if (wantsUnwrapToBnb) {
        setConfirmStep('unwrapping');

        // Lock chain switching in UI
        chainLockRef.current = true;

        try {
          // A. Request Switch to BSC
          toast.loading('Switching to BSC for Unwrap...', { id: 'unwrap-switch' });

          if (wallet.walletClientType === 'privy') {
            await wallet.switchChain(56);
          } else {
            const prov = await getPrivyEthersProvider(wallet);
            await prov?.send('wallet_switchEthereumChain', [{ chainId: '0x38' }]);
          }

          // B. Wait for switch to verify
          let tries = 0;
          while (tries++ < 30) {
            const chainId = await readChainIdHex(wallet);
            if (chainId === '0x38' || chainId === '56') break;
            await new Promise((r) => setTimeout(r, 500));
          }
          toast.dismiss('unwrap-switch');

          // C. Perform Unwrap Transaction
          await unwrapWbnbToBnbOnBsc(wallet, fromAmount);

          toast.success('Unwrap Complete!');
        } catch (e: any) {
          console.error(e);
          setConfirmError({ step: 'unwrap', message: 'Unwrap failed. You can unwrap WBNB manually on BSC.' });
          setConfirmStep('error');
          return;
        } finally {
          chainLockRef.current = false;
        }
      }

      setConfirmStep('success');
      fetchAllBalances();
      setHistoryTrigger((x) => x + 1);
    } catch (e: any) {
      setConfirmError({ step: 'bridge', message: e.message || 'Reverse bridge failed' });
      setConfirmStep('error');
    } finally {
      setBridging(false);
    }
  }, [bridging, fromToken, toToken, fromAmount, wallets, fetchAllBalances, pollStatus]);

  const handleConfirmBridge = useCallback(async () => {
    if (bridging) return;
    if (overrideInvalid) {
      toast.error(sendOverride?.error || 'Invalid destination');
      return;
    }

    try {
      if (!isFormValid()) return;
      if (!fromToken) throw new Error('Select a token.');
      if (!evmAddress) throw new Error('Connect an EVM wallet.');

      // SETUP MODAL
      setConfirmError({ step: null, message: '' });
      setConfirmTxHash(null);
      setConfirmStep('idle');
      setBridging(true);
      setBridgeSig(null);
      setBridgeStatus(null);
      setTransxDetails({});

      const wallet = wallets?.[0];
      const provider = await getPrivyEthersProvider(wallet);

      // ==========================================
      // FLOW 1: SOLANA -> EVM
      // ==========================================
      if (direction === 'SOLANA_TO_EVM') {
        if (!connected || !publicKey) throw new Error('Connect Solana wallet');

        // --- CCIP (USDUC) ---
        if (fromToken.symbol === 'USDUC') {
          setConfirmStep('bridging');
          const amountLd = toBaseUnits(fromAmount, USDUC_DECIMALS_SOL);
          const receiver = hasOverride ? (sendOverride.toBytes32 as string) : evmAddress;
          const amountBN = new BN(amountLd.toString());

          // Recalculate fee as buffer
          let feeBN = new BN(0);
          if (nativeFeeLamports) feeBN = new BN(nativeFeeLamports.toString());
          else {
            try {
              const f = await ccipQuote(
                { connection: conn, wallet: walletContext as any },
                {
                  destSelector: CCIP_SELECTOR_HYPERLIQUID,
                  tokenMint: USDUC_MINT_SOL,
                  amount: amountBN,
                  receiver,
                },
              );
              feeBN = new BN(f.toString());
            } catch (e) {
              console.warn('CCIP re-quote failed, trying with 0', e);
            }
          }

          const sig = await ccipSend(
            { connection: conn, wallet: walletContext as any },
            {
              destSelector: CCIP_SELECTOR_HYPERLIQUID,
              receiver,
              amount: amountBN,
              //@ts-expect-error : ignore
              feeLamports: feeBN,
            },
          );
          setBridgeSig(sig);
          setTransxDetails({ hash: sig, status: 'INFLIGHT' });

          toast.success('USDUC sent via CCIP. It takes a few minutes.', { duration: 7000 });
          setConfirmStep('success');
          setHistoryTrigger((prev) => prev + 1);
          setTimeout(fetchAllBalances, 7000);
          return;
        }

        // --- OFT (Standard) ---
        if (!adapterProgramId || !mintPk || !escrowPk) throw new Error('Adapter missing');
        setConfirmStep('bridging');

        const payerPk = publicKey;
        const ataClassic = getAssociatedTokenAddressSync(mintPk, payerPk, false, TOKEN_PROGRAM_ID);
        const infoClassic = await conn.getAccountInfo(ataClassic);
        const ata2022 = getAssociatedTokenAddressSync(mintPk, payerPk, false, TOKEN_2022_PROGRAM_ID);
        const info2022 = infoClassic ? null : await conn.getAccountInfo(ata2022);
        const tokenProgram = infoClassic ? TOKEN_PROGRAM_ID : info2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
        const ata = infoClassic ? ataClassic : info2022 ? ata2022 : ataClassic;

        const amountLd = toBaseUnits(fromAmount, fromToken.decimals);
        const toBytes = hasOverride
          ? Buffer.from((sendOverride.toBytes32 as `0x${string}`).slice(2), 'hex')
          : addressToBytes32(evmAddress);

        const nativeFee =
          nativeFeeLamports ??
          (
            await oft.quote(
              umi,
              {
                payer: payerPk.toBase58(),
                tokenMint: mintPk.toBase58(),
                tokenEscrow: escrowPk.toBase58(),
              },
              { to: toBytes, dstEid: HYPER_EVM_EID, amountLd, minAmountLd: amountLd },
              { oft: adapterProgramId! },
            )
          ).nativeFee;

        const { vtx } = await oft.send(
          umi,
          {
            payer: payerPk.toBase58(),
            tokenMint: mintPk.toBase58(),
            tokenEscrow: escrowPk.toBase58(),
            tokenSource: ata.toBase58(),
          },
          { to: toBytes, dstEid: HYPER_EVM_EID, amountLd, minAmountLd: amountLd, nativeFee },
          { oft: adapterProgramId!, token: tokenProgram.toBase58(), endpoint: LZ_ENDPOINT_PROGRAM_ID },
          conn,
        );
        const signature = await sendTransaction(vtx as unknown as VersionedTransaction, conn, { skipPreflight: false });
        setBridgeSig(signature);
        setTransxDetails({ hash: signature, status: 'INFLIGHT' });

        setConfirmStep('delivering');
        const url = getScanUrl(signature);
        const id = `lz-${signature}`;
        toast.loading('Bridge sent. Waiting for LayerZero…', { id, duration: Infinity });

        void pollStatus(signature, (s) => {
          updateStatusToast(id, s, url);
          if (s === 'DELIVERED') {
            setConfirmStep('success');
            setHistoryTrigger((prev) => prev + 1);
          } else if (s === 'FAILED') {
            setConfirmError({ step: 'delivery', message: 'Bridge failed' });
            setConfirmStep('error');
          }
        });
        return;
      }

      // ==========================================
      // FLOW 2: EVM -> SOLANA
      // ==========================================
      if (direction === 'EVM_TO_SOLANA') {
        if (!provider) throw new Error('No EVM Provider');
        // --- CCIP (USDUC) ---
        if (fromToken.symbol === 'USDUC') {
          if (!solanaAddress) throw new Error('Connect Solana wallet');
          await ensureSwitchToHyperEvm(provider);
          const signer = await provider.getSigner();
          const owner = await signer.getAddress();
          const router = new ethers.Contract(CCIP_HYPEREVM_ROUTER, CCIP_ROUTER_ABI, signer);
          const amount = ethers.parseUnits(fromAmount, USDUC_DECIMALS_EVM);

          setConfirmStep('approving');
          const usduc = new ethers.Contract(HYPEREVM_USDUC, ERC20_APPROVE_ABI, signer);
          const allowance: bigint = await usduc.allowance(owner, CCIP_HYPEREVM_ROUTER);
          if (allowance < amount) {
            const atx = await usduc.approve(CCIP_HYPEREVM_ROUTER, ethers.MaxUint256);
            toast.message('Approval submitted', { description: atx.hash });
            await atx.wait();
          }

          setConfirmStep('bridging');
          const tokenReceiver = solanaPkToBytes32(solanaAddress);
          const message = {
            receiver: BYTES32_ZERO,
            data: '0x',
            tokenAmounts: [{ token: HYPEREVM_USDUC, amount }],
            feeToken: ethers.ZeroAddress,
            extraArgs: encodeSvmExtraArgsV1({
              computeUnits: 0,
              //@ts-expect-error : ignore
              accountIsWritableBitmap: 0n,
              allowOutOfOrderExecution: true,
              tokenReceiver,
              accounts: [],
            }),
          };
          const nativeFee = await router.getFee(DEST_SELECTOR_SOLANA, message);
          const tx = await router.ccipSend(DEST_SELECTOR_SOLANA, message, { value: nativeFee });
          setTransxDetails({ hash: tx.hash, status: 'INFLIGHT' });
          setBridgeSig(tx.hash);

          toast.success('USDUC sent via CCIP.', { duration: 7000 });
          setConfirmStep('success');
          setHistoryTrigger((prev) => prev + 1);
          setTimeout(fetchAllBalances, 7000);
          return;
        }

        // --- OFT Standard (TOKABU) ---
        if (fromToken.symbol === 'TOKABU') {
          if (!solanaAddress) throw new Error('Connect Solana wallet');
          await ensureSwitchToHyperEvm(provider);
          const signer = await provider.getSigner();
          const owner = await signer.getAddress();
          const ioft = new ethers.Contract(HYPER_EVM_TOKABU, IOFT_ABI, signer);
          const amountLD = ethers.parseUnits(fromAmount, 18);
          const params = {
            dstEid: SOLANA_EID,
            to: hasOverride ? (sendOverride.toBytes32 as `0x${string}`) : solanaPkToBytes32(solanaAddress),
            amountLD,
            minAmountLD: amountLD,
            extraOptions: '0x',
            composeMsg: '0x',
            oftCmd: '0x',
          };
          const [nativeFee, lzTokenFee] = await ioft.quoteSend(params, false);

          setConfirmStep('approving');
          await ensureAllowance(signer, owner, HYPER_EVM_TOKABU, amountLD);

          setConfirmStep('bridging');
          const tx = await ioft.send(params, { nativeFee, lzTokenFee }, owner, { value: nativeFee });
          setTransxDetails({ hash: tx.hash, status: 'INFLIGHT' });
          setBridgeSig(tx.hash);

          setConfirmStep('delivering');
          const url = getScanUrl(tx.hash);
          const id = `lz-${tx.hash}`;
          toast.loading('Bridge sent. Waiting for LayerZero…', { id, duration: Infinity });
          void pollStatus(tx.hash, (s) => {
            updateStatusToast(id, s, url);
            if (s === 'DELIVERED') {
              setConfirmStep('success');
              setHistoryTrigger((prev) => prev + 1);
            } else if (s === 'FAILED') {
              setConfirmError({ step: 'delivery', message: 'Bridge failed' });
              setConfirmStep('error');
            }
          });
          return;
        }

        // --- BSC (WBNB/BNB) -> HyperEVM (HBNB) ---
        // This is nominally "EVM_TO_SOLANA" direction in UI for generic EVM->Destination
        if (fromToken.chain === 'bsc') {
          await ensureSwitchToBscMainnet(provider!);
          const signer = await provider!.getSigner();
          const owner = await signer.getAddress();
          const ioft = new ethers.Contract(BSC_ADAPTER, IOFT_ABI, signer);

          let decimals = 18;
          try {
            decimals = Number(await ioft.decimals());
          } catch {
            decimals = 18;
          } // Default 18 for BNB

          const amountLD = ethers.parseUnits(fromAmount, decimals);

          if (fromToken.symbol === 'BNB') {
            setConfirmStep('wrapping');
            const wbnbAddr: string = await ioft.token();
            const wbnb = new ethers.Contract(wbnbAddr, WBNB_DEPOSIT_ABI, signer);
            const txWrap = await wbnb.deposit({ value: amountLD });
            toast.message('Wrapping BNB → WBNB', { description: txWrap.hash });
            await txWrap.wait();
          }

          setConfirmStep('approving');
          await ensureAllowance(signer, owner, BSC_ADAPTER, amountLD);

          setConfirmStep('bridging');
          const receiver =
            hasOverride && sendOverride.raw
              ? ethers.getAddress(sendOverride.raw as string)
              : ethers.getAddress(evmAddress);
          let params;

          if (isWbnbOrBnbToHyperEvmHbnb) {
            // Direct if we had a direct IOFT, but using Compose logic from file 1
            const toBytes32 = addressToBytes32(HBNB_COMPOSER);
            const to = ethers.hexlify(toBytes32) as `0x${string}`;
            const abi = ethers.AbiCoder.defaultAbiCoder();
            //@ts-expect-error : ignore
            const composeMsg = abi.encode(['uint256', 'address'], [0n, receiver]) as `0x${string}`;
            params = {
              dstEid: HYPER_EVM_EID,
              to,
              amountLD,
              //@ts-expect-error : ignore
              minAmountLD: (amountLD * 9n) / 10n,
              extraOptions: EXECUTOR_OPTIONS_WITH_COMPOSE,
              composeMsg,
              oftCmd: '0x',
            };
          } else {
            // Fallback (shouldn't really happen based on routing)
            const toBytes32 = addressToBytes32(receiver);
            params = {
              dstEid: HYPER_EVM_EID,
              to: ethers.hexlify(toBytes32),
              amountLD,
              minAmountLD: amountLD,
              extraOptions: '0x',
              composeMsg: '0x',
              oftCmd: '0x',
            };
          }

          const [nativeFee, lzTokenFee] = await ioft.quoteSend(params, false);

          const tx = await ioft.send(params, { nativeFee, lzTokenFee }, owner, { value: nativeFee });
          setTransxDetails({ hash: tx.hash, status: 'INFLIGHT' });
          setBridgeSig(tx.hash);

          setConfirmStep('delivering');
          const url = getScanUrl(tx.hash);
          const id = `lz-${tx.hash}`;
          toast.loading('Bridge sent. Waiting for LayerZero…', { id, duration: Infinity });
          void pollStatus(tx.hash, (s) => {
            updateStatusToast(id, s, url);
            if (s === 'DELIVERED') {
              setConfirmStep('success');
              setHistoryTrigger((prev) => prev + 1);
            } else if (s === 'FAILED') {
              setConfirmError({ step: 'delivery', message: 'Bridge failed' });
              setConfirmStep('error');
            }
          });
          return;
        }
      }
    } catch (e: any) {
      const msg = e?.shortMessage || e?.message || 'Bridge failed';
      if (e?.code === 4001 || /user rejected/i.test(msg)) {
        toast.error('User rejected transaction');
        setConfirmError({ step: 'bridge', message: 'User rejected' });
      } else {
        toast.error(msg);
        setConfirmError({ step: 'bridge', message: msg });
      }
      setConfirmStep('error');
    } finally {
      setBridging(false);
    }
  }, [
    bridging,
    overrideInvalid,
    sendOverride,
    hasOverride,
    fromToken,
    direction,
    connected,
    publicKey,
    fromAmount,
    evmAddress,
    isFormValid,
    wallets,
    adapterProgramId,
    mintPk,
    escrowPk,
    umi,
    nativeFeeLamports,
    walletContext,
    conn,
    sendTransaction,
    solanaAddress,
    isWbnbOrBnbToHyperEvmHbnb,
  ]);

  const handleSwitchTokens = () => {
    setDirection((d) => (d === 'SOLANA_TO_EVM' ? 'EVM_TO_SOLANA' : 'SOLANA_TO_EVM'));
    setFromToken(toToken);
    setToToken(fromToken ? { ...fromToken } : null);
    setFromAmount(toAmount);
    setToAmount(fromAmount);
  };

  const fromBalance = useMemo(() => {
    const s = fromToken?.balance ?? '0';
    const n = Number(s.replace(/,/g, ''));
    return Number.isFinite(n) ? n : 0;
  }, [fromToken?.balance]);
  const inputAmount = Number(fromAmount || '0');
  const exceeds = !!fromToken && inputAmount > fromBalance && inputAmount > 0;
  const insufficientNativeGas =
    direction === 'EVM_TO_SOLANA' && nativeFeeWei !== null && evmNativeBalance < nativeFeeWei;

  // ... (previous code)

  // FIX 1: Only check for OFT Adapter if we are sending FROM Solana
  // This fixes the WBNB disabled issue because WBNB is EVM-side.
  const needsOftAdapter = direction === 'SOLANA_TO_EVM' && fromToken?.symbol !== 'USDUC';

  const isReverseFromHyperCore = fromToken?.chain === 'hypercore';
  const isReverseFromHyperEvmHbnb =
    fromToken?.chain === 'hyperevm' &&
    String(fromToken.address || '').toLowerCase() === HBNB_HYPEREVM_ADDRESS.toLowerCase();

  // Logic for HBNB flows
  const isReverseBridge = isReverseFromHyperCore || (isReverseFromHyperEvmHbnb && toToken?.chain === 'bsc');

  // FIX 2 Part A: Update Validation to allow WBNB/HBNB flows that don't need Solana Address
  const isDestinationSolana = toToken?.chain === 'solana';

  const ignoreGasCheck = fromToken?.chain === 'hypercore';

  const ctaDisabled =
    !isFormValid() ||
    bridging ||
    (needsOftAdapter && !adapterProgramId) ||
    (direction === 'SOLANA_TO_EVM' && !connected) ||
    (direction === 'EVM_TO_SOLANA' && isDestinationSolana && !solanaAddress) ||
    exceeds ||
    (direction === 'EVM_TO_SOLANA' && insufficientNativeGas && fromToken?.symbol !== 'BNB' && !ignoreGasCheck) ||
    overrideInvalid;

  const ctaLabel = bridging
    ? 'Bridging…'
    : exceeds
      ? `Insufficient ${fromToken?.symbol ?? 'token'} balance`
      : insufficientNativeGas && fromToken?.symbol !== 'BNB'
        ? 'Insufficient Gas'
        : 'Confirm Bridge'; // Always show "Confirm Bridge" for consistency

  // FIX 2 Part B: Integrate Reverse Bridge logic into the main handler
  // We wrap the original handleConfirmBridge to check for reverse flow first
  const handleMainConfirm = async () => {
    if (isReverseBridge) {
      await handleReverseBridge();
    } else {
      await handleConfirmBridge();
    }
  };

  return (
    <div className="flex flex-col items-center bg-[#0D0D0F] p-4 text-white lg:py-12">
      <div className="flex w-full justify-center">
        <div className="w-full max-w-lg">
          <div className="flex flex-col gap-3">
            <BridgeBanner
              historyTrigger={historyTrigger}
              transxDetails={transxDetails}
            />

            <BridgeTokenSection
              token={fromToken as BridgeToken | null}
              onTokenSelect={setFromToken as any}
              amount={fromAmount}
              onAmountChange={setFromAmount}
              tokens={tokens}
              showMaxButton={true}
              onMaxClick={handleMaxClick}
              label={direction === 'SOLANA_TO_EVM' ? 'From (Solana)' : 'From (EVM/HyperCore)'}
              disabledBySelection={toToken as BridgeToken | null}
            />

            <SwapButton handleSwapTokens={handleSwitchTokens} />

            <BridgeTokenSection
              token={toToken as BridgeToken | null}
              onTokenSelect={setToToken as any}
              amount={toAmount}
              onAmountChange={() => {}}
              tokens={tokens}
              showMaxButton={false}
              label={direction === 'SOLANA_TO_EVM' ? 'To (HyperEVM)' : 'To (Solana/BSC)'}
              balanceOverride={toToken?.balance ?? undefined}
              disabledBySelection={fromToken as BridgeToken | null}
            />

            <BridgeTransactionDetails
              direction={direction}
              fromToken={fromToken}
              toToken={toToken}
              nativeFeeLamports={nativeFeeLamports ?? undefined}
              nativeFeeWei={nativeFeeWei ?? undefined}
              quoting={direction === 'SOLANA_TO_EVM' ? quotingSol : quotingEvm}
              evmNativeSymbol={gasSymbol}
            />

            <TradeAndSendSection
              className="mt-3"
              direction={direction}
              // @ts-expect-error : ignore
              fromToken={fromToken ? { chain: fromToken.chain, symbol: fromToken.symbol } : null}
              onChange={setSendOverride}
            />

            {authenticated ? (
              <button
                onClick={() => {
                  // FIX 2 Part C: Always open the modal.
                  // The modal's "onConfirm" will trigger the correct logic.
                  setConfirmError({ step: null, message: '' });
                  setConfirmTxHash(null);
                  setConfirmStep('idle');
                  setConfirmOpen(true);
                }}
                disabled={ctaDisabled}
                className={twMerge(
                  'rounded-default !disabled:cursor-not-allowed w-full bg-[#F5F5F5] py-2 text-sm font-semibold text-black uppercase disabled:opacity-50',
                )}>
                {ctaLabel}
              </button>
            ) : (
              <button
                onClick={login}
                className={twMerge(
                  'rounded-default border-default w-full border bg-[#F5F5F5] py-2 text-sm font-semibold text-black uppercase',
                )}>
                CONNECT EVM WALLET
              </button>
            )}

            {(fromToken?.chain === 'solana' || toToken?.chain === 'solana') && (
              <div className="mt-2">
                {connected && solanaAddress ? (
                  <div className="border-default rounded-default flex w-full items-center justify-between border px-3 py-2">
                    <span className="text-muted text-xs">Solana</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium">{short(solanaAddress)}</span>
                      <button
                        onClick={() => disconnect().catch(() => {})}
                        className="rounded-default hover:bg:white/15 bg-white/10 px-2 py-1 text-xs">
                        Disconnect
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={openSolanaModal}
                    disabled={connecting}
                    className="rounded-default border-default w-full border bg-[#F5F5F5] py-2 text-sm font-semibold text-black uppercase">
                    {connecting ? 'CONNECTING…' : 'CONNECT SOLANA WALLET'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <BridgeConfirmationModal
        isOpen={confirmOpen}
        onClose={() => {
          if (
            confirmStep !== 'wrapping' &&
            confirmStep !== 'approving' &&
            confirmStep !== 'bridging' &&
            confirmStep !== 'delivering'
          ) {
            setConfirmOpen(false);
          }
        }}
        // FIX 2 Part D: Pass the combined handler here
        onConfirm={handleMainConfirm}
        fromToken={fromToken}
        toToken={toToken}
        amountIn={fromAmount}
        gasText={gasText}
        routeText={`${fromToken?.chain ?? ''} → ${toToken?.chain ?? ''}`}
        needsWrap={needsWrap}
        needsApproval={needsApproval}
        isApproved={isApproved}
        currentStep={confirmStep}
        error={confirmError}
        txHash={confirmTxHash || bridgeSig}
        deliveryStatus={bridgeStatus}
        disabled={ctaDisabled}
      />
    </div>
  );
};

export default BridgePage;
