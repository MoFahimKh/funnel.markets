'use client';

import { Table, TableColumn } from '@/components/common/table.component';
import { formatDistanceToNowStrict } from 'date-fns';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { twMerge } from 'tailwind-merge';

import { TimeframeFilter } from '@/hooks/timeframeFilter';
import { RangeFilter } from '../common/filter/rangeFilter.component';
import { TrendingTokensTableSkeleton } from '../common/loadingSkeletons/trendingTokensTableSkeleton.component';
import CopyWithFeedback from '../common/navigations/copyWithFeedback.component';
import { TableEmptyState } from '../common/tableEmptyState.component';
import { TokenIcon } from '../common/tokenIcon.component';
import { Tooltip } from '../common/tooltip';

import { usePresetSettingsStore } from '@/app/stores/presetSettingsStore';
import { getUserKey, useWhitelistStore } from '@/app/stores/whitelistStore';
import { useTokenSwap } from '@/hooks/useTokenSwap';
import { usePrivy } from '@privy-io/react-auth';

import {
  calculatePercentageChange,
  ensureChainPrefixed,
  formatAddressShort,
  formatValueWithSuffix,
} from '@/helper/tokenHelper';
import { formatTokenValue } from '@/utils/formatNumbers';

import { useDexMarketCap } from '@/hooks/useDexMarketCap';
import { useEnvioTrendingTokensQuery } from '@/hooks/useEnvioTrendingTokensQuery';
import { useHolderCounts } from '@/hooks/useHolderCounts';
import useIsMobile from '@/hooks/useIsMobile';
import { useMultiDexMarketCap } from '@/hooks/useMultiDexMarketCap';
import { TrendingRow, TrendingTokensTableProps } from '@/types/trendingTokens';
import { InlineShimmer } from '../common/loadingSkeletons/inlineShimmer';
import { AUTO_SLIPPAGE } from '../common/presetSettingsModal.component';
import { TrendingTokensTableMobile } from './trendingTokensTableMobile';

export const EMPTY_ARRAY: string[] = [];
type TimeframeOption = '1M' | '5M' | '1H';

const STABLES = new Set([
  'USDC',
  'USDC.E',
  'USDT',
  'DAI',
  'FRAX',
  'USDe',
  'USDL',
  'USD+',
  'WETH',
  'ETH',
  'WBTC',
  'WHYPE',
  'KHYPE',
]);

const sortWithNA = (a: number | undefined, b: number | undefined, dir: 'asc' | 'desc' = 'asc'): number => {
  const na = a == null || isNaN(a);
  const nb = b == null || isNaN(b);
  if (na && nb) return 0;
  if (na) return 1;
  if (nb) return -1;
  return dir === 'asc' ? a! - b! : b! - a!;
};

const getPrimaryAndCounter = (pool: any) => {
  const s0 = (pool.token0?.symbol ?? '').toUpperCase();
  const s1 = (pool.token1?.symbol ?? '').toUpperCase();

  if (s0 === 'WHYPE') return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (s1 === 'WHYPE') return { primary: pool.token0, counter: pool.token1, side: 0 };

  if (STABLES.has(s0) && !STABLES.has(s1)) return { primary: pool.token1, counter: pool.token0, side: 1 };
  if (STABLES.has(s1) && !STABLES.has(s0)) return { primary: pool.token0, counter: pool.token1, side: 0 };

  return { primary: pool.token1, counter: pool.token0, side: 1 };
};

const checkRange = (v: number, f: { min: number | null; max: number | null }) => {
  if (f.min == null && f.max == null) return true;
  if (f.min != null && v < f.min) return false;
  if (f.max != null && v > f.max) return false;
  return true;
};

