import { SwapToken } from '@/app/(pages)/swap/page';
import { SwapPageConstants } from '@/constants/swapPage';
import { useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { useEffect, useState } from 'react';

export const useApprovalStatus = (
  tokenIn: SwapToken,
  amountIn: string,
  getProvider: () => Promise<ethers.BrowserProvider>,
  balIn?: { raw: bigint; dec: number } | null,
  isMaxIn?: boolean,
  maxInWei?: bigint | null,
  sorMethodParams?: { to: string; data: string; value: string; deadline?: number } | null,
  isLiquidSwapEnable?: boolean,
) => {
  const { wallets } = useWallets();
  const activeWallet = wallets?.[0] ?? null;
  const { HYPE_NATIVE_ID, PERMIT2, PERMIT2_IFACE, UNIVERSAL_ROUTER, ERC20_ABI, SWAP_ROUTER, LIQUID_SWAP_ROUTER } =
    SwapPageConstants;
  const [needsApproval, setNeedsApproval] = useState(false);
  const [isApproved, setIsApproved] = useState(false);

  useEffect(() => {
    const checkApproval = async () => {
      try {
        if (!activeWallet || !tokenIn.address || !amountIn || Number(amountIn) <= 0) {
          setNeedsApproval(false);
          setIsApproved(false);
          return;
        }

        const isNativeIn = tokenIn.address === HYPE_NATIVE_ID;
        if (isNativeIn) {
          setNeedsApproval(false);
          setIsApproved(false);
          return;
        }

        const provider = await getProvider();
        const signer = await provider.getSigner();
        const owner = await signer.getAddress();

        const decIn = balIn?.dec ?? tokenIn.decimals ?? 18;
        const amountInWei = isMaxIn && maxInWei != null ? maxInWei : ethers.parseUnits(amountIn, decIn);

        const inAddr = tokenIn.address as string;

        // LiquidSwap: check allowance for LiquidSwap router
        if (isLiquidSwapEnable) {
          const erc20 = new ethers.Contract(inAddr, ERC20_ABI, provider);
          const allowance: bigint = await erc20.allowance(owner, LIQUID_SWAP_ROUTER);

          setNeedsApproval(true);
          setIsApproved(allowance >= amountInWei);
        } else if (sorMethodParams?.to) {
          // Check Permit2 allowance
          const p2 = new ethers.Contract(PERMIT2, PERMIT2_IFACE, provider);
          const info = await p2.allowance(owner, inAddr, UNIVERSAL_ROUTER);
          const permit2Allowance = info[0] as bigint;

          setNeedsApproval(true);
          setIsApproved(permit2Allowance >= amountInWei);
        } else {
          // Check direct router allowance
          const erc20 = new ethers.Contract(inAddr, ERC20_ABI, provider);
          const allowance: bigint = await erc20.allowance(owner, SWAP_ROUTER);

          setNeedsApproval(true);
          setIsApproved(allowance >= amountInWei);
        }
      } catch (e) {
        console.error('Error checking approval:', e);
        setNeedsApproval(false);
        setIsApproved(false);
      }
    };

    checkApproval();
  }, [
    activeWallet,
    tokenIn.address,
    tokenIn.decimals,
    amountIn,
    isMaxIn,
    maxInWei,
    balIn?.dec,
    sorMethodParams,
    getProvider,
    isLiquidSwapEnable,
  ]);

  return { needsApproval, isApproved, setIsApproved };
};
