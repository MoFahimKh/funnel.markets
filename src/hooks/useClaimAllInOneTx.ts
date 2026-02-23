'use client';

import { useCallback, useState } from 'react';
import { ethers } from 'ethers';
import { toast } from 'sonner';
import { POSITION_MANAGER, POSITION_MANAGER_NEW } from '@/constants/addLp';

const PM_ERC721_ABI = [
  'function isApprovedForAll(address owner,address operator) view returns (bool)',
  'function setApprovalForAll(address operator,bool approved)',
];

const MULTICALL3_ADDRESS =
  '0xcA11bde05977b3631167028862bE2a173976CA11' as const;

const MULTICALL3_ABI = [
  'function aggregate3(tuple(address target,bool allowFailure,bytes callData)[] calls) payable returns (tuple(bool success,bytes returnData)[] returnData)',
] as const;

const MAX_UINT128 = (BigInt(1) << BigInt(128)) - BigInt(1);

export function useClaimAllOneTx({
  authenticated,
  owner,
  positions,
  claimableIds,
  refetchPositionsA,
  refetchPositionsB,
  getBrowserProvider,
  setFeesMap,
}: {
  authenticated: boolean;
  owner: string | null;
  positions: any[];
  claimableIds: string[];
  refetchPositionsA?: () => Promise<any>;
  refetchPositionsB?: () => Promise<any>;
  getBrowserProvider: () => Promise<ethers.BrowserProvider>;
  setFeesMap: (v: {}) => void;
}) {
  const [claiming, setClaiming] = useState(false);

  const handleClaimAllOneTx = useCallback(async () => {
    try {
      if (!authenticated || !owner) return toast.error('Connect your wallet.');
      if (!positions.length) return toast.message('No positions found.');
      setClaiming(true);

      const provider = await getBrowserProvider();
      const signer = await provider.getSigner();
      const you = await signer.getAddress();

      const pmIface = new ethers.Interface([
        'function collect((uint256 tokenId,address recipient,uint128 amount0Max,uint128 amount1Max)) returns (uint256 amount0, uint256 amount1)',
        'function multicall(bytes[] data) payable returns (bytes[] results)',
      ]);

      const encodeCollect = (tokenId: bigint) =>
        pmIface.encodeFunctionData('collect', [
          {
            tokenId,
            recipient: owner,
            amount0Max: MAX_UINT128,
            amount1Max: MAX_UINT128,
          },
        ]);

      const target = positions.filter((p) => claimableIds.includes(p.id));

      if (!target.length) {
        toast.message('No fees to claim.');
        return;
      }

      const innerMain: string[] = [];
      const innerNew: string[] = [];
      for (const p of target) {
        (p.src === 'new' ? innerNew : innerMain).push(
          encodeCollect(BigInt(p.id)),
        );
      }

      const needsMain = innerMain.length > 0;
      const needsNew = innerNew.length > 0;

      const pmMainRO = new ethers.Contract(
        POSITION_MANAGER,
        PM_ERC721_ABI,
        provider,
      );
      const pmNewRO = new ethers.Contract(
        POSITION_MANAGER_NEW,
        PM_ERC721_ABI,
        provider,
      );
      const [okMain, okNew] = await Promise.all([
        needsMain
          ? pmMainRO.isApprovedForAll(you, MULTICALL3_ADDRESS)
          : Promise.resolve(true),
        needsNew
          ? pmNewRO.isApprovedForAll(you, MULTICALL3_ADDRESS)
          : Promise.resolve(true),
      ]);
      if ((!okMain && needsMain) || (!okNew && needsNew)) {
        const pmMain = new ethers.Contract(
          POSITION_MANAGER,
          PM_ERC721_ABI,
          signer,
        );
        const pmNew = new ethers.Contract(
          POSITION_MANAGER_NEW,
          PM_ERC721_ABI,
          signer,
        );
        if (!okMain && needsMain) {
          const tx = await pmMain.setApprovalForAll(MULTICALL3_ADDRESS, true);
          toast.message('Approving Multicall3 on PositionManager…');
          await tx.wait();
        }
        if (!okNew && needsNew) {
          const tx2 = await pmNew.setApprovalForAll(MULTICALL3_ADDRESS, true);
          toast.message('Approving Multicall3 on PositionManagerNew…');
          await tx2.wait();
        }
      }

      const multicall = new ethers.Contract(
        MULTICALL3_ADDRESS,
        MULTICALL3_ABI,
        signer,
      );
      const latest = await provider.getBlock('latest');
      //@ts-expect-error : ignore
      const blockCap = latest?.gasLimit ?? 30_000_000n;
      const safeCap = (blockCap * BigInt(90)) / BigInt(100);

      const buildOuter = (pmAddr: string, inner: string[]) =>
        pmIface.encodeFunctionData('multicall', [inner]);

      async function probePerCollect(
        pmAddr: string,
        sampleSize: number,
        inner: string[],
      ) {
        if (!inner.length) return { per: BigInt(0), base: BigInt(0) };
        const k = Math.min(sampleSize, inner.length);
        const outer = buildOuter(pmAddr, inner.slice(0, k));
        try {
          //@ts-expect-error : ignore
          const est = await multicall.estimateGas.aggregate3([
            { target: pmAddr, allowFailure: true, callData: outer },
          ]);

          const per = est / BigInt(k || 1);
          //@ts-expect-error : ignore
          const base = 50_000n;
          return { per, base };
        } catch {
          //@ts-expect-error : ignore
          return { per: 180_000n, base: 60_000n };
        }
      }

      const [probeMain, probeNew] = await Promise.all([
        needsMain
          ? probePerCollect(POSITION_MANAGER, 2, innerMain)
          : Promise.resolve({ per: BigInt(0), base: BigInt(0) }),
        needsNew
          ? probePerCollect(POSITION_MANAGER_NEW, 2, innerNew)
          : Promise.resolve({ per: BigInt(0), base: BigInt(0) }),
      ]);

      function maxChunk(per: bigint, base: bigint) {
        //@ts-expect-error : ignore
        if (per === 0n) return 0;
        //@ts-expect-error : ignore
        if (safeCap <= base + 120_000n) return 1;
        const room = safeCap - base;
        const m = room / per;
        //@ts-expect-error : ignore
        return Number(m > 0n ? m : 1n);
      }

      let sizeMain = needsMain
        ? Math.max(1, maxChunk(probeMain.per, probeMain.base))
        : 0;
      let sizeNew = needsNew
        ? Math.max(1, maxChunk(probeNew.per, probeNew.base))
        : 0;

      async function fitsBoth(allMain: string[], allNew: string[]) {
        const calls = [];
        if (allMain.length)
          calls.push({
            target: POSITION_MANAGER,
            allowFailure: true,
            callData: buildOuter(POSITION_MANAGER, allMain),
          });
        if (allNew.length)
          calls.push({
            target: POSITION_MANAGER_NEW,
            allowFailure: true,
            callData: buildOuter(POSITION_MANAGER_NEW, allNew),
          });
        //@ts-expect-error : ignore
        if (!calls.length) return { ok: true, gas: 0n };
        try {
          //@ts-expect-error : ignore
          let g = await multicall.estimateGas.aggregate3(calls);
          //@ts-expect-error : ignore
          g = (g * 120n) / 100n;
          return { ok: g <= safeCap, gas: g };
        } catch {
          const totalEst =
            probeMain.base +
            probeMain.per * BigInt(allMain.length || 0) +
            (probeNew.base + probeNew.per * BigInt(allNew.length || 0));
          return { ok: totalEst <= safeCap, gas: totalEst };
        }
      }

      const singleTry = await fitsBoth(innerMain, innerNew);
      if (singleTry.ok) {
        toast.message(`Submitting collects…`);
        const calls = [];
        if (innerMain.length)
          calls.push({
            target: POSITION_MANAGER,
            allowFailure: true,
            callData: buildOuter(POSITION_MANAGER, innerMain),
          });
        if (innerNew.length)
          calls.push({
            target: POSITION_MANAGER_NEW,
            allowFailure: true,
            callData: buildOuter(POSITION_MANAGER_NEW, innerNew),
          });
        // pass gasLimit only if we have a safe estimate
        const tx = await multicall.aggregate3(calls, {
          gasLimit: singleTry.gas > 0 ? singleTry.gas : undefined,
        });
        await tx.wait();
        toast.success('Claimed fees');
        await Promise.allSettled([
          refetchPositionsA?.(),
          refetchPositionsB?.(),
        ]);
        setFeesMap({});
        return;
      }

      const chunk = <T>(arr: T[], n: number) => {
        const out: T[][] = [];
        for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
        return out;
      };

      async function sendBatches(mainArr: string[], newArr: string[]) {
        async function shrinkUntilFits(
          arr: string[],
          per: bigint,
          base: bigint,
          startSize: number,
        ) {
          if (!arr.length) return [[]] as string[][];
          let lo = 1,
            hi = Math.max(1, startSize);
          let best: string[][] | null = null;

          const batchFits = async (batches: string[][]) => {
            for (const b of batches) {
              const calls = [
                {
                  target: POSITION_MANAGER,
                  allowFailure: true,
                  callData: buildOuter(POSITION_MANAGER, b),
                },
              ];
              try {
                //@ts-expect-error : ignore
                let g = await multicall.estimateGas.aggregate3(calls);
                //@ts-expect-error : ignore
                g = (g * 120n) / 100n;
                if (g > safeCap) return false;
              } catch {
                const est = base + per * BigInt(b.length);
                if (est > safeCap) return false;
              }
            }
            return true;
          };

          while (lo <= hi) {
            const mid = Math.floor((lo + hi) / 2);
            const batches = chunk(arr, mid);
            if (await batchFits(batches)) {
              best = batches;
              lo = mid + 1;
            } else {
              hi = mid - 1;
            }
          }
          return best || chunk(arr, Math.max(1, Math.floor(startSize / 2)));
        }

        const mainBatches = needsMain
          ? await shrinkUntilFits(
              mainArr,
              probeMain.per,
              probeMain.base,
              sizeMain,
            )
          : [];
        const newBatches = needsNew
          ? await shrinkUntilFits(newArr, probeNew.per, probeNew.base, sizeNew)
          : [];

        const N = Math.max(mainBatches.length || 0, newBatches.length || 0);
        for (let i = 0; i < N; i++) {
          const calls: {
            target: string;
            allowFailure: boolean;
            callData: string;
          }[] = [];
          const m = mainBatches[i];
          if (m?.length)
            calls.push({
              target: POSITION_MANAGER,
              allowFailure: true,
              callData: buildOuter(POSITION_MANAGER, m),
            });
          const n = newBatches[i];
          if (n?.length)
            calls.push({
              target: POSITION_MANAGER_NEW,
              allowFailure: true,
              callData: buildOuter(POSITION_MANAGER_NEW, n),
            });

          // estimate per-batch and clamp
          let g: bigint | undefined = undefined;
          try {
            //@ts-expect-error : ignore
            g = await multicall.estimateGas.aggregate3(calls);
            //@ts-expect-error : ignore
            g = (g * 120n) / 100n;
            if (g > safeCap) g = undefined; // let the node pick if close
          } catch {
            /* omit gasLimit */
          }
          const tx = await multicall.aggregate3(calls, { gasLimit: g });
          await tx.wait();
        }
      }

      toast.warning(`All-in-one exceeds block cap. Auto-batching to fit…`);
      await sendBatches(innerMain, innerNew);

      toast.success('Claimed fees');
      await Promise.allSettled([refetchPositionsA?.(), refetchPositionsB?.()]);
      setFeesMap({});
    } catch (e: any) {
      toast.error(e?.shortMessage || e?.message || 'Claim failed.');
    } finally {
      setClaiming(false);
    }
  }, [
    authenticated,
    owner,
    positions,
    claimableIds,
    getBrowserProvider,
    refetchPositionsA,
    refetchPositionsB,
    setFeesMap,
  ]);

  return { handleClaimAllOneTx, claiming };
}