export const TrendingTokensTable: React.FC<TrendingTokensTableProps> = ({
  dataSourceType,
  buyAmount,
  setBuyAmount,
  onNavigate,
}) => {
  const router = useRouter();
  const { authenticated, user } = usePrivy();
  const userKey = getUserKey(user);
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>('1M');
  const [liqFilter, setLiqFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({ min: null, max: null });
  const [mcapFilter, setMcapFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({ min: null, max: null });
  const [holderFilter, setHolderFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({ min: null, max: null });
  const [txn24HrFilter, setTxn24HrFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({ min: null, max: null });
  const [vol24HrFilter, setVol24HrFilter] = useState<{
    min: number | null;
    max: number | null;
  }>({ min: null, max: null });

  const isMobile = useIsMobile();
  const { buyPresets, selectedBuyPreset } = usePresetSettingsStore();
  const slippage = Number(buyPresets[selectedBuyPreset]?.slippage || AUTO_SLIPPAGE);
  const { handleSwap, swappingTokenId, isAnyTokenSwapping } = useTokenSwap();

  const addToWhitelist = useWhitelistStore((s) => s.addToWhitelist);
  const removeFromWhitelist = useWhitelistStore((s) => s.removeFromWhitelist);
  const userWhitelist = useWhitelistStore((s) => (userKey ? (s.whitelists[userKey] ?? EMPTY_ARRAY) : EMPTY_ARRAY));

  const { data: queryData, loading: trendingLoading, error } = useEnvioTrendingTokensQuery(50);

  const primaryTokenIds = useMemo(() => {
    if (!queryData?.poolDayDatas) return [];

    return queryData.poolDayDatas
      .map((d) => {
        const pool = d.pool;
        if (!pool) return null;
        const primary = getPrimaryAndCounter(pool).primary;
        return primary?.id ? primary.id.toLowerCase() : null;
      })
      .filter((id): id is string => Boolean(id));
  }, [queryData?.poolDayDatas]);

  const { marketCaps } = useMultiDexMarketCap(primaryTokenIds);
  const { dexMarketCap: TokabuMarketCap } = useDexMarketCap({ enabled: true });

  const { holderMap, totalSupplyMap } = useHolderCounts(primaryTokenIds);

  const tableData: TrendingRow[] = useMemo(() => {
    if (!queryData?.poolDayDatas || !queryData.bundles?.[0]) return [];

    const ethPrice = parseFloat(queryData.bundles[0].ethPriceUSD || '0');

    const rows = queryData.poolDayDatas
      .map((day) => {
        const pool = day.pool;
        if (!pool) return null;

        const { primary, counter, side } = getPrimaryAndCounter(pool);
        if (!primary) return null;

        const decimals = parseInt(primary.decimals || '18', 10) || 18;

        let priceUsd = 0;
        if (primary.derivedETH && ethPrice > 0) {
          priceUsd = Number(primary.derivedETH) * ethPrice;
        }

        let totalSupplyNum = 0;
        const tsMeta = totalSupplyMap[primary.id.toLowerCase()];
        if (tsMeta?.valueExact && tsMeta.valueExact !== '0') {
          totalSupplyNum = Number(tsMeta.valueExact) / 10 ** decimals;
        }

        const computedMcap = totalSupplyNum > 0 && priceUsd > 0 ? totalSupplyNum * priceUsd : 0;
        const dexMcap = marketCaps[primary.id.toLowerCase()];
        const mcap = primary.symbol.toLowerCase() === 'tokabu' ? TokabuMarketCap : dexMcap > 0 ? dexMcap : computedMcap;

        const liq =
          (day._src === 'funnelv3' || day._src === 'funnelv3hip1'
            ? +(pool?.totalValueLockedUSD ?? day.tvlUSD ?? 0)
            : +(day.tvlUSD ?? 0)) || 0;

        const holderRaw = holderMap[primary.id.toLowerCase()] ?? primary.holderCount ?? undefined;

        const isHistoryLoading = !!day._historyLoading;
        const hour = pool.poolHourData?.[0];
        const five = pool.poolFiveMinuteData?.[0];
        const one = pool.poolOneMinuteData?.[0];
        const feeTier = pool.feeTier;

        const pct1M = calculatePercentageChange(one?.open, one?.close);
        const pct5M = calculatePercentageChange(five?.open, five?.close);
        const pct1H = calculatePercentageChange(hour?.open, hour?.close);

        const clr = (v?: number) =>
          v == null || isNaN(v) ? 'text-muted' : v >= 0 ? 'text-[#00FF00]' : 'text-[#FF0000]';

        const formatPct = (val: number, isLoading: boolean) => {
          if (isLoading)
            return {
              val: (
                <InlineShimmer
                  width="w-10"
                  height="h-4"
                />
              ),
              raw: 0,
              loading: true,
            };
          if (val === 0 || isNaN(val)) return { val: '0.00%', raw: 0, color: 'text-muted' };
          const str = `${val > 0 ? '+' : ''}${formatTokenValue(val)}%`;
          return { val: str, raw: val, color: clr(val) };
        };

        const age =
          day.date &&
          formatDistanceToNowStrict(new Date(+day.date * 1000))
            .replace('about ', '')
            .replace(/minutes?/, 'M')
            .replace(/hours?/, 'H')
            .replace(/days?/, 'D')
            .replace(/months?/, 'Mo')
            .replace(/years?/, 'Y')
            .replace(/\s/g, '');

        return {
          id: pool.id.toLowerCase(),
          tokenId: primary.id,
          counterSymbol: counter.symbol,
          poolAddressShort: formatAddressShort(pool.id, 5),
          feeTier: feeTier,
          tokenName: primary.symbol || primary.name || 'Unknown',
          tokenSymbol: primary.symbol || 'UNK',
          iconUrl: primary.imageUrl ?? null,
          address: formatAddressShort(primary.id, 5),
          age,
          src: day._src ?? 'uniV3',

          liq: { val: formatValueWithSuffix(liq, 1, true), raw: liq },
          mcap: { val: formatValueWithSuffix(mcap || 0, 1, true), raw: mcap },
          holders: {
            val: holderRaw ? (+holderRaw).toLocaleString() : 'N/A',
            raw: Number(holderRaw) || 0,
          },
          tx24hCount: {
            val: formatTokenValue(+day.txCount || 0, '0.00', 2),
            raw: +day.txCount || 0,
          },
          vol24h: {
            val: formatTokenValue(+day.volumeUSD || 0, '0.00', 2),
            raw: +day.volumeUSD || 0,
          },
          price: {
            val: formatTokenValue(priceUsd, '0.00'),
            raw: priceUsd,
          },

          pct1M: formatPct(pct1M, isHistoryLoading),
          pct5M: formatPct(pct5M, isHistoryLoading),
          pct1H: formatPct(pct1H, isHistoryLoading),
          isLive: false,
        } as TrendingRow;
      })
      .filter(Boolean)
      .filter(
        (r): r is TrendingRow =>
          r !== null &&
          r.vol24h.raw > 0 &&
          r?.id !== '0x7066ddf85a4a624418af9da57e3f7baeefa8e792' &&
          r?.id !== '0x8d64d8273a3d50e44cc0e6f43d927f78754edefb' &&
          Number(r?.price?.raw) > 0.001 &&
          checkRange(r.liq.raw, liqFilter) &&
          checkRange(r.mcap.raw, mcapFilter) &&
          checkRange(r.holders.raw, holderFilter) &&
          checkRange(r.tx24hCount.raw, txn24HrFilter) &&
          checkRange(r.vol24h.raw, vol24HrFilter),
      );

    return rows;
  }, [queryData, holderMap, totalSupplyMap, liqFilter, mcapFilter, holderFilter, txn24HrFilter, vol24HrFilter]);

  const hasPositiveBuyAmount = !!(buyAmount && parseFloat(buyAmount) > 0);

  const navigateToToken = (row: TrendingRow, shouldNotify?: boolean) => {
    router.push(`/hype/token/${ensureChainPrefixed(row.tokenId)}?poolId=${ensureChainPrefixed(row.id)}&src=${row.src}`);
    localStorage.setItem('ACTIVE_POOL_SRC', row.src);
    if (shouldNotify) onNavigate?.();
  };

  const handleSwapToken = (row: TrendingRow) => {
    if (!hasPositiveBuyAmount || !buyAmount) return;
    handleSwap(row.tokenId, row.tokenId, buyAmount, slippage, row.id, row.src, row.feeTier);
  };

  if (isMobile) {
    return (
      <TrendingTokensTableMobile
        tableData={tableData}
        trendingLoading={trendingLoading}
        error={error}
        buyAmount={buyAmount}
        swappingTokenId={swappingTokenId}
        isAnyTokenSwapping={isAnyTokenSwapping}
        authenticated={authenticated}
        userKey={userKey ?? null}
        userWhitelist={userWhitelist}
        onSelectToken={(row) => navigateToToken(row, true)}
        onSwapToken={handleSwapToken}
        addToWhitelist={addToWhitelist}
        removeFromWhitelist={removeFromWhitelist}
      />
    );
  }

  const columns: TableColumn[] = [
    {
      key: 'tokenName',
      header: 'TOKEN',
      width: '2fr',
      align: 'partiallyLeft',
      render: (_: any, row: TrendingRow) => {
        const whitelisted = userWhitelist.includes(row.tokenId);
        const pairLabel = `${row.tokenSymbol}/${row.counterSymbol}`;
        const prefersReducedMotion = useReducedMotion();

        return (
          <div className="flex items-center gap-2">
            <TokenIcon
              src={row.iconUrl}
              symbol={row.tokenSymbol}
              size={9}
            />

            <div className="flex w-full flex-col items-start">
              <div className="flex items-center gap-2">
                <p className="text-base font-medium text-white">{row.tokenSymbol}</p>
                <p className="text-muted text-sm">{pairLabel}</p>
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
                      : userWhitelist.includes(row.tokenId)
                        ? 'Remove from whitelist'
                        : 'Add to whitelist'
                  }>
                  <Star
                    size={12}
                    className={
                      (authenticated ? 'cursor-pointer ' : 'cursor-not-allowed ') +
                      (userWhitelist.includes(row.tokenId) ? '' : 'text-muted')
                    }
                    fill={userWhitelist.includes(row.tokenId) ? '#FFD700' : 'none'}
                    strokeWidth={userWhitelist.includes(row.tokenId) ? 0 : 2}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!authenticated || !userKey) return;
                      userWhitelist.includes(row.tokenId)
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
                  {(row.src === 'funnelv3' || row.src === 'funnelv3hip1') && !prefersReducedMotion && (
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12"
                      initial={{ x: '-120%' }}
                      animate={{ x: ['-120%', '400%'] }}
                      transition={{
                        duration: 2.6,
                        repeat: Infinity,
                        repeatDelay: 1.2,
                        ease: 'easeInOut',
                      }}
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
        );
      },
    },

    {
      key: 'liq',
      header: (
        <RangeFilter
          filter={liqFilter}
          onFilterChange={setLiqFilter}
          header="LIQ"
          title="Total Liquidity ($)"
          unit="K"
          presets={[
            { label: '>10K', min: 10000, max: null },
            { label: '>100K', min: 100000, max: null },
            { label: '>300K', min: 300000, max: null },
          ]}
        />
      ),
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (liq: any) => <span className="text-sm font-medium">{liq.val}</span>,
      sorter: (a, b) => sortWithNA(a.liq.raw, b.liq.raw, 'asc'),
    },
    {
      key: 'mcap',
      header: (
        <RangeFilter
          filter={mcapFilter}
          onFilterChange={setMcapFilter}
          header="MCAP"
          title="Market Cap ($)"
          unit="M"
          presets={[
            { label: '>5M', min: 5000000, max: null },
            { label: '>10M', min: 10000000, max: null },
            { label: '>50M', min: 50000000, max: null },
          ]}
        />
      ),
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (mcap: { val: string; raw: number }) =>
        mcap.raw === 0 ? <InlineShimmer /> : <span className="text-sm font-medium">{mcap.val}</span>,
      sorter: (a, b) => sortWithNA(a.mcap.raw, b.mcap.raw, 'asc'),
    },
    {
      key: 'holders',
      header: (
        <RangeFilter
          filter={holderFilter}
          onFilterChange={setHolderFilter}
          header="HOLDERS"
          title="Total Holders"
          presets={[
            { label: '>100', min: 100, max: null },
            { label: '>500', min: 500, max: null },
            { label: '>1000', min: 1000, max: null },
          ]}
        />
      ),
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (h: { val: string }) =>
        h.val === 'N/A' ? <InlineShimmer /> : <span className="text-sm font-medium">{h.val}</span>,
      sorter: (a, b) => sortWithNA(a.holders.raw, b.holders.raw, 'asc'),
    },
    {
      key: 'tx24hCount',
      header: (
        <RangeFilter
          filter={txn24HrFilter}
          onFilterChange={setTxn24HrFilter}
          header="24H TXS"
          title="24H Transactions"
          unit="TXS"
          presets={[
            { label: '>100', min: 100, max: null },
            { label: '>500', min: 500, max: null },
            { label: '>1000', min: 1000, max: null },
          ]}
        />
      ),
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (_: any, r: TrendingRow) => <span className="text-sm font-medium">{r.tx24hCount.val}</span>,
      sorter: (a, b) => sortWithNA(a.tx24hCount.raw, b.tx24hCount.raw, 'asc'),
    },
    {
      key: 'vol24h',
      header: (
        <RangeFilter
          filter={vol24HrFilter}
          onFilterChange={setVol24HrFilter}
          header="24H VOL"
          title="24H Volume ($)"
          unit="K"
          presets={[
            { label: '>100K', min: 100000, max: null },
            { label: '>500K', min: 500000, max: null },
            { label: '>1M', min: 1000000, max: null },
          ]}
        />
      ),
      sortable: true,
      width: '1fr',
      align: 'center',
      render: (v: { val: string }) => <span className="text-sm font-medium text-[#FBFF00]">${v.val}</span>,
      sorter: (a, b) => sortWithNA(a.vol24h.raw, b.vol24h.raw, 'asc'),
    },
    {
      key: 'price',
      header: 'PRICE',
      width: '1fr',
      align: 'center',
      sortable: true,
      render: (p: any) => <span className="text-sm font-medium text-white">${p.val}</span>,
      sorter: (a, b) => sortWithNA(a.price.raw, b.price.raw, 'asc'),
    },
    // {
    //   key: 'audit',
    //   header: 'Audit Log',
    //   width: '1.2fr',
    //   align: 'center',
    //   render: (_: any, r: TrendingRow) => (
    //     <div className="w-full h-full flex items-center justify-center">
    //       <AuditCell tokenId={r.tokenId} />
    //     </div>
    //   ),
    // },
    {
      key: 'pctChange',
      header: (
        <TimeframeFilter
          selectedTimeframe={selectedTimeframe}
          onTimeframeChange={setSelectedTimeframe}
        />
      ),
      sortable: true,
      width: '0.8fr',
      align: 'right',
      render: (_: any, r: TrendingRow) => {
        const sel = selectedTimeframe === '5M' ? r.pct5M : selectedTimeframe === '1H' ? r.pct1H : r.pct1M;
        if (sel.loading) return sel.val;

        return <span className={`text-sm font-medium ${sel.color}`}>{sel.val}</span>;
      },
      sorter: (a, b) => {
        const av = selectedTimeframe === '5M' ? a.pct5M.raw : selectedTimeframe === '1H' ? a.pct1H.raw : a.pct1M.raw;
        const bv = selectedTimeframe === '5M' ? b.pct5M.raw : selectedTimeframe === '1H' ? b.pct1H.raw : b.pct1M.raw;
        return sortWithNA(av, bv, 'asc');
      },
    },
    {
      key: 'action',
      header: 'ACTION',
      width: '1.2fr',
      align: 'partiallyRight',
      render: (_: any, r: TrendingRow) => {
        const isSwap = swappingTokenId === r.id;
        return (
          <div className="flex items-center justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (hasPositiveBuyAmount) {
                  handleSwapToken(r);
                } else {
                  navigateToToken(r);
                }
              }}
              disabled={isAnyTokenSwapping}
              className={`rounded-default inline-flex items-center justify-between gap-1 px-2 py-1 text-xs font-medium transition-all ${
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
                    className="h-4 w-4"
                  />
                  {hasPositiveBuyAmount && buyAmount && (
                    <span className="text-sm font-bold text-black">{formatTokenValue(+buyAmount, '0.00', 3, 2)}</span>
                  )}
                  <span className="text-sm font-bold text-black">{hasPositiveBuyAmount ? 'HYPE' : 'BUY'}</span>
                </>
              )}
            </button>
          </div>
        );
      },
    },
  ];

  if (trendingLoading && tableData.length === 0)
    return (
      <TrendingTokensTableSkeleton
        rows={25}
        className="h-full w-full"
        headerClassName="bg-black bg-opacity-20"
        maxHeight="100vh"
      />
    );

  if (error) return <div className="p-4 text-center text-red-500">Error loading trending pools: {error.message}</div>;

  return (
    <Table
      columns={columns}
      data={tableData}
      className="h-full w-full"
      headerClassName="bg-black bg-opacity-20"
      maxHeight="h-full"
      onRowClick={(r) => navigateToToken(r)}
      emptyState={<TableEmptyState message="No Trending Pools Found." />}
    />
  );
};
