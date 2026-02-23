'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, Variants } from 'framer-motion';
import { formatTokenValue } from '@/utils/formatNumbers';
import { useFlywheelPoolContext } from '@/hooks/useFlywheelPoolContext';
import { useBurnFlywheel } from '@/hooks/useBurnFlywheel';
import { useHip1Flywheel } from '@/hooks/useHip1Flywheel';
import { FlywheelType } from '@/types/flywheel';
import { getLocalTokenIcon } from '@/utils/getLocalTokenIcon';
import { envoiClient } from '@/lib/apolloClient';
import * as htmlToImage from 'html-to-image';
import {
  GET_V3_POOL_DETAILS,
  GET_TOKENS_META_BY_IDS,
} from '@/app/graphql/queries';
import { DownloadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useParams } from 'next/navigation';

interface FlywheelShareModalProps {
  type: FlywheelType;
  open: boolean;
  onClose: () => void;
  imageUrl?: string;
  copyUrl?: string;
  amountUSD?: number;
  titleText?: string;
  labelText?: string;
}

export function FlywheelShareModal({
  type,
  open,
  onClose,
  imageUrl,
  copyUrl, // unused but preserved
  amountUSD,
  titleText,
  labelText,
}: FlywheelShareModalProps) {
  const modalVariants: Variants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { type: 'spring', damping: 25, stiffness: 300 },
    },
    exit: { opacity: 0, scale: 0.95, y: 10, transition: { duration: 0.2 } },
  };

  const ctx = useFlywheelPoolContext();

  // ----- HIP-1 allowlist override (READ PARAMS FIRST) -----
  const params = useParams();
  const targetTokenId =
    (params.tokenId as string) || (params.tokenAddress as string) || null;

  const FORCE_HIP1_TOKENS = new Set(
    [
      '0x111111a1a0667d36bd57c0a9f569b98057111111',
      '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
      '0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
      '0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
    ].map((s) => s.toLowerCase()),
  );
  const forceHip1 =
    !!targetTokenId && FORCE_HIP1_TOKENS.has(targetTokenId.toLowerCase());
  // --------------------------------------------------------

  const baseToken0 = ctx.tokens.token0?.toLowerCase();
  const baseToken1 = ctx.tokens.token1?.toLowerCase();
  const baseBurnToken = ctx.burnToken?.toLowerCase();
  const tokensForHip = [baseToken0, baseToken1].filter(Boolean) as string[];
  const tokensForBurn = baseBurnToken ? [baseBurnToken] : [];
  const poolIdForHooks = ctx.poolId ?? null;

  // Apply override to the computed type
  const activeType: FlywheelType = forceHip1
    ? 'hip1'
    : (ctx.flywheelType as FlywheelType) || type;

  const isBurn = activeType === 'burn';
  const isHip1 = activeType === 'hip1';

  // Data hooks for metrics
  const { totals: burnTotals, loading: burnLoading } = useBurnFlywheel({
    days: 30,
    tokenAddresses: tokensForBurn,
    poolId: poolIdForHooks,
  });
  const { totals: hipTotals, loading: hipLoading } = useHip1Flywheel({
    days: 30,
    targetUSD: 100000, // only to show a % in some contexts; not displayed here
    aggregateByTokenAddress: targetTokenId,
  });

  // Resolve display token symbol (and optional name) for the card
  const [displaySymbol, setDisplaySymbol] = useState<string>('TOKEN');
  const [displayName, setDisplayName] = useState<string | null>(null);

  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSymbol() {
      try {
        if (isBurn && baseBurnToken) {
          const res = await envoiClient.query({
            query: GET_TOKENS_META_BY_IDS,
            variables: { ids: [baseBurnToken] },
            fetchPolicy: 'network-only',
          });
          const t = res?.data?.tokens?.[0];
          if (!cancelled && t) {
            setDisplaySymbol(t.symbol || 'TOKEN');
            setDisplayName(t.name || null);
          }
          return;
        }
        if (poolIdForHooks) {
          const res = await envoiClient.query({
            query: GET_V3_POOL_DETAILS,
            variables: { poolId: poolIdForHooks },
            fetchPolicy: 'network-only',
          });
          const pool = res?.data?.pools?.[0];
          if (!cancelled && pool) {
            // Prefer non-stable symbol if present
            const s0 = pool?.token0?.symbol as string | undefined;
            const s1 = pool?.token1?.symbol as string | undefined;
            const stableSet = new Set([
              'USDC',
              'USDT',
              'DAI',
              'USDe',
              'USD₮0',
              'WETH',
              'ETH',
            ]);
            const pick = s0 && !stableSet.has(s0) ? s0 : s1 || s0 || 'TOKEN';
            setDisplaySymbol(pick);
            const namePick = pool?.token0?.name || pool?.token1?.name || null;
            setDisplayName(namePick);
          }
        }
      } catch {
        // swallow
      }
    }
    if (open) loadSymbol();
    return () => {
      cancelled = true;
    };
  }, [open, isBurn, baseBurnToken, poolIdForHooks]);

  // Compute metric value and label
  const metricUSD = useMemo(() => {
    if (typeof amountUSD === 'number') return amountUSD;
    if (isBurn) return burnTotals.totalBurnedUSDLastPeriod || 0;
    if (isHip1) return hipTotals.totalWarChestUSD || 0;
    return 0;
  }, [
    isBurn,
    isHip1,
    burnTotals.totalBurnedUSDLastPeriod,
    hipTotals.totalWarChestUSD,
    amountUSD,
  ]);

  const metricLabel =
    labelText ?? (isBurn ? 'Burned 🔥' : isHip1 ? 'War Chest' : 'Metric');

  const metricLabelNode = useMemo(() => {
    if (labelText) return <span>{labelText}</span>;

    if (isBurn) {
      return (
        <span className="inline-flex items-center gap-1">
          Burned <span>🔥</span>
        </span>
      );
    }

    if (isHip1) {
      return <span>War Chest</span>;
    }

    return <span>Metric</span>;
  }, [labelText, isBurn, isHip1, activeType]);

  const title = titleText ?? `The ${displaySymbol} Flywheel`;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (open) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, handleKeyDown]);

  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    try {
      setDownloading(true);
      const dataUrl = await htmlToImage.toJpeg(cardRef.current, {
        quality: 0.95,
        backgroundColor: '#000',
        pixelRatio: 2,
      });

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'flywheel.png';
      link.click();
      setDownloading(false);

      toast.success('Downloaded successfully!');
    } catch (err) {
      setDownloading(false);
      console.error('Download failed:', err);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/70 backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="bg-black text-white rounded-xl shadow-2xl border border-neutral-800 overflow-hidden"
            style={{ width: 394, height: 510 }}
          >
            <div className="flex justify-between items-center px-4 py-3 border-b border-neutral-800">
              <h2
                className="text-base font-semibold"
                style={{
                  background:
                    'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Share Flywheel
              </h2>
              <button
                onClick={onClose}
                className="text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="px-4 py-4 flex flex-col items-center">
              <div
                ref={cardRef}
                style={{
                  backgroundImage: 'url(/assets/images/shareFlywheelBg.svg)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  color: '#fff',
                }}
                className="relative w-[368px] h-[370px] rounded-lg overflow-hidden flex flex-col items-center justify-start [--tw-gradient-stops:none]"
              >
                <p className="mt-8 text-sm text-white">{title}</p>
                <div className="relative mt-3">
                  <div className="absolute inset-0 blur-2xl rounded-full bg-white/10 w-28 h-28 -z-10" />
                  <img
                    src={imageUrl || getLocalTokenIcon(displaySymbol)}
                    alt="Token"
                    className="w-28 h-28 mt-6 mb-3 rounded-full bg-white object-cover shadow-[0_0_60px_rgba(255,255,255,0.45)]"
                  />
                </div>
                <p className="mt-6 text-4xl font-bold">
                  ${formatTokenValue(metricUSD, '0', 2)}
                </p>
                <p className="mt-1 text-sm text-neutral-300">
                  {metricLabelNode}
                </p>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[344px] h-[40px] rounded-[12px] bg-[#00000066] border border-white/10 flex items-center justify-between px-4">
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/images/funnelLogo.svg"
                      alt="funnel"
                      className="h-5 w-auto"
                    />
                  </div>
                  <span className="text-xs text-neutral-300">
                    FUNNEL.MARKETS
                  </span>
                </div>
              </div>

              <div
                onClick={!downloading ? handleDownloadImage : undefined}
                className="mt-4 w-full flex items-center justify-center"
              >
                <button
                  disabled={downloading}
                  className={`flex items-center justify-center gap-2 rounded-md ${
                    downloading
                      ? 'bg-opacity-40 bg-[#1B1B1B] cursor-not-allowed text-neutral-500'
                      : 'bg-[#1B1B1B] hover:bg-[#2B2B2B] text-neutral-300'
                  }`}
                  style={{
                    width: 366,
                    height: 43,
                    border: '1px solid rgba(69, 69, 69, 0.5)',
                  }}
                >
                  <span className="text-sm">
                    {downloading ? 'DOWNLOADING…' : 'DOWNLOAD'}
                  </span>
                  <DownloadIcon
                    className={`w-4 h-4 ${downloading ? 'animate-pulse text-neutral-500' : ''}`}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
