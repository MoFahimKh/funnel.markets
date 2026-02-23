import { useCallback, useState } from 'react';
import { ethers } from 'ethers';
import { toast } from 'sonner';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import {
  FUNDEX_SWAPPER_ADDRESS,
  HYPE_TOKEN_ADDRESS,
  HYPERSWAP_SWAPX_ROUTER,
  PROJECTX_SWAPX_ROUTER,
} from '@/constants/constants';
import { SWAPX_ABI } from '@/constants/swapAbi';
import {
  MAX_SLIPPAGE,
  MIN_SLIPPAGE,
} from '@/components/common/presetSettingsModal.component';
import { PRJX_ABI } from '@/constants/prjxAbi';
import { useBalance } from './useBalance';

export const useTokenSwap = () => {
  const { authenticated } = usePrivy();
  const { wallets } = useWallets();
  const { refetchBalance: refetchHypeBalance } =
    useBalance({ tokenAddress: undefined, decimals: 18 });
  const activeWallet = wallets[0];
  const [swappingTokenId, setSwappingTokenId] = useState<string | null>(null);
  const isAnyTokenSwapping = swappingTokenId !== null;

  const handleSwap = useCallback(
    async (
      tokenToBuyAddress: string,
      poolId: string,
      buyAmount: string,
      slippage: number = 20,
      poolOn: string,
      src: string,
      feeTierUse : string
    ) => {
      if (slippage < MIN_SLIPPAGE || slippage > MAX_SLIPPAGE) {
        toast.error(
          `Slippage must be between ${MIN_SLIPPAGE}% and ${MAX_SLIPPAGE}%.`,
        );
        return;
      }

      if (!activeWallet || !authenticated) {
        toast.error('Please connect your wallet.');
        return;
      }

      if (!buyAmount || parseFloat(buyAmount) <= 0) {
        toast.error('Please enter a valid amount in the header.');
        return;
      }

      if (!ethers.isAddress(tokenToBuyAddress)) {
        toast.error('Invalid token address.');
        return;
      }

      setSwappingTokenId(poolOn);

      try {
        const eip1193Provider = await activeWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(eip1193Provider);
        const signer = await provider.getSigner();
        const userAddress = await signer.getAddress();

        const tokenIn = HYPE_TOKEN_ADDRESS;
        const tokenOut = tokenToBuyAddress;
        const amountInBigInt = ethers.parseUnits(buyAmount, 18);
        const deadline = Math.floor(Date.now() / 1000) + 20 * 60;

        const router =
          src === 'projectxv3'
            ? PROJECTX_SWAPX_ROUTER
            : src === 'funnelv3'
              ? FUNDEX_SWAPPER_ADDRESS
              : HYPERSWAP_SWAPX_ROUTER;
        const abi = SWAPX_ABI;

        const routerContract = new ethers.Contract(router, abi, signer);

        const paramsForQuote = {
          tokenIn,
          tokenOut,
          fee: Number(feeTierUse),
          recipient: userAddress,
          deadline,
          amountIn: amountInBigInt,
          amountOutMinimum: 0,
          sqrtPriceLimitX96: 0,
        };

        const quotedAmountOut = await routerContract.swapV3ExactIn.staticCall(
          paramsForQuote,
          { value: amountInBigInt },
        );

        const slippageAsBigInt = BigInt(Math.floor(slippage * 100));
        const ONE_HUNDRED_PERCENT = BigInt(10000);
        const amountOutMinimum =
          (quotedAmountOut * (ONE_HUNDRED_PERCENT - slippageAsBigInt)) /
          ONE_HUNDRED_PERCENT;

        const swapParams = {
          ...paramsForQuote,
          amountOutMinimum,
        };

        const txResponse = await routerContract.swapV3ExactIn(swapParams, {
          value: amountInBigInt,
        });
        await txResponse.wait();
        refetchHypeBalance();

        toast.success(
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm">
              Successfully bought token!
            </span>
            <div className="flex gap-1">
              <p className="text-sm font-medium">Tx:</p>
              <a
                href={`https://hyperevmscan.io/tx/${txResponse.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline cursor-pointer text-sm"
                onClick={(e) => e.stopPropagation()}
              >
                {txResponse.hash.substring(0, 6)}...
                {txResponse.hash.substring(txResponse.hash.length - 4)}
              </a>
            </div>
          </div>,
        );
        return true;
      } catch (err: any) {
        if (err.code === 'ACTION_REJECTED') {
          toast.error('Transaction rejected by user.');
        } else if (err.code === 'UNPREDICTABLE_GAS_LIMIT') {
          toast.error('Execution failed. Price may have changed too much.');
        } else {
          toast.error('Buy failed. Please try again.');
          console.error('Swap failed:', err);
        }
        return false;
      } finally {
        setSwappingTokenId(null);
      }
    },
    [activeWallet, authenticated],
  );

  return {
    handleSwap,
    swappingTokenId,
    isAnyTokenSwapping,
    setSwappingTokenId,
  };
};
