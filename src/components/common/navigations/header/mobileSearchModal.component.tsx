'use client';

import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { Search, Flame, Info, Loader2, ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { usePrivy } from '@privy-io/react-auth';
import { useQuery } from '@apollo/client';
import { useDexMarketCap } from '@/hooks/useDexMarketCap';
import { useSearchStore } from '@/app/stores/searchStore';
import { useDisplayRows } from '@/hooks/useHeaderDisplayRows';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useEnvioPoolSearch } from '@/hooks/useEnvioPoolSearch';
import { hyperSwapV3ClientNew } from '@/lib/apolloClient';
import { usePoolHeaderStatsBatch } from '@/hooks/usePoolHeaderStatsBatch';
import { GET_TOKEN_STATS } from '@/app/graphql/queries';
import { useBatchHolderCounts } from '@/hooks/useBatchHolderCounts';

import { ClientPortal } from '../../ClientPortal';
import { SearchBar } from '../../searchBar.component';
import { twMerge } from 'tailwind-merge';
import { Tooltip } from '../../tooltip';
import { TokenIcon } from '../../tokenIcon.component';
import CopyWithFeedback from '../copyWithFeedback.component';
import { InlineShimmer } from '../../loadingSkeletons/inlineShimmer';
import { quickBuyAmountStore } from '@/app/stores/quickBuyStore';
import { TrendingTokensTable } from '@/components/trendingTokens/trendingTokensTable';
import {
  formatAddressShort,
  formatBigIntStrToNumber,
  formatValueWithSuffix,
} from '@/helper/tokenHelper';
import { TOKABU_EVM } from '@/constants/constants';

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PoolSrc = 'v3' | 'v2';

const drawerVariants = {
  hidden: {
    y: '100%',
    opacity: 0,
  },
  visible: {
    y: 0,
    opacity: 1,
  },
  exit: {
    y: '100%',
    opacity: 0,
  },
};

