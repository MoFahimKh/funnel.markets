'use client';

import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import React from 'react';
import { twMerge } from 'tailwind-merge';

import { InlineShimmer } from '@/components/common/loadingSkeletons/inlineShimmer';
import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';
import { TokenIcon } from '@/components/common/tokenIcon.component';
import { TOKABU_EVM } from '@/constants/constants';
import { formatAddressShort, formatBigIntStrToNumber, formatValueWithSuffix, removePrefix } from '@/helper/tokenHelper';

type PoolSrc = 'v2' | 'v3';

type DisplayRow = {
  token: {
    id: string;
    symbol?: string | null;
    name?: string | null;
  };
  pool: any | null;
  liqLoading: boolean;
  _src: PoolSrc;
  isKitten: boolean;
  isProjectX: boolean;
  isFunnel: boolean;
};

type Props = {
  isOpen: boolean;
  authenticated: boolean;
  displayRows: DisplayRow[];
  totalSupplyMap: Record<string, { value: string; valueExact: string } | undefined>;
  marketCap: Record<string, number>;
  dexMarketCap: number | null;
  onSelect: (tokenId: string, src: PoolSrc, poolId?: string, dexName?: string) => void;
  isSearching?: boolean;
};

export const ResultsPopover: React.FC<Props> = ({
  isOpen,
  authenticated,
  displayRows,
  totalSupplyMap,
  marketCap,
  dexMarketCap,
  onSelect,
  isSearching,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className={`absolute top-full z-[120] mt-1 max-h-[350px] w-[44rem] overflow-y-auto rounded-lg border border-white/10 bg-[#0D0D0F] shadow-lg ${
            !authenticated ? 'left-1/2 -translate-x-[65%]' : 'left-1/2 -translate-x-1/2'
          }`}
          role="listbox">
          {displayRows.length > 0 ? (
            <div className="p-0">
              <div className="sticky top-0 z-10 border-b border-[#454545]/50 bg-[#0D0D0F] px-4 py-2 text-sm font-medium text-white">
                SEARCH RESULTS
              </div>
              <div>
                {displayRows.map((row, index) => {
                  const { token, pool, liqLoading, _src, isKitten, isProjectX, isFunnel } = row;

                  const isV2Row = _src === 'v2';
                  const isToken0 = pool?.token0?.id?.toLowerCase() === token.id.toLowerCase();
                  const tok = isToken0 ? pool?.token0 : pool?.token1;

                  // decimals
                  const decimalsRaw = tok?.decimals;
                  const decimals = Number.isFinite(parseInt(String(decimalsRaw ?? '18'), 10))
                    ? parseInt(String(decimalsRaw ?? '18'), 10)
                    : 18;

                  // price
                  let priceUSD = 0;
                  if (pool) {
                    priceUSD = isToken0 ? +(pool.token0PriceUsd ?? 0) : +(pool.token1PriceUsd ?? 0);
                    if ((token.symbol || '').toUpperCase() === 'WHYPE') {
                      // invert
                      priceUSD = isToken0 ? +(pool.token1PriceUsd ?? 0) : +(pool.token0PriceUsd ?? 0);
                    }
                  }

                  const tokenLower = removePrefix(token.id.toLowerCase());
                  const erc20Sup = totalSupplyMap[tokenLower];
                  const supplyStr = erc20Sup?.valueExact ?? erc20Sup?.value ?? '';
                  const supplyLoading = marketCap[tokenLower] === undefined;
                  const totalSup = supplyStr ? formatBigIntStrToNumber(supplyStr, decimals) : 0;
                  // const mcapCalc = totalSup > 0 && priceUSD > 0 ? totalSup * priceUSD : 0;
                  const mcapCalc = marketCap[tokenLower] ?? (totalSup > 0 && priceUSD > 0 ? totalSup * priceUSD : 0);

                  const poolAddr = removePrefix(pool?.id);
                  const liqValue = isV2Row ? pool?.reserveUSD : pool?.totalValueLockedUSD;
                  const vol24h = +((pool?._day?.volumeUSD ?? pool?.volumeUSD ?? 0) as number);

                  const isTokabu = tokenLower === removePrefix(TOKABU_EVM);

                  return (
                    <div
                      key={`${token.id}-${poolAddr ?? 'loading'}-${index}`}
                      onClick={() => onSelect(token.id, _src, poolAddr, pool?.dexName)}
                      className={clsx(
                        'flex min-h-[73px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left hover:bg-white/5',
                        index !== displayRows.length - 1 && 'border-b border-[#454545]/50',
                      )}
                      role="option"
                      tabIndex={0}>
                      {/* Left: token + pair + badge */}
                      <div className="flex min-w-0 items-center gap-3">
                        <TokenIcon
                          src={null}
                          symbol={token.symbol || ''}
                          size={9}
                        />
                        <div className="flex min-w-0 flex-col">
                          <div className="flex items-center gap-2">
                            <span className="max-w-[100px] truncate text-sm font-medium text-white">
                              {token.symbol}
                            </span>
                            <span className="text-muted text-xs font-medium">
                              {pool?.token0 && pool?.token1 ? (
                                `${pool.token0.symbol}/${pool.token1.symbol}`
                              ) : liqLoading ? (
                                <InlineShimmer />
                              ) : (
                                ''
                              )}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span
                              className={twMerge(
                                'ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
                                isFunnel
                                  ? 'h-[15px] gap-[2px] bg-gradient-to-r from-[#0022FF] via-[#ffffffda] to-[#0022FF] px-[3px] font-bold text-[#000B3D]'
                                  : isProjectX
                                    ? 'h-4 gap-1 bg-[#363636] px-1'
                                    : isKitten
                                      ? 'h-4 gap-1 bg-[#0F6F56] px-1'
                                      : 'h-4 gap-1 bg-[#006616] px-1',
                              )}>
                              <img
                                src={
                                  isFunnel
                                    ? '/assets/icons/header/fundex.svg'
                                    : isKitten
                                      ? '/assets/icons/header/kittenswap.png'
                                      : isProjectX
                                        ? '/assets/icons/header/prjx.jpg'
                                        : '/assets/icons/header/hyperswap.png'
                                }
                                alt=""
                                className="h-3 w-3 rounded-full"
                              />
                              <span className="text-[9px] font-medium">
                                {_src === 'v2' ? 'V2' : isFunnel ? 'FUN' : 'V3'}
                              </span>
                              <ArrowUpRight className="h-3 w-3" />
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: metrics + copyable addresses */}
                      <div className="flex min-w-[22rem] gap-4">
                        <div className="flex w-20 flex-col items-center justify-center">
                          <span className="text-xs font-medium text-[#727272] uppercase">MC</span>
                          <span className="text-sm font-medium text-white">
                            {isTokabu ? (
                              dexMarketCap != null ? (
                                formatValueWithSuffix(dexMarketCap, 1, true)
                              ) : (
                                <InlineShimmer />
                              )
                            ) : supplyLoading || liqLoading ? (
                              <InlineShimmer />
                            ) : (
                              formatValueWithSuffix(mcapCalc, 1, true)
                            )}
                          </span>
                        </div>

                        <div className="flex w-20 flex-col items-center justify-center">
                          <span className="text-xs font-medium text-[#727272] uppercase">LIQ</span>
                          <span className="text-sm font-medium text-white">
                            {liqLoading || liqValue == null ? (
                              <InlineShimmer />
                            ) : (
                              formatValueWithSuffix(+liqValue, 1, true)
                            )}
                          </span>
                        </div>

                        <div className="flex w-20 flex-col items-center justify-center">
                          <span className="text-xs font-medium text-[#727272] uppercase">VOL</span>
                          <span className="text-sm font-medium text-white">
                            {liqLoading ? <InlineShimmer /> : formatValueWithSuffix(vol24h, 1, true)}
                          </span>
                        </div>

                        <div className="flex w-[156px] flex-col items-center justify-center">
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="w-9 text-xs font-medium text-[#727272]">Token:</span>
                            {liqLoading ? (
                              <InlineShimmer width="w-20" />
                            ) : (
                              <>
                                <span className="text-muted text-sm font-medium">
                                  {formatAddressShort(tokenLower, 5)}
                                </span>
                                <CopyWithFeedback
                                  textToCopy={token.id}
                                  showMessage={false}
                                  className="text-muted cursor-pointer"
                                  size={12}
                                />
                              </>
                            )}
                          </div>

                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="w-9 text-xs font-medium text-[#727272]">Pair:</span>
                            {liqLoading || !poolAddr ? (
                              <InlineShimmer width="w-20" />
                            ) : (
                              <>
                                <span className="text-muted text-sm font-medium">
                                  {formatAddressShort(poolAddr, 5)}
                                </span>
                                <CopyWithFeedback
                                  textToCopy={poolAddr}
                                  showMessage={false}
                                  className="text-muted cursor-pointer"
                                  size={12}
                                />
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-[#727272]">
              {isSearching ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Searching...</span>
                </div>
              ) : (
                'No results found'
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
