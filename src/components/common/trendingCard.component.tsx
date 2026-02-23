'use client';

import { quickBuyAmountStore } from '@/app/stores/quickBuyStore';
import useIsMobile from '@/hooks/useIsMobile';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { motion } from 'framer-motion';
import { Search, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';
import FlywheelZoomModal from '../landingPage/flywheelZoomModal.component';
import CopyWithFeedback from './navigations/copyWithFeedback.component';
import { TokenIcon } from './tokenIcon.component';

const QUOTE_API = '/api/quote';
const PERMIT2 = '0x0aaB8348A3c0633e5e2a109585839454B6b41E30' as const;

const UNIVERSAL_ROUTER = '0xb9D15780A0D52466cd1782f949df7FADd6276e8a' as const;
const WHYPE_ADDRESS = '0x5555555555555555555555555555555555555555' as const;
const WETH_ABI = ['function deposit() payable', 'function balanceOf(address) view returns (uint256)'];

const ROUTER_ABI_MIN = ['function PERMIT2() view returns (address)'] as const;
const ERC20_ABI_MIN = [
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 value) returns (bool)',
] as const;
const WHYPE_ABI = [
  'function deposit() payable',
  'function withdraw(uint256)',
  'function balanceOf(address) view returns (uint256)',
] as const;
const PERMIT2_ABI = [
  'function allowance(address owner,address token,address spender) view returns (uint160 amount,uint48 expiration,uint48 nonce)',
  'function approve(address token,address spender,uint160 amount,uint48 expiration)',
] as const;

async function getProviderFromWallet(activeWallet: any) {
  const eip1193 = await activeWallet.getEthereumProvider();
  return new ethers.BrowserProvider(eip1193);
}

async function getRouterPermit2(provider: ethers.Provider, router: string) {
  const c = new ethers.Contract(router, ROUTER_ABI_MIN, provider);
  return (await c.PERMIT2()) as `0x${string}`;
}

async function ensurePermit2ForToken(activeWallet: any, token: string, amount: bigint, routerAddr: string) {
  const provider = await getProviderFromWallet(activeWallet);
  const signer = await provider.getSigner();
  const owner = await signer.getAddress();

  const permit2Addr = await getRouterPermit2(provider, routerAddr);

  const erc = new ethers.Contract(token, ERC20_ABI_MIN, signer);
  const cur: bigint = await erc.allowance(owner, permit2Addr);
  if (cur < amount) {
    const txA = await erc.approve(permit2Addr, ethers.MaxUint256);
    await txA.wait();
  }

  const p2 = new ethers.Contract(permit2Addr, PERMIT2_ABI, signer);
  const info = await p2.allowance(owner, token, routerAddr);
  const have160: bigint = BigInt(info[0]);
  if (have160 < amount) {
    //@ts-expect-error : ignore this
    const max160 = (1n << 160n) - 1n;
    //@ts-expect-error : ignore this
    const exp48 = (1n << 48n) - 1n;
    const tx = await p2.approve(token, routerAddr, max160, Number(exp48));
    await tx.wait();
  }
}

async function ensurePermit2Ready(activeWallet: any, token: string, need: bigint) {
  const provider = await getProviderFromWallet(activeWallet);
  const signer = await provider.getSigner();
  const owner = await signer.getAddress();

  const erc = new ethers.Contract(token, ERC20_ABI_MIN, signer);
  const cur: bigint = await erc.allowance(owner, PERMIT2);
  if (cur < need) {
    const txA = await erc.approve(PERMIT2, ethers.MaxUint256);
    await txA.wait();
  }

  const p2 = new ethers.Contract(PERMIT2, PERMIT2_ABI, signer);
  const info = await p2.allowance(owner, token, UNIVERSAL_ROUTER);
  if (info[0] < need) {
    const max160 = (BigInt(1) << BigInt(160)) - BigInt(1);

    const exp48 = (BigInt(1) << BigInt(48)) - BigInt(1);
    const tx = await p2.approve(token, UNIVERSAL_ROUTER, max160, Number(exp48));
    await tx.wait();
  }
}

