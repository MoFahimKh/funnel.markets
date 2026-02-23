import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import { HLOrder } from '@/hooks/useHyperliquidMarketData';
import { ExternalLink } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export const SellOrderCard = ({ asks }: { asks: HLOrder[] }) => {
  return (
    <>
      {!asks?.length
        ? Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className={twMerge(
                'relative grid grid-cols-3 border-[#454545]/80 px-4 py-1',
                i % 2 === 0 ? 'bg-[#17181b]/50' : '',
              )}>
              <div className="flex justify-start">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-center">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-end">
                <InlineShimmer height="h-3" />
              </div>
            </div>
          ))
        : asks
            .slice()
            .reverse()
            .map((ask, idx) => (
              <div
                key={idx}
                className={twMerge(
                  'relative grid grid-cols-3 border-[#454545]/80 px-4 py-1',
                  idx % 2 === 0 ? 'bg-[#17181b]/50' : '',
                )}>
                <div
                  className="absolute inset-y-0 left-0 bg-[#780000]/30 transition-all duration-300"
                  style={{ width: `${ask.depthPercent}%` }}
                />

                <span className="z-10 text-[11px] font-semibold text-[#FF0000]">{ask.price}</span>
                <span className="z-10 text-center text-[11px] font-semibold text-white">{ask.amount}</span>
                <span className="z-10 text-right text-[11px] font-semibold text-white">{ask.total}</span>
              </div>
            ))}
    </>
  );
};

export const BuyOrderCard = ({ bids }: { bids: HLOrder[] }) => {
  return (
    <>
      {!bids?.length
        ? Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className={twMerge(
                'relative grid grid-cols-3 border-[#454545]/80 px-4 py-1',
                i % 2 === 0 ? 'bg-[#17181b]/50' : '',
              )}>
              <div className="flex justify-start">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-center">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-end">
                <InlineShimmer height="h-3" />
              </div>
            </div>
          ))
        : bids.map((bid, idx) => (
            <div
              key={idx}
              className={twMerge(
                'relative grid grid-cols-3 border-[#454545]/80 px-4 py-1',
                idx % 2 === 0 ? 'bg-[#17181b]/50' : '',
              )}>
              <div
                className="absolute inset-y-0 left-0 bg-green-900/40 transition-all duration-300"
                style={{ width: `${bid.depthPercent}%` }}
              />

              <span className="z-10 text-[11px] font-semibold text-[#00FF26]">{bid.price}</span>
              <span className="z-10 text-center text-[11px] font-semibold text-white">{bid.amount}</span>
              <span className="z-10 text-right text-[11px] font-semibold text-white">{bid.total}</span>
            </div>
          ))}
    </>
  );
};

export const TradeHistoryCard = ({
  tradeHistory,
}: {
  tradeHistory: { price: string; amount: string; time: string; type: 'buy' | 'sell'; hash?: string }[];
}) => {
  return (
    <>
      {!tradeHistory?.length
        ? Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className={twMerge(
                'relative grid grid-cols-3 border-[#454545]/80 px-4 py-1',
                i % 2 === 0 ? 'bg-[#17181b]/50' : '',
              )}>
              <div className="flex justify-start">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-center">
                <InlineShimmer height="h-3" />
              </div>
              <div className="flex justify-end">
                <InlineShimmer height="h-3" />
              </div>
            </div>
          ))
        : tradeHistory.map((trade, idx) => (
            <div
              key={idx}
              className={twMerge(
                'border-default relative grid grid-cols-3 px-4 py-1.5 text-xs font-bold',
                idx % 2 === 0 ? 'bg-[#17181b]/50' : '',
              )}>
              <span className={twMerge('z-10 text-[11px]', trade.type === 'buy' ? 'text-[#00FF26]' : 'text-[#FF0000]')}>
                {trade.price}
              </span>
              <span className="z-10 text-center text-[11px] text-white">{trade.amount}</span>
              <span className="z-10 ml-2 flex w-full items-center justify-end gap-1.5 text-right text-[11px] text-white">
                {trade.time}
                {trade.hash && (
                  <a
                    href={`https://app.hyperliquid.xyz/explorer/tx/${trade?.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0">
                    <ExternalLink
                      size={11}
                      className="text-white/50 transition-colors hover:text-white"
                    />
                  </a>
                )}
              </span>
            </div>
          ))}
    </>
  );
};
