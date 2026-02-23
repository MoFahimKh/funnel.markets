import { GET_TOKEN_STATS } from '@/app/graphql/queries';
import { ComponentLoader } from '@/components/common/loader.component';
import { useBurnFlywheel } from '@/hooks/useBurnFlywheel';
import { useFlywheelPoolContext } from '@/hooks/useFlywheelPoolContext';
import { useHip1Flywheel } from '@/hooks/useHip1Flywheel';
import { hyperSwapV3ClientNew } from '@/lib/apolloClient';
import { FlywheelType } from '@/types/flywheel';
import { formatPercentTight, formatTokenValue } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { Expand, Share } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { TooltipPortal } from '../common/navigations/newTooltip.component';
import FlywheelChart from './FlywheelChart.component';
import { FlywheelShareModal } from './flywheelShareModal.component';
import FlywheelZoomModal from './flywheelZoomModal.component';

const Flywheel: React.FC<{ type: FlywheelType }> = ({ type }) => {
  const DAYS = 90;
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const ctx = useFlywheelPoolContext();
  const params = useParams();
  const targetTokenId = (params.tokenId as string) || (params.tokenAddress as string) || null;

  const baseToken0 = ctx.tokens.token0?.toLowerCase();
  const baseToken1 = ctx.tokens.token1?.toLowerCase();
  const baseBurnToken = ctx.burnToken?.toLowerCase();

  const baseHipTokens = [baseToken0, baseToken1].filter(Boolean) as string[];
  const baseBurnTokens = baseBurnToken ? [baseBurnToken] : [];

  const searchParams = useSearchParams();

  const poolSource = searchParams.get('src')?.toLowerCase();

  const FORCE_HIP1_TOKENS = new Set(
    [
      '0xa35a81d33ebab7bf34833a206b87a46f543f9f7a',
      '0xf2e6a23b1aa09565fdb3a77af7772709de3f4f95',
      '0x3fa145cad2c8108a68cfc803a8e1ae246c36df3e',
      '0x5875fc0D25A48C17da1147dd1f432c6B54FB7E67',
    ].map((s) => s.toLowerCase()),
  );

  const SUPPORT_TOKEN_IDS = new Set(
    [
      '0xfD739d4e423301CE9385c1fb8850539D657C296D',
      '0x111111a1a0667d36bD57c0A9f569b98057111111',
      '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
      '0xdAbB040c428436d41CECd0Fb06bCFDBAaD3a9AA8',
      '0x33Af3c2540Ba72054e044EFe504867B39aE421f5',
      '0x27eC642013bcB3D80CA3706599D3cdA04F6f4452',
      '0x068f321Fa8Fb9f0D135f290Ef6a3e2813e1c8A29',
      '0x9BA2EDc44E0A4632EB4723E81d4142353e1bB160',
      '0x9FDBdA0A5e284c32744D2f17Ee5c74B284993463',
      '0xfDD22Ce6D1F66bc0Ec89b20BF16CcB6670F55A5a',
    ].map((s) => s.toLowerCase()),
  );

  const forceHip1 =
    !!targetTokenId && FORCE_HIP1_TOKENS.has(targetTokenId.toLowerCase()) && poolSource?.includes('funnel');

  const poolIdForHooks = ctx.poolId ?? null;
  const activeType: FlywheelType = forceHip1 ? 'hip1' : (ctx.flywheelType as FlywheelType) || type;
  const isBurn = activeType === 'burn';
  const isHip1 = activeType === 'hip1';
  const isCreator = activeType === 'creator';
  const isHipLike = isHip1 || isCreator;

  const tokensForBurn = baseBurnTokens;

  const tokensForHip = baseHipTokens;

  const headerTitle =
    activeType === 'burn' ? 'Burn Flywheel' : activeType === 'hip1' ? 'Listing Flywheel' : 'Creator Flywheel';

  const tooltipTitle =
    activeType === 'burn'
      ? 'A share of fees is used to systematically buy back and burn tokens. This reduces circulating supply over time, channeling trading activity into long-term value for holders.'
      : activeType === 'hip1'
        ? '100% of all trading fees are redirected toward the token’s HIP-1 Listing. LPs forgo standard fees in exchange for a perpetual share of HyperCore spot fees post-listing.'
        : '100% of protocol fees from this pool (16% of every swap’s fee) is used to systematically buy back and burn tokens. This reduces circulating supply over time, channeling trading activity into long-term value for holders.';

  type SpotDeployStateResponse = {
    gasAuction: {
      startTimeSeconds: number;
      durationSeconds: number;
      startGas: string | null;
      currentGas: string | null;
      endGas: string | null;
    };
  };

  async function fetchHipTargetHype(): Promise<number> {
    const ZERO = '0x0000000000000000000000000000000000000000';
    const resp = await fetch('https://api.hyperliquid.xyz/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'spotDeployState', user: ZERO }),
    });
    if (!resp.ok) throw new Error(`spotDeployState HTTP ${resp.status}`);
    const json: SpotDeployStateResponse = await resp.json();

    const toNum = (v: string | null) => (v == null ? null : Number(v));
    const current = toNum(json?.gasAuction?.currentGas);
    const end = toNum(json?.gasAuction?.endGas);

    if (current !== null && Number.isFinite(current)) return current;
    if (end !== null && Number.isFinite(end)) return end * 2;
    return 0;
  }

  const [targetHype, setTargetHype] = useState<number>(0);

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const hype = await fetchHipTargetHype();
        if (!cancel) setTargetHype(hype);
      } catch {
        if (!cancel) setTargetHype(0);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const { data: hypePriceData } = useQuery(GET_TOKEN_STATS, {
    client: hyperSwapV3ClientNew,
  });

  const hypeClosePrice = useMemo(
    () => parseFloat(hypePriceData?.bundles?.[0]?.ethPriceUSD ?? '0') || 0,
    [hypePriceData],
  );

  const hasTarget = targetHype > 0 && hypeClosePrice > 0;

  const targetUSD = useMemo(() => {
    return hasTarget ? targetHype * hypeClosePrice : 0;
  }, [hasTarget, targetHype, hypeClosePrice]);

  const {
    chart: burnChart,
    loading: burnLoading,
    error: burnError,
    totals: burnTotals,
    refetch: burnRefetch,
  } = useBurnFlywheel({
    days: DAYS,
    tokenAddresses: tokensForBurn,
    poolId: poolIdForHooks,
  });

  const {
    chart: hipChart,
    loading: hipLoading,
    error: hipError,
    totals: hipTotals,
    refetch: hipRefetch,
  } = useHip1Flywheel({
    days: 90,
    targetUSD: targetUSD,
    aggregateByTokenAddress: targetTokenId,
  });

  const loading = isBurn ? burnLoading : hipLoading;
  const error = isBurn ? burnError : hipError;
  const refetch = isBurn ? burnRefetch : hipRefetch;
  const chart = isBurn ? burnChart : hipChart;

  const hipZeroSeries = useMemo(() => {
    const now = new Date();
    const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const arr: { time: string; value: number; fees: number }[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const t = new Date(todayUTC - i * 86400000);
      const isoDay = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())).toISOString().slice(0, 10);
      arr.push({ time: isoDay, value: 0, fees: 0 });
    }
    return arr;
  }, [DAYS]);

  const isLoading = ctx.loading || loading;
  const combinedError = error || ctx.error;

  const hasPoolId = forceHip1 ? true : Boolean(poolIdForHooks);
  const hasExpectedTokens = isBurn
    ? tokensForBurn.length > 0
    : isHipLike
      ? forceHip1
        ? true
        : tokensForHip.length > 0
      : tokensForHip.length > 0;
  const needsChartData = isBurn;
  const hasChartData = needsChartData ? Array.isArray(chart) && chart.length > 0 : true;
  const shouldShowInactive =
    !isLoading &&
    !combinedError &&
    (!hasPoolId || !hasExpectedTokens || activeType === null || (isBurn && !hasChartData));

  const burnedUsdDisplay = useMemo(() => {
    const v = burnTotals.totalBurnedUSDLastPeriod || 0;
    return `$${formatTokenValue(v, '0', 2)}`;
  }, [burnTotals.totalBurnedUSDLastPeriod]);

  const supplyPctDisplay = useMemo(() => {
    const vals = Object.values(burnTotals.supplyPercentByToken);
    if (!vals.length) return '—';
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return formatPercentTight(avg, 2, 0.01);
  }, [burnTotals.supplyPercentByToken]);

  const hipWarChestDisplay = useMemo(() => {
    const v = hipTotals.totalWarChestUSD || 0;
    return `$${formatTokenValue(v, '0', 2)}`;
  }, [hipTotals.totalWarChestUSD]);

  const hipProgressDisplay = useMemo(() => {
    const p = hasTarget ? hipTotals.progressPercent || 0 : 0;
    return `${formatTokenValue(p, '0', 2)}%`;
  }, [hasTarget, hipTotals.progressPercent]);

  const shouldShowSupport = shouldShowInactive && !!targetTokenId && SUPPORT_TOKEN_IDS.has(targetTokenId.toLowerCase());

  if (isLoading) {
    return (
      <div className="relative flex aspect-[245/199] h-[250px] w-full max-w-md flex-col items-center justify-center overflow-hidden bg-black">
        <ComponentLoader
          width={100}
          height={100}
        />
      </div>
    );
  }

  if (combinedError) {
    const handleRetry = () => {
      if (ctx.error) {
        router.refresh();
        return;
      }
      refetch();
    };

    return (
      <div className="relative flex h-full min-h-[280px] w-full max-w-md flex-col overflow-hidden border border-neutral-900 bg-black">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-red-500 sm:text-sm">
            Error Occurred
            <motion.img
              src="/assets/icons/trending/error.svg"
              alt="error"
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
          </div>
          <div className="flex items-center gap-2.5 pr-1 text-white/40">
            <motion.img
              src="/assets/icons/trending/zoom.svg"
              alt="zoom"
              className="h-4 w-4 sm:h-4.5 sm:w-4.5"
            />
            <motion.img
              src="/assets/icons/trending/rightArrow.svg"
              alt="share"
              className="h-6 w-6 sm:h-7 sm:w-7"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-4 py-5 text-center text-white sm:px-6 sm:py-7">
          <motion.img
            src="/assets/icons/trending/error.svg"
            alt="error icon"
            className="h-6 w-6 shrink-0 sm:h-6 sm:w-6"
          />

          <div className="flex flex-col gap-2">
            <p className="max-w-[220px] text-[14px] leading-5 font-medium sm:max-w-[260px] sm:text-[18px] sm:leading-6">
              Something went wrong while loading the flywheel.
            </p>
            <p className="max-w-[260px] text-xs break-words text-white/50 sm:text-sm">{combinedError}</p>
          </div>

          <button
            type="button"
            onClick={handleRetry}
            className="h-[36px] w-full max-w-[220px] rounded-sm border border-white/30 bg-white text-[11.5px] leading-[1] font-bold text-black capitalize shadow-[0_10px_20px_rgba(0,0,0,0.32)] transition-colors hover:bg-neutral-100 sm:h-[39px] sm:max-w-[237px] sm:text-[12.35px]">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (shouldShowSupport) {
    return (
      <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden border border-neutral-900 bg-black">
        <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFEE00] sm:text-sm">Support Pools</div>
        </div>

        <div className="-mt-4 flex flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-4 py-5 text-center text-white sm:px-6 sm:py-7">
          <motion.img
            src="/assets/icons/pools/support.svg"
            alt="support"
            className="h-10 w-10 shrink-0 sm:h-12 sm:w-12"
          />
          <p className="max-w-[200px] text-[15px] leading-5 font-medium sm:max-w-[230px] sm:text-[17px] sm:leading-6">
            For tokens requiring deep, efficient liquidity, we give back 100% of trading fees to the LPs
          </p>
        </div>
      </div>
    );
  }

  if (shouldShowInactive) {
    const handleCreatePool = () => {
      router.push('/pools/new');
    };

    return (
      <div className="invisible-scroll relative flex h-full w-full max-w-md flex-col overflow-hidden border border-neutral-900 bg-black">
        <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-red-500 sm:text-sm">Flywheel Inactive</div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-4 py-5 text-center text-white sm:px-6 sm:py-3">
          <motion.img
            src="/assets/icons/trending/flywheelInactive.svg"
            alt="inactive"
            className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
          />

          <p className="max-w-[200px] text-[15px] leading-5 font-medium sm:max-w-[230px] sm:text-[18px] sm:leading-6">
            Create pool on <br />
            Funnel to begin your <br />
            <span className="inline-flex items-center justify-center gap-1">flywheel</span>
          </p>

          <button
            type="button"
            onClick={handleCreatePool}
            className="h-[20px] w-full max-w-[237px] shrink-0 rounded-sm border border-white/30 bg-white text-[11.5px] leading-[1] font-bold text-black uppercase shadow-[0_10px_20px_rgba(0,0,0,0.32)] transition-colors hover:bg-neutral-100 sm:h-[30px] sm:max-w-[237px] sm:text-[12.35px]">
            Create Pool
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-[245/199] h-full w-full max-w-md overflow-hidden bg-black">
      <div className="mb-3 flex w-full items-center justify-between border-b border-neutral-800 p-2 pb-1 font-bold">
        <div
          className="flex items-center gap-2"
          style={{
            background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          {headerTitle}
          <TooltipPortal
            placement="top"
            text={tooltipTitle}
            link="https://docs.funnel.markets/about-funnel/for-tokens/support-pools"
            linkText="Learn more">
            <motion.img
              src="/assets/icons/trending/error.svg"
              alt="error"
              className="h-4 w-4 cursor-pointer"
            />
          </TooltipPortal>
        </div>
        <div className="mb-[1px] flex items-center gap-2 pr-3">
          <button
            onClick={() => setModalOpen(true)}
            className="flex h-6.5 w-6.5 items-center justify-center rounded-md bg-white/20 transition hover:bg-white/10">
            <Expand
              color="white"
              fill="transparent"
              size={13}
            />
          </button>

          <button
            onClick={() => setShareOpen(true)}
            className="flex h-6.5 w-6.5 items-center justify-center rounded-md bg-white/20 transition hover:bg-white/10">
            <Share
              color="white"
              fill="transparent"
              size={13}
            />
          </button>

          <FlywheelShareModal
            type={activeType}
            open={shareOpen}
            onClose={() => setShareOpen(false)}
          />
        </div>
      </div>

      {isHip1 &&
        (() => {
          const rawPct = Math.min(100, Math.max(0, hipTotals.progressPercent || 0));

          const pctLabel =
            rawPct <= 0
              ? '0.00%'
              : rawPct < 0.1
                ? '<0.10%'
                : rawPct < 1
                  ? `${Number(rawPct.toFixed(2))}%`
                  : rawPct < 10
                    ? `${Number(rawPct.toFixed(1))}%`
                    : `${Math.round(rawPct)}%`;

          const LOW_PCT_THRESHOLD = 2;
          const NUB_PX = 4;
          const isZero = rawPct <= 0;
          const isLow = !isZero && rawPct < LOW_PCT_THRESHOLD;

          return (
            <div className="relative mt-[-7px] mb-2 w-full px-2">
              <div className="relative h-[20px] w-full overflow-visible bg-[#242424]">
                {isZero && (
                  <div className="absolute inset-y-0 left-1 flex items-center">
                    <img
                      src="/assets/icons/tokens/hype.svg"
                      alt="HYPE"
                      className="h-3.5 w-3.5"
                    />
                    <span className="ml-1 text-[11px] leading-none font-semibold text-white">0.00%</span>
                  </div>
                )}

                {isLow && (
                  <>
                    {NUB_PX > 0 && (
                      <div
                        className="absolute top-0 bottom-0 left-0"
                        style={{
                          width: NUB_PX,
                          background: '#0250D7',
                        }}
                      />
                    )}
                    <div className="absolute inset-y-0 left-0 flex items-center">
                      <img
                        src="/assets/icons/tokens/hype.svg"
                        alt="HYPE"
                        className="h-3.5 w-3.5"
                      />
                      <span className="ml-1 text-[11px] leading-none font-semibold text-white">{pctLabel}</span>
                    </div>
                  </>
                )}

                {!isZero && !isLow && (
                  <div
                    className="relative flex h-full items-center"
                    style={{
                      background: '#0250D7',
                      width: `${rawPct}%`,
                      minWidth: 52,
                    }}>
                    <span className="px-1 text-xs leading-none font-bold text-white">{pctLabel}</span>
                    <img
                      src="/assets/icons/tokens/hype.svg"
                      alt="HYPE"
                      className="absolute top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ right: -8 }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      <div className={clsx('absolute left-3 flex gap-8 text-white', isHip1 ? 'top-18' : 'top-12')}>
        <div className="flex flex-col">
          <p className="text-[10px] text-neutral-400 sm:text-xs">
            {isBurn ? 'BURNED 🔥' : isHip1 ? 'WAR CHEST' : 'METRIC'}
          </p>
          <p className="text-base font-bold sm:text-lg">
            {loading ? '…' : error ? 'ERR' : isBurn ? burnedUsdDisplay : isHip1 ? hipWarChestDisplay : '—'}
          </p>
        </div>
        <div className="flex flex-col">
          <p className="text-[10px] text-neutral-400 sm:text-xs">
            {isBurn ? 'SUPPLY %' : isHip1 ? 'CURRENT AUCTION' : 'METRIC'}
          </p>
          <span className="flex items-center gap-2">
            {isHip1 && (
              <img
                src="/assets/icons/tokens/hype.svg"
                alt="HYPE"
                className="h-4 w-4"
              />
            )}
            <p className="text-base font-bold sm:text-lg">
              {loading ? '…' : error ? '—' : isBurn ? supplyPctDisplay : isHip1 ? targetHype.toFixed(2) : '—'}
            </p>
          </span>
        </div>
      </div>

      <div className="absolute bottom-0 h-[65%] w-full">
        {loading && (
          <ComponentLoader
            width={100}
            height={100}
          />
        )}
        {error && !loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-red-400">
            <span>Failed to load burns</span>
            <button
              className="rounded bg-white/10 px-2 py-1"
              onClick={() => refetch()}>
              Retry
            </button>
          </div>
        ) : (
          <FlywheelChart
            width={245}
            height={132}
            data={isBurn ? chart : isHip1 ? (chart && chart.length > 0 ? chart : hipZeroSeries) : []}
            tooltipLabel={isBurn ? 'BURNED' : isHip1 ? 'WAR CHEST' : 'FEES'}
          />
        )}
      </div>

      <FlywheelZoomModal
        type={type}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        targetUSD={targetUSD}
        targetHype={targetHype}
      />
    </div>
  );
};

export default Flywheel;