async function fetchSorQuoteForFunnelHip(args: {
  activeWallet: any;
  tokenIn: string;
  tokenOut: string;
  amountHuman: string;
}) {
  const provider = await getProviderFromWallet(args.activeWallet);
  const signer = await provider.getSigner();
  const recipient = await signer.getAddress();

  const payload = {
    tokenIn: args.tokenIn,
    tokenOut: args.tokenOut,
    amount: (args.amountHuman || '0').trim(),
    exactIn: true,
    recipient,
    protocols: 'v3',
    chainId: 999,
  };

  const res = await fetch(QUOTE_API, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Quote API ${res.status}: ${await res.text()}`);
  return await res.json();
}

interface TrendingCardProps {
  id: string;
  poolId: string;
  name: string;
  symbol: string;
  image: string;
  contractAddress: string;
  shortAddress: string;
  price: string;
  marketCap: string;
  txCount: string;
  holders: string;
  progress: number;
  buyCount?: number;
  sellCount?: number;
  volume?: string;
  totalCount?: number;
  targetUSD?: number;
  targetHype?: number;
  parentChainAddress: string;
  parentChainShort: string;
  explorerLink?: string;
  x_link?: string;
  parentChain?: 'Solana' | 'HyperEVM';
}

const TrendingCard: React.FC<TrendingCardProps> = ({
  id,
  poolId,
  name,
  symbol,
  contractAddress,
  shortAddress,
  price,
  marketCap,
  txCount,
  holders,
  progress,
  volume,
  totalCount,
  buyCount,
  sellCount,
  targetUSD = 0,
  targetHype = 0,
  parentChainAddress,
  parentChainShort,
  explorerLink,
  x_link,
  parentChain,
}) => {
  const buyPct = totalCount ? ((buyCount ?? 0) / totalCount) * 100 : 50;
  const sellPct = totalCount ? ((sellCount ?? 0) / totalCount) * 100 : 50;
  const { buyAmount } = quickBuyAmountStore();
  const isMobile = useIsMobile();

  const [isHovered, setIsHovered] = useState(false);
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);
  const [isBuying, setIsBuying] = useState(false);

  const { authenticated, ready } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0];

  const router = useRouter();
  const goToToken = (e?: React.MouseEvent<HTMLDivElement>) => {
    if (e && e.target !== e.currentTarget) return;
    router.push(`/hype/token/${contractAddress}?src=funnelv3hip1`);
  };

  const onBuyClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const amt = Number(buyAmount || '0');
    if (!amt || amt <= 0) {
      goToToken();
      return;
    }

    if (!ready) {
      toast.error('Wallet not ready');
      return;
    }
    if (!authenticated || !activeWallet) {
      toast.error('Connect your wallet to buy');
      return;
    }
    if (!ethers.isAddress(contractAddress)) {
      toast.error('Invalid token address');
      return;
    }

    const amountHuman = String(buyAmount);
    setIsBuying(true);

    try {
      const provider = await getProviderFromWallet(activeWallet);
      const signer = await provider.getSigner();
      const from = await signer.getAddress();

      const inDecs = 18;
      const needWei = ethers.parseUnits(amountHuman, inDecs);
      const whype = new ethers.Contract(WHYPE_ADDRESS, WETH_ABI, signer);

      const curWhype: bigint = await whype.balanceOf(from);
      if (curWhype < needWei) {
        toast.info('Wrapping HYPE');
        const delta = needWei - curWhype;
        const txW = await whype.deposit({ value: delta });
        await txW.wait();
        toast.success('HYPE wrapped successfully!');
      }

      await ensurePermit2Ready(activeWallet, WHYPE_ADDRESS, needWei);

      const res = await fetch(QUOTE_API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          tokenIn: WHYPE_ADDRESS,
          tokenOut: contractAddress,
          amount: amountHuman,
          exactIn: true,
          recipient: from,
          protocols: 'v3',
          chainId: 999,
        }),
      });
      if (!res.ok) throw new Error(`Quote API ${res.status}: ${await res.text()}`);
      const quote = await res.json();

      const to = (quote?.methodParameters?.to ?? UNIVERSAL_ROUTER) as `0x${string}`;
      const calldata = quote?.methodParameters?.calldata as `0x${string}` | undefined;
      if (!calldata) throw new Error('Could not get quote for the token.');

      const tx = await signer.sendTransaction({
        to,
        data: calldata,
        value: '0x0',
      });
      await tx.wait();

      toast.success(
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Buy successful!</span>
          <div className="flex gap-1">
            <p className="text-sm font-medium">Hash:</p>
            <a
              href={`https://hyperevmscan.io/tx/${tx.hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer text-sm text-blue-400 underline hover:text-blue-300"
              onClick={(e) => e.stopPropagation()}>
              {tx.hash.substring(0, 6)}...
              {tx.hash.substring(tx.hash.length - 4)}
            </a>
          </div>
        </div>,
      );
    } catch (e: any) {
      if (e?.code === 'ACTION_REJECTED') toast.error('Transaction rejected by user');
      else toast.error(e?.message ?? 'Buy failed');
      console.error('Universal Router buy error:', e);
    } finally {
      setIsBuying(false);
    }
  };

  const isHBNB = (symbol || '').toUpperCase() === 'HBNB';

  const progressText = progress === 0 ? '0' : Number.isInteger(progress) ? progress.toFixed(0) : progress.toFixed(4);

  return (
    <motion.div
      className={`rounded-md border border-white/10 p-3 transition-all duration-300 hover:rounded-md ${
        isHBNB ? 'cursor-default' : 'cursor-pointer hover:border-white/30'
      }`}
      onClick={isHBNB ? undefined : goToToken}
      role={isHBNB ? undefined : 'button'}
      tabIndex={isHBNB ? -1 : 0}>
      <div className="mb-2 flex w-full items-center gap-3">
        <motion.div
          className="border-default flex shrink-0 items-center justify-center overflow-hidden rounded-full border"
          whileHover={{ scale: 1.1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
          <TokenIcon
            src={null}
            symbol={symbol}
            size={isMobile ? 11 : 16}
          />
        </motion.div>
        <div className="flex w-full flex-col">
          <div className="flex w-full items-center justify-between">
            <div className={twMerge('flex items-center gap-2', parentChain === 'HyperEVM' ? 'relative top-1.5' : '')}>
              <h3 className="max-w-3xs truncate text-sm font-bold text-white md:text-base">{name}</h3>
              <p className="text-muted text-xs uppercase md:text-sm">{symbol}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                href={explorerLink || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}>
                <motion.img
                  src="/assets/icons/explorer.svg"
                  alt=""
                  className="h-3 w-3 cursor-pointer"
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                />
              </Link>
              <Link
                href={x_link || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}>
                <motion.img
                  src="/assets/images/x.svg"
                  alt=""
                  className="h-4 w-4 cursor-pointer rounded-full bg-white/10 brightness-125"
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                />
              </Link>
            </div>
          </div>
          <div className="flex w-full items-center justify-between">
            <div
              className={twMerge('flex items-center gap-1', parentChain === 'HyperEVM' ? 'relative top-1.5' : '')}
              onClick={(e) => e.stopPropagation()}>
              <img
                src="/assets/icons/trending/hypeIcon.svg"
                alt=""
                className="icon"
              />
              <p className="text-[11px] font-medium text-white md:text-xs">{shortAddress}</p>
              <CopyWithFeedback
                textToCopy={contractAddress}
                size={10}
              />
              <p className="text-muted mx-0.5 hidden text-xs md:block">|</p>
              <motion.div
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                className="hidden md:block">
                <Search
                  size={12}
                  className="text-muted cursor-pointer transition-colors hover:text-white"
                />
              </motion.div>
            </div>
            {!isHBNB && (
              <div className="flex items-center gap-1 text-xs text-white">
                <span className="font-medium">V</span>
                <p className="font-semibold">{volume}</p>
                <p className="mx-0.5">|</p>
                <p className="font-medium">MC</p>
                <p className="font-semibold">{marketCap}</p>
              </div>
            )}
          </div>
          <div className="flex w-full items-center justify-between">
            {parentChain === 'HyperEVM' ? (
              <div />
            ) : (
              <div
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}>
                <img
                  src={isHBNB ? '/assets/icons/tokens/bnb.svg' : '/assets/icons/tokens/sol.svg'}
                  alt=""
                  className={twMerge('h-3.5 w-3.5', isHBNB ? 'brightness-100' : 'brightness-125')}
                />
                <p className="text-[11px] font-medium text-white md:text-xs">{parentChainShort}</p>
                <CopyWithFeedback
                  textToCopy={parentChainAddress}
                  size={10}
                />
                <p className="text-muted mx-0.5 text-xs">|</p>
                <motion.div
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}>
                  <Search
                    size={12}
                    className="text-muted cursor-pointer transition-colors hover:text-white"
                  />
                </motion.div>
              </div>
            )}
            <div className="flex flex-col">
              {!isHBNB && (
                <div className="flex items-center gap-1 text-xs text-white">
                  <div className=""></div>
                  <motion.div whileHover={{ scale: 1.1 }}>
                    <Users
                      size={14}
                      className="cursor-pointer"
                    />
                  </motion.div>
                  <p className="font-semibold">{holders}</p>
                  <p className="mx-0.5 text-xs">|</p>
                  <span className="font-medium">TX</span>
                  <p className="font-semibold">{txCount}</p>
                </div>
              )}
              <div className="mt-1 flex w-full items-center gap-1">
                <div className="relative h-0.5 w-full overflow-hidden rounded-full">
                  <motion.div
                    className="absolute top-0 left-0 h-full bg-[#00C220]"
                    style={{ width: `calc(${buyPct}% - 1px)` }}
                    initial={{ width: 0 }}
                    animate={{ width: `calc(${buyPct}% - 1px)` }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  />
                  <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-transparent" />
                  <motion.div
                    className="absolute top-0 right-0 h-full bg-[#FF0004]"
                    style={{ width: `calc(${sellPct}% - 1px)` }}
                    initial={{ width: 0 }}
                    animate={{ width: `calc(${sellPct}% - 1px)` }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3">
        <div className="mb-1 flex items-center">
          <span className="text-muted text-xs font-medium">Progression to Hypercore</span>
        </div>
        <div className="relative h-4 w-full overflow-hidden bg-[#1a1a1a]">
          <motion.div
            className="relative flex h-full items-center justify-end bg-gradient-to-r from-blue-600 to-blue-400"
            style={{ width: `${progress}%` }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}>
            <motion.div
              className="relative left-3 flex h-6 w-6 shrink-0 items-center justify-center"
              animate={isHovered ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 0.5, repeat: isHovered ? Infinity : 0 }}>
              <Image
                src="/assets/icons/tokens/wsthype.png"
                alt="icon"
                width={13}
                height={13}
                className="rounded-full"
              />
            </motion.div>
            <span className="absolute left-2 text-xs font-semibold text-white">{progressText}%</span>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {/* <motion.button
          className="flex items-center justify-center gap-1 rounded-md border border-[#45454580] bg-[#00FF26] px-4 py-0.5 font-bold text-black transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onBuyClick}
          disabled={isBuying || isHBNB}
          aria-disabled={isBuying || isHBNB}>
          <motion.img
            src="/assets/images/funnelButtonVarient2.svg"
            alt="funnel"
            className="h-4 w-4"
            whileHover={{ rotate: 360 }}
            transition={{ duration: 0.5 }}
          />
          <span className="font-semibold">
            {isBuying
              ? 'PROCESSING...'
              : `BUY ${(buyAmount && parseFloat(buyAmount) > 0 && formatTokenValue(+buyAmount, '0.00', 3, 2)) || ''}`}
          </span>
        </motion.button> */}
        <motion.button
          className="flex items-center justify-center gap-1.5 rounded-md bg-gradient-to-r from-[#0020B0] to-[#000B3D] px-4 py-0.5 font-bold text-white transition-colors outline-none hover:bg-[#2563b8] disabled:cursor-not-allowed disabled:opacity-60"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={(e) => {
            e.stopPropagation();
            if (!isHBNB) setSponsorModalOpen(true);
          }}
          disabled={isHBNB}
          aria-disabled={isHBNB}>
          <motion.img
            src="/assets/images/volunteer_activism.svg"
            alt=""
            className="h-4 w-4"
            whileHover={{ scale: 1.2 }}
            transition={{ type: 'spring', stiffness: 300 }}
          />
          <span className="font-semibold">SPONSOR</span>
        </motion.button>
      </div>

      {sponsorModalOpen && (
        <FlywheelZoomModal
          type="hip1"
          open={sponsorModalOpen}
          onClose={() => setSponsorModalOpen(false)}
          targetUSD={targetUSD}
          targetHype={targetHype}
          poolId={id}
          tokenAddress={contractAddress}
          tokenSymbol={symbol}
        />
      )}
    </motion.div>
  );
};

export default TrendingCard;
