import { SWAPX_ABI } from '@/constants/swapAbi';
import { SwapPageConstants, TOKABU_ADDRESS, WHYPE_ADDRESS } from '@/constants/swapPage';
import { approveWithFallback, fastGas, safeWait, updateLocalSwaps } from '@/helper/swapHelper';
import { ethers } from 'ethers';
import { useCallback, useState } from 'react';

export interface SwapTokenLike {
  address?: `0x${string}` | string | null;
  decimals?: number | null;
  symbol?: string;
}

export interface SorMethodParams {
  to: string;
  data: string;
  value?: string;
  deadline?: number;
}

export interface URPlanLike {
  pathHex: string;
  fees: number[];
  tokens: string[];
  minOut?: bigint;
}

type BuildURFn = (amountInWei: bigint) => Promise<URPlanLike | null>;
type QuoteURFn = (amountInWei: bigint) => Promise<{ built: URPlanLike; finalOut: bigint } | null>;

interface UseConfirmSwapParams {
  authenticated: boolean;
  login: () => Promise<void>;

  amountIn: string;
  amountOut: string;
  amountInUSD: number | null;

  tokenIn: SwapTokenLike;
  tokenOut: SwapTokenLike;
  feeTier: number | null;
  balInDec?: number | null;
  balOutDec?: number | null;

  isMaxIn: boolean;
  maxInWei: bigint | null;

  getProvider: () => Promise<ethers.BrowserProvider>;
  refreshBalances: () => void;

  sorMethodParams: SorMethodParams | null;
  urPlan: URPlanLike | null;

  buildURForWhypeTokabu: BuildURFn;
  quoteWhypeToTokabu: QuoteURFn;
  routerWETH: string | null;

  handleSwapUpdate: (status: string) => void;

  isLiquidSwapEnable: boolean;
  liquidSwapCalldata: string | null;
}