export const MobileSearchModal: React.FC<MobileSearchModalProps> = ({
  isOpen,
  onClose,
}) => {
  const router = useRouter();

  const searchValue = useSearchStore((state) => state.searchValue);
  const setSearchValue = useSearchStore((state) => state.setSearchValue);

  const [inputValue, setInputValue] = useState(searchValue);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>('trending');
  const { buyAmount, setBuyAmount } = quickBuyAmountStore();
  const [dragY, setDragY] = useState(0);

  const debouncedInput = useDebouncedValue(inputValue, 500);
  const fetchedIdsRef = useRef<Set<string>>(new Set());

  const { rows: envioRows, loading: envioLoading } =
    useEnvioPoolSearch(debouncedInput);

  const handleDragEnd = (event: any, info: PanInfo) => {
    const shouldClose = info.offset.y > 150 || info.velocity.y > 500;

    if (shouldClose) {
      onClose();
    }
    setDragY(0);
  };

  const poolsForStats = useMemo(
    () =>
      (envioRows ?? []).map((r: any) => ({
        id: r.pool.id.toLowerCase(),
        src: (r._src === 'v2' ? 'v2' : 'v3') as PoolSrc,
        dex: (r.pool.dexName || '').toLowerCase(),
      })),
    [envioRows],
  );

  const { statsMap: poolStatsMap, loading: statsLoading } =
    usePoolHeaderStatsBatch(poolsForStats);

  const batchHolderCountsOptions = useMemo(
    () => ({
      batchSize: 40,
      enabled: true,
    }),
    [],
  );

  const {
    totalSupplyMap,
    loading: holderLoading,
    reset: resetHolderCounts,
  } = useBatchHolderCounts(envioRows, batchHolderCountsOptions);

  const { data: hypePriceData, error: hypePriceError } = useQuery(
    GET_TOKEN_STATS,
    { client: hyperSwapV3ClientNew },
  );

  const hypeClosePrice = useMemo(
    () => parseFloat(hypePriceData?.bundles[0]?.ethPriceUSD || '0'),
    [hypePriceData],
  );

  useEffect(() => {
    setSearchValue(debouncedInput);
  }, [debouncedInput, setSearchValue]);

  useEffect(() => {
    setInputValue(searchValue);
  }, [searchValue]);

  useEffect(() => {
    if (debouncedInput.trim() !== '') {
      setShowSearchResults(true);
      setActiveTab('search');
    } else {
      setShowSearchResults(false);
      setActiveTab('trending');
    }
  }, [debouncedInput]);

  const { displayRows, hasTokabu } = useDisplayRows(
    envioRows as any,
    poolStatsMap,
  );

  const { dexMarketCap } = useDexMarketCap({ enabled: hasTokabu });

  const isSearching = envioLoading || statsLoading || holderLoading;

  const handleTokenSelect = useCallback(
    (tokenId: string, src: PoolSrc, poolId?: string, dexName?: string) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'ACTIVE_POOL_SRC',
          src === 'v2' ? 'uniV2' : 'uniV3',
        );
      }
      const qs = new URLSearchParams();
      if (poolId) qs.set('poolId', poolId);
      if (src === 'v2') {
        qs.set('src', 'hyperswapv2');
      } else {
        const dex = (dexName || '').toLowerCase();
        qs.set(
          'src',
          dex.includes('kitten')
            ? 'kittenswapv3'
            : dex.includes('project')
            ? 'projectxv3'
            : dex.includes('fundex')
            ? 'funnelv3'
            : 'hyperswapv3',
        );
      }
      const url = qs.toString()
        ? `/hype/token/${tokenId}?${qs.toString()}`
        : `/hype/token/${tokenId}`;
      router.push(url);
      onClose();
      setInputValue('');
      setSearchValue('');
    },
    [router, onClose, setSearchValue],
  );

  useEffect(() => {
    localStorage.removeItem('ACTIVE_POOL_SRC');
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setSearchValue('');
      setInputValue('');
      setShowSearchResults(false);
      setActiveTab('trending');
      resetHolderCounts();
      fetchedIdsRef.current.clear();
    }
  }, [isOpen, setSearchValue, resetHolderCounts]);

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/50 z-50"
            />

            <motion.div
              initial={drawerVariants.hidden}
              animate={drawerVariants.visible}
              exit={drawerVariants.exit}
              transition={{
                duration: 0.2,
                ease: [0.32, 0.72, 0, 1],
              }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDrag={(e, info) => {
                if (info.offset.y > 0) {
                  setDragY(info.offset.y);
                }
              }}
              onDragEnd={handleDragEnd}
              style={{
                y: dragY,
              }}
              className="fixed bottom-0 left-0 right-0 card-bg border-t border-default rounded-t-xl h-[90vh] z-50 overflow-hidden"
            >
              <div className="sticky top-0 z-10 bg-transparent pt-3 pb-2 px-6">
                <div className="w-12 h-1 bg-zinc-600 opacity-80 hover:opacity-100 rounded-full mx-auto cursor-grab active:cursor-grabbing" />
              </div>

              <div className="relative">
                {/* Header */}
                <div className="border-b border-default px-2 pb-2">
                  <SearchBar
                    value={inputValue}
                    onChange={(v) => {
                      setInputValue(v);
                      if (!v.trim()) {
                        resetHolderCounts();
                      }
                    }}
                    onFocus={() => {
                      if (inputValue.trim() !== '') setShowSearchResults(true);
                    }}
                    isLoading={isSearching}
                    label="Search..."
                    size="24rem"
                  />
                </div>
              </div>

              {/* Filter */}
              <div className="px-3 py-2 border-b border-default flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setActiveTab('trending');
                      setInputValue('');
                      setSearchValue('');
                      setShowSearchResults(false);
                    }}
                    className={twMerge(
                      'flex items-center justify-center gap-1 rounded-default px-3 py-1.5 border border-transparent transition-colors duration-200 text-white',
                      activeTab === 'trending'
                        ? 'text-white font-bold bg-[#022D9299]'
                        : 'text-muted font-bold bg-[#2B2B2B]',
                    )}
                  >
                    <Flame className="w-4 h-4 object-contain" />
                    <p className="font-semibold text-xs">Trending</p>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <img
                    src="/assets/images/funnelWhiteNew.svg"
                    alt="Funnel"
                    className="w-4 h-4 object-contain mr-0.5"
                  />
                  <p className="font-bold text-sm">BUY</p>
                  <Tooltip
                    text="Executes an instant market buy. Edit Amount by updating your selected preset (P1/P2/P3)."
                    placement="bottom"
                    toolTipClassName="mt-1 !capitalize text-xs font-semibold !text-white/70"
                  >
                    <Info
                      size={12}
                      className="text-[#727272] hover:text-white cursor-pointer transition-colors duration-200 ml-0.5 mt-0.5"
                    />
                  </Tooltip>
                  <div className="ml-2 flex items-center h-7 gap-1 bg-[#2B2B2B] rounded-default px-2 w-20 overflow-hidden border border-transparent hover:border-white active:border-white transition-all duration-200 ease-in-out">
                    <img
                      src="/assets/icons/tokens/hype.svg"
                      alt="Hype"
                      className="icon object-contain"
                    />
                    <input
                      type="number"
                      value={buyAmount}
                      onChange={(e) => {
                        setBuyAmount?.(e.target.value);
                        localStorage.setItem('buyAmount', e.target.value);
                      }}
                      className="px-2 py-1 font-medium text-xs text-white bg-transparent border-none outline-none w-full"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="h-[calc(93vh-112px)] overflow-y-auto">
                {activeTab === 'trending' && (
                  <TrendingTokensTable
                    dataSourceType="v3"
                    buyAmount={buyAmount}
                    setBuyAmount={setBuyAmount}
                    onNavigate={() => {
                      onClose();
                      setInputValue('');
                      setSearchValue('');
                    }}
                  />
                )}

                {activeTab === 'search' && showSearchResults && (
                  <div className="p-2">
                    {displayRows.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {displayRows.map((row, index) => {
                          const {
                            token,
                            pool,
                            liqLoading,
                            _src,
                            isKitten,
                            isProjectX,
                            isFunnel,
                          } = row;

                          const isV2Row = _src === 'v2';
                          const isToken0 =
                            pool?.token0?.id?.toLowerCase() ===
                            token.id.toLowerCase();
                          const tok = isToken0 ? pool?.token0 : pool?.token1;

                          const decimalsRaw = tok?.decimals;
                          const decimals = Number.isFinite(
                            parseInt(String(decimalsRaw ?? '18'), 10),
                          )
                            ? parseInt(String(decimalsRaw ?? '18'), 10)
                            : 18;

                          let priceUSD = 0;
                          if (pool) {
                            priceUSD = isToken0
                              ? +(pool.token0PriceUsd ?? 0)
                              : +(pool.token1PriceUsd ?? 0);
                            if (
                              (token.symbol || '').toUpperCase() === 'WHYPE'
                            ) {
                              priceUSD = isToken0
                                ? +(pool.token1PriceUsd ?? 0)
                                : +(pool.token0PriceUsd ?? 0);
                            }
                          }

                          const tokenLower = token.id.toLowerCase();
                          const erc20Sup = totalSupplyMap[tokenLower];
                          const supplyStr =
                            erc20Sup?.valueExact ?? erc20Sup?.value ?? '';
                          const supplyLoading = !erc20Sup;
                          const totalSup = supplyStr
                            ? formatBigIntStrToNumber(supplyStr, decimals)
                            : 0;
                          const mcapCalc =
                            totalSup > 0 && priceUSD > 0
                              ? totalSup * priceUSD
                              : 0;

                          const poolAddr = pool?.id;
                          const liqValue = isV2Row
                            ? pool?.reserveUSD
                            : pool?.totalValueLockedUSD;
                          const vol24h = +((pool?._day?.volumeUSD ??
                            pool?.volumeUSD ??
                            0) as number);

                          const isTokabu = tokenLower === TOKABU_EVM;

                          return (
                            <div
                              key={`${token.id}-${
                                poolAddr ?? 'loading'
                              }-${index}`}
                              onClick={() =>
                                handleTokenSelect(
                                  token.id,
                                  _src,
                                  poolAddr,
                                  pool?.dexName,
                                )
                              }
                              className="flex flex-col justify-center px-4 py-2 border border-default rounded-lg main-bg"
                              role="option"
                              tabIndex={0}
                            >
                              <div className="flex items-center gap-3">
                                <TokenIcon
                                  src={null}
                                  symbol={token.symbol || ''}
                                  size={10}
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">
                                      {token.symbol}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-muted">
                                        {token.symbol}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-start gap-2 pr-2 w-full">
                                    <p className="text-muted w-[5.5rem] text-xs leading-none tracking-wide">
                                      {formatAddressShort(poolAddr, 5)}
                                    </p>
                                    <CopyWithFeedback
                                      textToCopy={token.id}
                                      showMessage={false}
                                      className="cursor-pointer text-muted"
                                      size={12}
                                    />

                                    <span
                                      className={twMerge(
                                        'ml-1 inline-flex items-center rounded-full whitespace-nowrap flex-none overflow-hidden',
                                        isFunnel
                                          ? 'relative bg-gradient-to-r from-[#0022FF] via-[#ffffffda] to-[#0022FF] text-[#000B3D] font-bold gap-[2px] h-[15px] px-[3px]'
                                          : isProjectX
                                          ? 'bg-[#363636] gap-1 font-medium h-4 px-1'
                                          : isKitten
                                          ? 'bg-[#0F6F56] gap-1 font-medium h-4 px-1'
                                          : 'bg-[#022D9299] gap-1 font-medium h-4 px-1',
                                      )}
                                    >
                                      <img
                                        src={
                                          isProjectX
                                            ? '/assets/icons/header/prjx.jpg'
                                            : isFunnel
                                            ? '/assets/icons/header/fundex.svg'
                                            : isKitten
                                            ? '/assets/icons/header/kittenswap.png'
                                            : '/assets/icons/header/hyperswap.png'
                                        }
                                        alt="dex_logo"
                                        className="w-3 h-3 rounded-full shrink-0"
                                      />
                                      <span className="text-[9px] leading-none ml-0.5">
                                        {isFunnel ? 'FUN' : 'V3'}
                                      </span>
                                      <ArrowUpRight className="w-3 h-3 shrink-0 flex-none" />
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-4 gap-3 text-center mt-2">
                                <div className="flex flex-col">
                                  <span className="text-xs text-[#727272] font-medium uppercase">
                                    MC
                                  </span>
                                  <span className="text-white font-medium text-sm">
                                    {isTokabu ? (
                                      dexMarketCap != null ? (
                                        formatValueWithSuffix(
                                          dexMarketCap,
                                          1,
                                          true,
                                        )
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

                                <div className="flex flex-col">
                                  <span className="text-xs text-[#727272] font-medium uppercase">
                                    LIQ
                                  </span>
                                  <span className="text-white font-medium text-sm">
                                    {liqLoading || liqValue == null ? (
                                      <InlineShimmer />
                                    ) : (
                                      formatValueWithSuffix(+liqValue, 1, true)
                                    )}
                                  </span>
                                </div>

                                <div className="flex flex-col">
                                  <span className="text-xs text-[#727272] font-medium uppercase">
                                    VOL
                                  </span>
                                  <span className="font-medium text-sm text-white">
                                    {liqLoading ? (
                                      <InlineShimmer />
                                    ) : (
                                      formatValueWithSuffix(vol24h, 1, true)
                                    )}
                                  </span>
                                </div>

                                <div className="flex flex-col">
                                  <span className="text-[#727272] font-medium text-xs uppercase">
                                    Token:
                                  </span>
                                  {liqLoading ? (
                                    <InlineShimmer
                                      width="w-16"
                                      height="h-3.5"
                                      className="mt-1"
                                    />
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      <span className="font-medium text-white text-sm">
                                        {formatAddressShort(token.id, 3)}
                                      </span>
                                      <CopyWithFeedback
                                        textToCopy={token.id}
                                        showMessage={false}
                                        className="cursor-pointer text-muted"
                                        size={12}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-[#727272]">
                        {isSearching ? (
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Searching...</span>
                          </div>
                        ) : (
                          'No results found'
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
