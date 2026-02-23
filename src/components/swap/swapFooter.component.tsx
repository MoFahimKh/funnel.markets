import { SwapToken } from '@/app/(pages)/swap/page';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Fuel, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { InlineShimmer } from '../common/loadingSkeletons/inlineShimmer';
import { Tooltip } from '../common/tooltip';

interface SwapInfoFooterProps {
  tokenIn: SwapToken;
  tokenOut: SwapToken;
  amountIn: string;
  amountOut: string;
  gasUsd?: number | null;
  slippagePct?: number | null;
  priceImpactPct?: number | null;
  loading?: boolean;
  slippageToleranceBps?: number;
  unitQuoting: boolean;
  unitOutText: string;
}

export const SwapInfoFooter = ({
  tokenIn,
  tokenOut,
  amountIn,
  amountOut,
  gasUsd,
  slippagePct,
  priceImpactPct,
  slippageToleranceBps = 50,
  loading,
  unitQuoting,
  unitOutText,
}: SwapInfoFooterProps) => {
  const [open, setOpen] = useState(false);

  const impact = priceImpactPct ?? slippagePct ?? null;

  const gasUsdText = loading ? (
    <InlineShimmer className="h-3.5 !rounded-xs !bg-white/10" />
  ) : typeof gasUsd === 'number' ? (
    `$${gasUsd.toFixed(5)}`
  ) : (
    '$0.00'
  );

  const impactText = loading ? (
    <InlineShimmer className="h-3.5 w-10" />
  ) : typeof impact === 'number' ? (
    `${impact.toFixed(2)}%`
  ) : (
    '—'
  );

  const minReceivedText = useMemo(() => {
    const out = Number(amountOut);
    if (!Number.isFinite(out) || out <= 0) return '—';
    const min = out * (1 - (slippageToleranceBps ?? 0) / 10_000);
    return min.toFixed(6).replace(/\.?0+$/, '');
  }, [amountOut, slippageToleranceBps]);

  const rateText = useMemo(() => {
    return (
      <div className="flex items-center gap-1">
        1 {tokenIn.symbol} = {unitQuoting ? <InlineShimmer className="h-3.5 w-10" /> : Number(unitOutText).toFixed(5)}{' '}
        {tokenOut.symbol}
      </div>
    );
  }, [tokenIn?.symbol, unitQuoting, unitOutText, tokenOut?.symbol]);

  const impactBadge = useMemo(() => {
    if (impact == null || !Number.isFinite(impact)) {
      return { bg: 'bg-white/10', text: 'text-zinc-300', label: '—' };
    }
    if (impact < 0.3) {
      return {
        bg: 'bg-emerald-500/15',
        text: 'text-emerald-300',
        label: impactText,
      };
    }
    if (impact < 1) {
      return {
        bg: 'bg-amber-500/15',
        text: 'text-amber-300',
        label: impactText,
      };
    }
    if (impact < 3) {
      return {
        bg: 'bg-orange-500/15',
        text: 'text-orange-300',
        label: impactText,
      };
    }
    return { bg: 'bg-red-500/15', text: 'text-red-300', label: impactText };
  }, [impact, impactText]);

  return (
    <div className="border-default flex w-full flex-col items-center gap-3 overflow-hidden rounded-lg border bg-[#1F1F1F] p-3">
      <div
        onClick={() => setOpen((p) => !p)}
        className="flex w-full cursor-pointer items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          {tokenIn?.decimals && tokenOut?.decimals ? <span>{rateText}</span> : <span>Select Tokens</span>}
          {typeof impact === 'number' && (
            <span
              className={`ml-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${impactBadge.bg} ${impactBadge.text}`}
              title="Estimated price impact">
              {impactBadge.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <div className="flex items-center gap-2 rounded-md border border-[#454545]/50 bg-[#2B2B2B] px-2 py-1">
            <span className="flex items-center text-xs font-semibold text-white">{gasUsdText}</span>
            <Fuel
              className="h-4 w-4 text-white"
              size={13}
            />
          </div>
          {!open ? (
            <ChevronDown
              color="#727272"
              fill="#727272"
              size={14}
              className="ml-1"
            />
          ) : (
            <ChevronUp
              color="#727272"
              fill="#727272"
              size={14}
              className="ml-1"
            />
          )}
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="flex w-full flex-col gap-2">
            <div className="mt-1 flex w-full items-center justify-between">
              <p className="text-muted flex items-center gap-1 text-xs font-semibold">
                Fees
                <Tooltip
                  text="Learn how Funnel fees work and where they go:"
                  placement="right"
                  linkText="View docs"
                  link="https://docs.funnel.markets/about-funnel/rewards/fees">
                  <Info
                    size={11}
                    className="cursor-pointer transition-colors duration-200 hover:text-white"
                  />
                </Tooltip>
              </p>
              <p className="flex items-center gap-2 text-xs font-medium text-white">
                <span className="text-muted font-bold line-through"> 0.1% </span>
                <span className="font-bold text-[#00FF26]">0.01%</span>
              </p>
            </div>

            <div className="mt-1 flex w-full items-center justify-between">
              <p className="text-muted flex items-center gap-1 text-xs font-semibold">Gas fees</p>
              <p className="flex items-center gap-2 text-xs font-medium text-white">{gasUsdText}</p>
            </div>

            <div className="mt-1 flex w-full items-center justify-between">
              <p className="text-muted flex items-center gap-1 text-xs font-semibold">
                Min received
                <Tooltip
                  text="If the trade executes for less than this, it will revert."
                  placement="right">
                  <Info
                    size={11}
                    className="cursor-pointer transition-colors duration-200 hover:text-white"
                  />
                </Tooltip>
              </p>
              <p className="flex items-center gap-2 text-xs font-medium text-white">
                {loading ? <InlineShimmer className="h-3.5 w-20" /> : `${minReceivedText} ${tokenOut?.symbol ?? ''}`}
              </p>
            </div>

            {typeof impact === 'number' && impact >= 3 && (
              <div className="mt-1 text-[11px] font-medium text-red-300">
                High price impact — consider trading a smaller amount.
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
