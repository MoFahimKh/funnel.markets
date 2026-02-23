import { motion } from 'framer-motion';
import { ArrowUpRight, Star } from 'lucide-react';
import React from 'react';
import { twMerge } from 'tailwind-merge';

import { SkeletonTrendingListMobo } from '../common/loadingSkeletons/trendingTokensTableSkeleton.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { TableEmptyState } from '../common/tableEmptyState.component';
import { TokenIcon } from '../common/tokenIcon.component';
import { Tooltip } from '../common/tooltip';

import { TrendingRow } from '@/types/trendingTokens';
import { formatTokenValue } from '@/utils/formatNumbers';

export type TrendingTokensTableMobileProps = {
  tableData: TrendingRow[];
  trendingLoading: boolean;
  error?: Error | null;
  buyAmount?: string;
  swappingTokenId: string | null;
  isAnyTokenSwapping: boolean;
  authenticated: boolean;
  userKey: string | null;
  userWhitelist: string[];
  onSelectToken: (row: TrendingRow) => void;
  onSwapToken: (row: TrendingRow) => void;
  addToWhitelist: (userKey: string, tokenId: string) => void;
  removeFromWhitelist: (userKey: string, tokenId: string) => void;
};

export const TrendingTokensTableMobile: React.FC<TrendingTokensTableMobileProps> = ({
  tableData,
  trendingLoading,
  error,
  buyAmount,
  swappingTokenId,
  isAnyTokenSwapping,
  authenticated,
  userKey,
  userWhitelist,
  onSelectToken,
  onSwapToken,
  addToWhitelist,
  removeFromWhitelist,
}) => {
  const hasPositiveBuyAmount = !!(buyAmount && parseFloat(buyAmount) > 0);
  const parsedBuyAmount = hasPositiveBuyAmount ? Number(buyAmount) : null;

  return (
    <div className="w-full p-2">
      {trendingLoading ? (
        <div className="w-full">
          <SkeletonTrendingListMobo rows={8} />
        </div>
      ) : error ? (
        <div className="text-red-500">Error loading data.</div>
      ) : tableData.length === 0 ? (
        <TableEmptyState message={'No data. Try adjusting your filters or come back later.'} />
      ) : (
        <div className="invisible-scroll flex flex-col gap-2">
          {tableData.map((row) => {
            const isSwap = swappingTokenId === row.id;
            const whitelisted = userWhitelist.includes(row.tokenId);

            return (
              <div
                key={row.id}
                onClick={() => onSelectToken(row)}
                className="border-default main-bg flex flex-col justify-center rounded-lg border px-4 py-2">
                <div className="flex items-center gap-3">
                  <TokenIcon
                    src={row.iconUrl}
                    symbol={row.tokenSymbol}
                    size={10}
                  />

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{row.tokenName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted text-xs">
                          {row.tokenSymbol} / {row.counterSymbol}
                        </span>
                      </div>
                    </div>
                    <div className="flex w-full items-center justify-start gap-2 pr-2">
                      <p className="text-muted w-[5.5rem] text-xs leading-none tracking-wide">{row.poolAddressShort}</p>

                      <CopyWithFeedback
                        textToCopy={row.id}
                        showMessage={false}
                        className="text-muted cursor-pointer"
                        size={12}
                      />

                      <Tooltip
                        text={
                          !authenticated
                            ? 'Login to whitelist'
                            : whitelisted
                              ? 'Remove from whitelist'
                              : 'Add to whitelist'
                        }>
                        <Star
                          size={12}
                          className={
                            (authenticated ? 'cursor-pointer ' : 'cursor-not-allowed ') +
                            (whitelisted ? '' : 'text-muted')
                          }
                          fill={whitelisted ? '#FFD700' : 'none'}
                          strokeWidth={whitelisted ? 0 : 2}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!authenticated || !userKey) return;
                            whitelisted
                              ? removeFromWhitelist(userKey, row.tokenId)
                              : addToWhitelist(userKey, row.tokenId);
                          }}
                        />
                      </Tooltip>
                      <span
                        className={twMerge(
                          'ml-1 inline-flex flex-none items-center overflow-hidden rounded-full whitespace-nowrap',
                          row.src === 'funnelv3' || row.src === 'funnelv3hip1'
                            ? 'relative h-[15px] gap-[2px] bg-gradient-to-r from-[#0022FF] via-[#ffffffda] to-[#0022FF] px-[3px] font-bold text-[#000B3D]'
                            : row.src === 'projectxv3'
                              ? 'h-4 gap-1 bg-[#363636] px-1 font-medium'
                              : row.src === 'hyperswapv3'
                                ? 'h-4 gap-1 bg-[#006616] px-1 font-medium'
                                : row.src === 'kittenV3'
                                  ? 'h-4 gap-1 bg-[#0F6F56] px-1 font-medium'
                                  : 'h-4 gap-1 bg-[#022D9299] px-1 font-medium',
                        )}>
                        {(row.src === 'funnelv3' || row.src === 'funnelv3hip1') && (
                          <motion.span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12"
                            initial={{ x: '-120%' }}
                            animate={{ x: ['-120%', '400%'] }}
                            transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
                            style={{
                              background:
                                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%)',
                              mixBlendMode: 'overlay',
                              opacity: 0.45,
                            }}
                          />
                        )}

                        <img
                          src={
                            row.src === 'projectxv3'
                              ? '/assets/icons/header/prjx.jpg'
                              : row.src === 'hyperswapv3'
                                ? '/assets/icons/header/hyperswap.png'
                                : row.src === 'funnelv3' || row.src === 'funnelv3hip1'
                                  ? '/assets/icons/header/fundex.svg'
                                  : row.src === 'kittenV3'
                                    ? '/assets/icons/header/kittenswap.png'
                                    : '/assets/icons/header/hyperswap.png'
                          }
                          alt="dex_logo"
                          className="h-3 w-3 shrink-0 rounded-full"
                        />
                        <span className="ml-0.5 text-[9px] leading-none">
                          {row.src === 'funnelv3' || row.src === 'funnelv3hip1' ? 'FUN' : 'V3'}
                        </span>
                        <ArrowUpRight className="h-3 w-3 flex-none shrink-0" />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between">
                  <div>
                    <p className="text-muted text-xs font-semibold uppercase">LIQ</p>
                    <p className="text-sm font-medium">{row.liq.val}</p>
                  </div>
                  <div>
                    <p className="text-muted text-xs font-semibold uppercase">mCap</p>
                    <p className="text-sm font-medium">{row.mcap.val}</p>
                  </div>
                  <div>
                    <p className="text-muted text-xs font-semibold uppercase">holders</p>
                    <p className="text-sm font-medium">{row.holders.val}</p>
                  </div>
                  <div className="flex items-center justify-end">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (hasPositiveBuyAmount) {
                          onSwapToken(row);
                        } else {
                          onSelectToken(row);
                        }
                      }}
                      disabled={isAnyTokenSwapping}
                      className={`rounded-default inline-flex items-center gap-0.5 px-1.5 py-1 text-xs font-medium transition-all ${
                        isSwap
                          ? 'cursor-not-allowed bg-[#009118] opacity-70'
                          : 'bg-[#00C220] hover:scale-105 hover:opacity-80 active:scale-95'
                      }`}>
                      {isSwap ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"></div>
                          <span className="text-sm font-bold text-black">BUYING…</span>
                        </>
                      ) : (
                        <>
                          <img
                            src="/assets/images/funnelButtonVarient.svg"
                            className="h-4.5 w-4.5"
                          />
                          {parsedBuyAmount !== null && (
                            <span className="text-sm font-bold text-black">
                              {formatTokenValue(parsedBuyAmount, '0.00', 3, 2)}
                            </span>
                          )}
                          <span className="text-sm font-bold text-black">{hasPositiveBuyAmount ? 'HYPE' : 'BUY'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