export function useConfirmSwap(params: UseConfirmSwapParams) {
  const [approving, setApproving] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [wrapping, setWrapping] = useState(false);
  const [unwrapping, setUnwrapping] = useState(false);

  const {
    HYPE_NATIVE_ID,
    QUOTER_ABI,
    QUOTER_V2,
    UNIVERSAL_ROUTER,
    UNIVERSAL_ROUTER_ABI,
    ERC20_ABI,
    FEE_TO,
    TOKABU_KHYPE_FEE,
    PERMIT2,
    WETH_ABI,
    AFFILIATE_FEE_BPS,
    PERMIT2_IFACE,
    USER_SLIPPAGE_BPS,
    SWAP_ROUTER,
    LIQUID_SWAP_ROUTER,
  } = SwapPageConstants;

  const MAX160 = (BigInt(1) << BigInt(160)) - BigInt(1);
  const EXP48 = (BigInt(1) << BigInt(48)) - BigInt(1);

  const ensurePermit2Ready = useCallback(
    async (token: string, need: bigint) => {
      const provider = await params.getProvider();
      const signer = await provider.getSigner();
      const owner = await signer.getAddress();
      const gas = await fastGas(provider);

      setApproving(true);
      try {
        await approveWithFallback(signer, token, PERMIT2, need);

        const p2 = new ethers.Contract(PERMIT2, PERMIT2_IFACE, signer);
        const info = await p2.allowance(owner, token, UNIVERSAL_ROUTER);
        if (info[0] < need) {
          const tx = await p2.approve(token, UNIVERSAL_ROUTER, MAX160, Number(EXP48), { ...gas });
          await tx.wait(1);
        }
      } finally {
        setApproving(false);
      }
    },
    [params.getProvider, PERMIT2, PERMIT2_IFACE, UNIVERSAL_ROUTER],
  );

  const confirmSwap = useCallback(async () => {
    const {
      authenticated,
      login,
      amountIn,
      amountOut,
      amountInUSD,
      tokenIn,
      tokenOut,
      feeTier,
      balInDec,
      balOutDec,
      isMaxIn,
      maxInWei,
      getProvider,
      refreshBalances,
      sorMethodParams,
      urPlan,
      buildURForWhypeTokabu,
      quoteWhypeToTokabu,
      routerWETH,
      handleSwapUpdate,
      isLiquidSwapEnable,
      liquidSwapCalldata,
    } = params;

    if (!authenticated) {
      await login();
      throw new Error('Wallet not connected');
    }

    if ((!amountIn && !isMaxIn) || !tokenIn.address || !tokenOut.address || (amountIn && Number(amountIn) <= 0)) {
      throw new Error('Please enter valid amounts.');
    }

    const provider = await getProvider();
    const signer = await provider.getSigner();
    const from = await signer.getAddress();

    const decIn = tokenIn.address === HYPE_NATIVE_ID ? 18 : (balInDec ?? tokenIn.decimals ?? 18);
    const amountInWei = isMaxIn && maxInWei != null ? maxInWei : ethers.parseUnits(amountIn || '0', decIn);
    if (amountInWei <= BigInt(0)) {
      throw new Error('Amount must be greater than 0');
    }

    if (isLiquidSwapEnable) {
      if (!liquidSwapCalldata) {
        throw new Error('No LiquidSwap route available');
      }

      setSwapping(true);
      try {
        const isNativeIn = tokenIn.address === HYPE_NATIVE_ID;

        const tx = await signer.sendTransaction({
          to: LIQUID_SWAP_ROUTER,
          data: liquidSwapCalldata as `0x${string}`,
          value: isNativeIn ? amountInWei : BigInt(0),
        });

        updateLocalSwaps(
          {
            hash: tx.hash,
            fromSymbol: tokenIn.symbol,
            toSymbol: tokenOut.symbol,
            fromAmount: amountIn,
            toAmount: amountOut,
            timestamp: Date.now(),
            sender: from,
            recipient: from,
            price: amountInUSD || 0,
          },
          'PENDING',
        );

        const rec = await safeWait(tx);

        if (rec) {
          if (rec.status === 0) {
            throw new Error('Transaction reverted on chain.');
          }

          // 4. Update UI on success
          updateLocalSwaps({ hash: tx.hash }, 'FULFILLED');
          handleSwapUpdate('FULFILLED');
          refreshBalances();
        } else {
          throw new Error('Transaction failed or timed out.');
        }
      } catch (e: any) {
        console.error('LiquidSwap execution failed:', e);

        throw e;
      } finally {
        setSwapping(false);
      }

      return;
    }

    const isNativeIn = tokenIn.address === HYPE_NATIVE_ID;
    const isNativeOut = tokenOut.address === HYPE_NATIVE_ID;
    const wethAddr = (routerWETH ?? WHYPE_ADDRESS) as string;
    const weth = new ethers.Contract(wethAddr, WETH_ABI, signer);

    const CMDv2 = {
      V3_SWAP_EXACT_IN: 0x00,
      V3_SWAP_EXACT_OUT: 0x01,
      PERMIT2_TRANSFER_FROM: 0x02,
      PAY_PORTION: 0x06,
      WRAP_ETH: 0x0b,
      UNWRAP_WETH: 0x0c,
      SWEEP: 0x04,
    } as const;

    // If SOR available, inject fee payment and proceed
    if (sorMethodParams?.to && sorMethodParams?.data) {
      if (isNativeIn) {
        setWrapping(true);
        try {
          const txW = await weth.deposit({ value: amountInWei });
          await txW.wait();
        } finally {
          setWrapping(false);
        }
      }

      const inAddr = isNativeIn ? WHYPE_ADDRESS : (tokenIn.address as string);
      await ensurePermit2Ready(inAddr, amountInWei);

      const preWethOut = isNativeOut ? await weth.balanceOf(from) : BigInt(0);

      // decode UR execute and inject PAY_PORTION (+ unwrap/sweep)
      const urIface = new ethers.Interface([
        'function execute(bytes,bytes[],uint256) payable',
        'function execute(bytes,bytes[]) payable',
      ]);

      let commandsHex: string;
      let inputsArr: string[];
      let deadlineBig: bigint | null = null;
      try {
        const d = urIface.decodeFunctionData('execute(bytes,bytes[],uint256)', sorMethodParams.data as `0x${string}`);
        commandsHex = d[0] as string;
        inputsArr = d[1] as string[];
        deadlineBig = d[2] as bigint;
      } catch {
        const d2 = urIface.decodeFunctionData('execute(bytes,bytes[])', sorMethodParams.data as `0x${string}`);
        commandsHex = d2[0] as string;
        inputsArr = d2[1] as string[];
        deadlineBig = null;
      }

      const cmdBytes = Array.from(ethers.getBytes(commandsHex));
      let v3Index = -1;
      for (let i = 0; i < cmdBytes.length; i++) {
        if ((cmdBytes[i] & 0x1f) === CMDv2.V3_SWAP_EXACT_IN) {
          v3Index = i;
          break;
        }
      }
      if (v3Index === -1) {
        setSwapping(true);
        try {
          const tx = await signer.sendTransaction({
            to: sorMethodParams.to,
            data: sorMethodParams.data,
            value: isNativeIn ? '0x0' : (sorMethodParams.value ?? '0x0'),
          });
          updateLocalSwaps(
            {
              hash: tx.hash,
              fromSymbol: tokenIn.symbol,
              toSymbol: tokenOut.symbol,
              fromAmount: amountIn,
              toAmount: amountOut,
              timestamp: Date.now(),
              sender: from,
              recipient: from,
              price: amountInUSD || 0,
            },
            'PENDING',
          );
          const rec = await safeWait(tx);
          if (rec) {
            updateLocalSwaps({ hash: tx.hash }, 'FULFILLED');
            handleSwapUpdate('FULFILLED');
          }
        } finally {
          setSwapping(false);
        }
        refreshBalances();
        return;
      }

      const v3Tuple = ['address', 'uint256', 'uint256', 'bytes', 'bool'] as const;
      const [, amtIn0, amtOutMin0, path0, payerIsUser0] =
        // @ts-ignore
        ethers.AbiCoder.defaultAbiCoder().decode(v3Tuple, inputsArr[v3Index] as `0x${string}`) as [
          string,
          bigint,
          bigint,
          string,
          boolean,
        ];

      const modifiedRecipient = UNIVERSAL_ROUTER;
      const v3InputModified = ethers.AbiCoder.defaultAbiCoder().encode(v3Tuple, [
        modifiedRecipient,
        amtIn0,
        amtOutMin0,
        path0,
        payerIsUser0,
      ]);

      const pathBytes = ethers.getBytes(path0);
      const outToken = ethers.hexlify(pathBytes.slice(-20));
      const outIsWHYPE =
        outToken.toLowerCase() === (WHYPE_ADDRESS as string).toLowerCase() ||
        outToken.toLowerCase() === (wethAddr as string).toLowerCase();

      const payPortionInput = ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'address', 'uint256'],
        [outIsWHYPE ? wethAddr : outToken, FEE_TO, AFFILIATE_FEE_BPS],
      );
      const unwrapInput = ethers.AbiCoder.defaultAbiCoder().encode(['address', 'uint256'], [from, 0]);
      const sweepErc20Input = ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'address', 'uint256'],
        [outToken, from, 0],
      );

      const newCmdBytes: number[] = [];
      const newInputs: string[] = [];
      for (let i = 0; i < cmdBytes.length; i++) {
        newCmdBytes.push(cmdBytes[i]);
        if (i === v3Index) newInputs.push(v3InputModified);
        else newInputs.push(inputsArr[i]);
      }
      newCmdBytes.push(CMDv2.PAY_PORTION);
      newInputs.push(payPortionInput);

      const wantsNativeOut = isNativeOut;
      const unwrapNeeded = wantsNativeOut && outIsWHYPE;
      if (unwrapNeeded) {
        newCmdBytes.push(CMDv2.UNWRAP_WETH);
        newInputs.push(unwrapInput);
      } else {
        newCmdBytes.push(CMDv2.SWEEP);
        newInputs.push(sweepErc20Input);
      }

      const newCommands = ethers.hexlify(Uint8Array.from(newCmdBytes));
      const newCalldata =
        deadlineBig !== null
          ? urIface.encodeFunctionData('execute(bytes,bytes[],uint256)', [newCommands, newInputs, deadlineBig])
          : urIface.encodeFunctionData('execute(bytes,bytes[])', [newCommands, newInputs]);

      setSwapping(true);
      try {
        const tx = await signer.sendTransaction({
          to: sorMethodParams.to,
          data: newCalldata,
          value: isNativeIn ? '0x0' : (sorMethodParams.value ?? '0x0'),
        });
        updateLocalSwaps(
          {
            hash: tx.hash,
            fromSymbol: tokenIn.symbol,
            toSymbol: tokenOut.symbol,
            fromAmount: amountIn,
            toAmount: amountOut,
            timestamp: Date.now(),
            sender: from,
            recipient: from,
            price: amountInUSD || 0,
          },
          'PENDING',
        );
        const rec = await safeWait(tx);
        if (rec) {
          updateLocalSwaps({ hash: tx.hash }, 'FULFILLED');
          handleSwapUpdate('FULFILLED');
        } else {
          updateLocalSwaps({ hash: tx.hash }, 'PENDING');
        }
      } finally {
        setSwapping(false);
      }

      if (isNativeOut) {
        const postWethOut: bigint = await weth.balanceOf(from);
        const gained = postWethOut - preWethOut;
        if (gained > BigInt(0)) {
          setUnwrapping(true);
          try {
            const txU = await weth.withdraw(gained);
            await txU.wait();
          } finally {
            setUnwrapping(false);
          }
        }
      }

      refreshBalances();
      return;
    }

    // Non-SOR paths
    const a = (tokenIn.address ?? '').toString().toLowerCase();
    const b = (tokenOut.address ?? '').toString().toLowerCase();
    const WHYPE = (WHYPE_ADDRESS as string).toLowerCase();
    const TOKABU = (TOKABU_ADDRESS as string).toLowerCase();
    const whypeToTokabu = a === WHYPE && b === TOKABU;

    if (whypeToTokabu) {
      const ur = new ethers.Contract(UNIVERSAL_ROUTER, UNIVERSAL_ROUTER_ABI, signer);

      const route = urPlan
        ? { pathHex: urPlan.pathHex, fees: urPlan.fees, tokens: urPlan.tokens }
        : await buildURForWhypeTokabu(amountInWei);
      if (!route) throw new Error('No route for UR fallback');

      let minOut = urPlan?.minOut ?? BigInt(0);
      if (minOut === BigInt(0)) {
        const q = await quoteWhypeToTokabu(amountInWei);
        if (q) minOut = (q.finalOut * BigInt(10_000 - USER_SLIPPAGE_BPS)) / BigInt(10_000);
      }

      if (isNativeIn) {
        setWrapping(true);
        try {
          const txW = await weth.deposit({ value: amountInWei });
          await txW.wait();
        } finally {
          setWrapping(false);
        }
      }

      await ensurePermit2Ready(WHYPE_ADDRESS, amountInWei);

      const preWethOut = isNativeOut ? await weth.balanceOf(from) : BigInt(0);

      const deadline = Math.floor(Date.now() / 1000) + 600;
      const v3Input = ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'uint256', 'uint256', 'bytes', 'bool'],
        [from, amountInWei, minOut, route.pathHex, true],
      );
      const payPortionInput = ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'address', 'uint256'],
        [WHYPE_ADDRESS, FEE_TO, AFFILIATE_FEE_BPS],
      );
      const commandsHex = ethers.hexlify(new Uint8Array([CMDv2.V3_SWAP_EXACT_IN, CMDv2.PAY_PORTION]));
      const inputs = [v3Input, payPortionInput];

      setSwapping(true);
      try {
        const tx = await ur.execute(commandsHex, inputs, deadline, { value: 0 });
        updateLocalSwaps(
          {
            hash: tx.hash,
            fromSymbol: tokenIn.symbol,
            toSymbol: tokenOut.symbol,
            fromAmount: amountIn,
            toAmount: amountOut,
            timestamp: Date.now(),
            sender: from,
            recipient: from,
            price: amountInUSD || 0,
          },
          'PENDING',
        );
        const rec = await safeWait(tx);
        if (rec) {
          updateLocalSwaps({ hash: tx.hash }, 'FULFILLED');
          handleSwapUpdate('FULFILLED');
        } else {
          updateLocalSwaps({ hash: tx.hash }, 'PENDING');
        }
      } finally {
        setSwapping(false);
      }

      if (isNativeOut) {
        const postWethOut: bigint = await weth.balanceOf(from);
        const gained = postWethOut - preWethOut;
        if (gained > BigInt(0)) {
          const txU = await weth.withdraw(gained);
          await txU.wait();
        }
      }

      refreshBalances();
      return;
    }

    // Direct router path
    const isNativeOut_local = tokenOut.address === HYPE_NATIVE_ID;
    const decOut = isNativeOut_local ? 18 : (balOutDec ?? tokenOut.decimals ?? 18);
    const effIn = isNativeIn ? WHYPE_ADDRESS : (tokenIn.address as string);
    const effOut = isNativeOut_local ? WHYPE_ADDRESS : (tokenOut.address as string);

    const quoter = new ethers.Contract(QUOTER_V2, QUOTER_ABI, provider);
    const feeT = feeTier ?? 3000;
    const [outWeiNow] = await quoter.quoteExactInputSingle.staticCall({
      tokenIn: effIn,
      tokenOut: effOut,
      amountIn: amountInWei,
      fee: feeT,
      sqrtPriceLimitX96: BigInt(0),
    });
    if (outWeiNow <= BigInt(0)) throw new Error('Pool has no liquidity for this route');
    const minOut = (outWeiNow * BigInt(9995)) / BigInt(10000);

    if (isNativeIn) {
      setWrapping(true);
      try {
        const txW = await weth.deposit({ value: amountInWei });
        await txW.wait();
      } finally {
        setWrapping(false);
      }
    }

    const router = new ethers.Contract(SWAP_ROUTER, SWAPX_ABI, signer);
    const ercIn = new ethers.Contract(effIn, ERC20_ABI, signer);
    const cur: bigint = await ercIn.allowance(from, SWAP_ROUTER);
    if (cur < amountInWei) {
      setApproving(true);
      try {
        const txA = await ercIn.approve(SWAP_ROUTER, ethers.MaxUint256);
        await txA.wait();
      } finally {
        setApproving(false);
      }
    }

    const preWethOut = isNativeOut_local ? await weth.balanceOf(from) : BigInt(0);
    setSwapping(true);
    try {
      const paramsCall = {
        tokenIn: effIn,
        tokenOut: effOut,
        fee: feeT,
        recipient: from,
        deadline: Math.floor(Date.now() / 1000) + 600,
        amountIn: amountInWei,
        amountOutMinimum: minOut,
        sqrtPriceLimitX96: BigInt(0),
      };
      const tx = await router.swapV3ExactIn(paramsCall, {});
      updateLocalSwaps(
        {
          hash: tx.hash,
          fromSymbol: tokenIn.symbol,
          toSymbol: tokenOut.symbol,
          fromAmount: amountIn,
          toAmount: amountOut,
          timestamp: Date.now(),
          sender: from,
          recipient: from,
          price: amountInUSD || 0,
        },
        'PENDING',
      );
      const rec = await safeWait(tx);
      if (rec) {
        updateLocalSwaps({ hash: tx.hash }, 'FULFILLED');
        handleSwapUpdate('FULFILLED');
      } else {
        updateLocalSwaps({ hash: tx.hash }, 'PENDING');
      }
    } finally {
      setSwapping(false);
    }

    if (isNativeOut_local) {
      const postWethOut: bigint = await weth.balanceOf(from);
      const gained = postWethOut - preWethOut;
      if (gained > BigInt(0)) {
        const txU = await weth.withdraw(gained);
        await txU.wait();
      }
    }

    refreshBalances();
  }, [
    params,
    ensurePermit2Ready,
    HYPE_NATIVE_ID,
    QUOTER_ABI,
    QUOTER_V2,
    UNIVERSAL_ROUTER,
    UNIVERSAL_ROUTER_ABI,
    ERC20_ABI,
    FEE_TO,
    PERMIT2,
    WETH_ABI,
    AFFILIATE_FEE_BPS,
    SWAP_ROUTER,
    LIQUID_SWAP_ROUTER,
    USER_SLIPPAGE_BPS,
  ]);

  return {
    confirmSwap,
    ensurePermit2Ready,
    approving,
    swapping,
    wrapping,
    unwrapping,
  } as const;
}
