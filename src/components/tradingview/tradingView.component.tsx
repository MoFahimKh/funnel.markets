//@ts-nocheck
'use client';

import {
  GET_V2_TOKEN_CHART_BARS,
  GET_V2_TOKEN_CHART_BARS_FIVE_MINUTE,
  GET_V2_TOKEN_CHART_BARS_ONE_MINUTE,
  GET_V3_TOKEN_CHART_BARS,
  GET_V3_TOKEN_CHART_BARS_FIVE_MINUTE,
  GET_V3_TOKEN_CHART_BARS_ONE_MINUTE,
  GET_WALLET_BUY_AND_SELLS_V2,
  GET_WALLET_BUYS_V3,
  GET_WALLET_SELLS_V3,
} from '@/app/graphql/queries';
import { useChartRefreshStore } from '@/app/stores/chartStore';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import useIsMobile from '@/hooks/useIsMobile';
import { envoiClient } from '@/lib/apolloClient';
import { formatPriceWithSubscript } from '@/utils/formatNumbers';
import { DocumentNode } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';
import { useCallback, useEffect, useId, useMemo, useRef } from 'react';

interface TVChartWidgetProps {
  tokenId: string | null;
  tokenSymbol: string;
  dataSourceType: 'v2' | 'v3';
  poolAddress: string | null;
}
interface ChartBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}
interface SubgraphBarData {
  id: string;
  hourStartUnix?: string;
  startTimestamp?: string;
  periodStartUnix?: string;
  date?: string;
  open?: string;
  high?: string;
  low?: string;
  close?: string;
  priceUSD?: string;
  volumeUSD?: string;
  dailyVolumeUSD?: string;
  hourlyVolumeUSD?: string;
  fiveMinuteVolumeUSD?: string;
  oneMinuteVolumeUSD?: string;
  token0OpenUsd?: string;
  token1OpenUsd?: string;
  token0HighUsd?: string;
  token1HighUsd?: string;
  token0LowUsd?: string;
  token1LowUsd?: string;
  token0CloseUsd?: string;
  token1CloseUsd?: string;
  token0OpenUSD?: string;
  token1OpenUSD?: string;
  token0HighUSD?: string;
  token1HighUSD?: string;
  token0LowUSD?: string;
  token1LowUSD?: string;
  token0CloseUSD?: string;
  token1CloseUSD?: string;
  token0Price?: string;
  token1Price?: string;
}

const pickSide = (b: SubgraphBarData, is0: boolean, f: 'Open' | 'High' | 'Low' | 'Close' | 'Price'): number => {
  const prefix = is0 ? 'token0' : 'token1';
  return +((b as any)[`${prefix}${f}USD`] ?? (b as any)[`${prefix}${f}Usd`] ?? (b as any)[`${prefix}${f}`] ?? 0);
};

export default function TVChartWidget({ tokenId, tokenSymbol, dataSourceType, poolAddress }: TVChartWidgetProps) {
  const uniqueIdPart = useId();
  const containerId = `tv_chart_${uniqueIdPart.replace(/:/g, '')}`;
  const refreshCounter = useChartRefreshStore((s) => s.refreshCounter);
  const { ready, authenticated, user } = usePrivy();

  const isMobile = useIsMobile();

  const walletAddress = useMemo(() => {
    if (!ready || !authenticated) return null;
    return user?.wallet?.address ?? null;
  }, [ready, authenticated, user]);

  const walletAddressSells = useMemo(() => {
    if (!ready || !authenticated) return null;
    return user?.wallet?.address?.toLowerCase() ?? null;
  }, [ready, authenticated, user]);

  const tokenStore = useTokenDetailsStore((s) => (s.details as any)[0]);

  const isToken0 = useMemo(() => {
    if (!tokenStore?.token0?.id || !tokenId) return true;
    return tokenStore.token0.id.toLowerCase() === tokenId.toLowerCase();
  }, [tokenStore, tokenId]);

  const widgetRef = useRef<any>(null);
  const chartRef = useRef<any>(null);
  const dataReady = useRef(false);

  const avgBuyLineRef = useRef<{ id: string } | null>(null);
  const avgSellLineRef = useRef<{ id: string } | null>(null);
  const avgBuyTokenRef = useRef(0);
  const avgSellTokenRef = useRef(0);
  const chartHistoryRef = useRef({});

  useEffect(() => {
    chartHistoryRef.current = {};
  }, [poolAddress, tokenId]);

  const getActivePoolSrc = () => {
    if (typeof window === 'undefined') return 'uniV3';
    return localStorage.getItem('ACTIVE_POOL_SRC') || 'uniV3';
  };

  // const apolloClient = useMemo(() => {

  //   const activeSrc = getActivePoolSrc();
  //   switch (activeSrc) {

  //       return envoiClient;
  //   }
  // }, [dataSourceType, poolAddress, tokenId]);

  const createDatafeed = useCallback(
    () => ({
      onReady: (cb) =>
        setTimeout(
          () =>
            cb({
              supported_resolutions: ['60', 'D', '1', '5'],
              supports_marks: true,
              supports_timescale_marks: false,
              supports_time: true,
            }),
          0,
        ),
      resolveSymbol: (sym, cb) =>
        setTimeout(
          () =>
            cb({
              name: sym,
              full_name: sym,
              base_name: [sym],
              ticker: sym,
              type: 'crypto',
              session: '24x7',
              exchange: 'DEX',
              timezone: 'Etc/UTC',
              format: 'price',
              pricescale: 1e5,
              minmov: 1,
              has_intraday: true,
              has_daily: true,
              supported_resolutions: ['60', 'D', '1', '5'],
              volume_precision: 2,
              data_status: 'streaming',
            }),
          0,
        ),
      getBars: async (_sym, res, period, onHistory, onError) => {
        if (!poolAddress) return onHistory([], { noData: true });

        let query: DocumentNode;
        let rootKey = '';
        const isV2 = dataSourceType === 'v2';

        if (isV2) {
          if (res === '1') {
            query = GET_V2_TOKEN_CHART_BARS_ONE_MINUTE;
            rootKey = 'pairOneMinuteData';
          } else if (res === '5') {
            query = GET_V2_TOKEN_CHART_BARS_FIVE_MINUTE;
            rootKey = 'pairFiveMinuteData';
          } else {
            query = GET_V2_TOKEN_CHART_BARS;
            if (['D', '1D', 'W', 'M'].includes(res)) rootKey = 'pairDayData';
            else if (['60', '240'].includes(res)) rootKey = 'pairHourData';
            else return onHistory([], { noData: true });
          }
        } else {
          if (res === '1') {
            query = GET_V3_TOKEN_CHART_BARS_ONE_MINUTE;
            rootKey = 'poolOneMinuteData';
          } else if (res === '5') {
            query = GET_V3_TOKEN_CHART_BARS_FIVE_MINUTE;
            rootKey = 'poolFiveMinuteData';
          } else {
            query = GET_V3_TOKEN_CHART_BARS;
            if (['D', '1D', 'W', 'M'].includes(res)) rootKey = 'poolDayData';
            else if (['60', '240'].includes(res)) rootKey = 'poolHourData';
            else return onHistory([], { noData: true });
          }
        }

        let fromTimestamp = period.from;
        if (res === '5' || res === '1') {
          const now = Math.floor(Date.now() / 1000);
          fromTimestamp = res === '5' ? now - 10 * 24 * 60 * 60 : now - 5 * 24 * 60 * 60;
        }

        const vars = {
          poolId: poolAddress,
          fromTimestamp,
          toTimestamp: period.to,
        };

        try {
          const { data } = await envoiClient.query({
            query,
            variables: vars,
            fetchPolicy: 'network-only',
          });

          const poolOrPairData = isV2 ? data?.Pair?.[0] || data?.pair : data?.Pool?.[0] || data?.pool;
          const container = data[rootKey] || poolOrPairData?.[rootKey] || [];

          const getVolume = (b: any) =>
            +(
              b.dailyVolumeUSD ??
              b.hourlyVolumeUSD ??
              b.fiveMinuteVolumeUSD ??
              b.oneMinuteVolumeUSD ??
              b.volumeUSD ??
              0
            );

          const bars: ChartBar[] = (container as SubgraphBarData[])
            .flatMap((b) => {
              const open = pickSide(b, isToken0, 'Open');
              const close = pickSide(b, isToken0, 'Close') || pickSide(b, isToken0, 'Price');
              const high = pickSide(b, isToken0, 'High') || Math.max(open, close);
              const low = pickSide(b, isToken0, 'Low') || Math.min(open, close);
              if (!open || !close) return [];
              const t = +(b.periodStartUnix || b.hourStartUnix || b.startTimestamp || b.date || 0) * 1000;
              if (!t) return [];
              return [{ time: t, open, high, low, close, volume: getVolume(b) }];
            })
            .sort((a, b) => a.time - b.time);

          if (bars.length > 0) {
            const newerBatchAnchorBar = (chartHistoryRef.current as any)[res];
            const currentBatchNewestBar = bars[bars.length - 1];
            if (newerBatchAnchorBar && newerBatchAnchorBar.time > currentBatchNewestBar.time) {
              currentBatchNewestBar.close = newerBatchAnchorBar.open;
            }
            (chartHistoryRef.current as any)[res] = bars[0];
          }

          for (let i = 1; i < bars.length; i++) {
            const prev = bars[i - 1];
            const curr = bars[i];
            curr.open = prev.close;
            curr.high = Math.max(curr.high, curr.open);
            curr.low = Math.min(curr.low, curr.open);
          }

          onHistory(bars, { noData: bars.length === 0 });
        } catch (e) {
          onError(e);
        }
      },

      getMarks: async (_sym, _from, _to, onCB, onErr) => {
        if (!tokenId || !poolAddress || !walletAddress) return onCB([]);
        try {
          const client = envoiClient;
          const marks: any[] = [];
          const seen = { buy: new Set<number>(), sell: new Set<number>() };
          const gqlFor = (side: 'buy' | 'sell'): DocumentNode =>
            dataSourceType === 'v3'
              ? side === 'buy'
                ? GET_WALLET_BUYS_V3
                : GET_WALLET_SELLS_V3
              : GET_WALLET_BUY_AND_SELLS_V2;
          const qtyFn = (side: 'buy' | 'sell') => (s: any) => {
            const isT0 = s.token0.id.toLowerCase() === tokenId?.toLowerCase();
            if (dataSourceType === 'v3') {
              const q = isT0 ? Number(s.amount0) : Number(s.amount1);
              return side === 'buy' ? -q : q;
            }
            const q = isT0 ? Number(s.amount0Out) - Number(s.amount0In) : Number(s.amount1Out) - Number(s.amount1In);
            return side === 'buy' ? q : -q;
          };
          const proc = async (side: 'buy' | 'sell', clr: 'green' | 'red', lbl: string) => {
            let skip = 0;
            while (true) {
              const { data } = await client.query({
                query: gqlFor(side),
                variables: {
                  poolAddr: poolAddress,
                  wallet: side === 'buy' ? walletAddress : walletAddressSells,
                  skip,
                  first: 1000,
                },
                fetchPolicy: 'network-only',
              });
              console.log('pool address for charts', poolAddress);
              const swaps = data?.swaps ?? data?.Swap ?? [];
              if (!swaps.length) break;
              swaps.forEach((s: any) => {
                const qty = qtyFn(side)(s);
                if (qty <= 0) return;
                const ts = +s.timestamp;
                if (seen[side].has(ts)) return;
                seen[side].add(ts);
                const price = s.amountUSD && +s.amountUSD > 0 ? +s.amountUSD / Math.abs(qty) : 0;
                if (price <= 0) return;
                marks.push({
                  id: `${side}_${ts}`,
                  time: ts,
                  color: clr,
                  label: lbl,
                  labelFontColor: '#fff',
                  minSize: isMobile ? 16 : 20,
                  text: `${side === 'buy' ? 'Bought' : 'Sold'} ${formatPriceWithSubscript(
                    Math.abs(qty),
                  )} ${tokenSymbol} at $${price.toFixed(4)}`,
                });
              });
              skip += swaps.length;
              if (swaps.length < 1000) break;
            }
          };
          await Promise.all([proc('buy', 'green', 'B'), proc('sell', 'red', 'S')]);
          onCB(marks);
        } catch (e) {
          onErr(e);
        }
      },
      subscribeBars: () => {},
      unsubscribeBars: () => {},
    }),
    [poolAddress, dataSourceType, isToken0, tokenId, walletAddress, tokenSymbol, isMobile],
  );

  const fetchAvgPrice = useCallback(
    async (gqlDoc: DocumentNode, qtySel: (s: any) => number) => {
      const client = envoiClient;
      let vAcc = 0,
        qAcc = 0,
        skip = 0;
      while (true) {
        const { data } = await client.query({
          query: gqlDoc,
          variables: {
            poolAddr: poolAddress,
            wallet: walletAddress,
            skip,
            first: 1000,
          },
          fetchPolicy: 'network-only',
        });
        const swaps = data?.swaps ?? data?.Swap ?? [];
        if (!swaps.length) break;
        swaps.forEach((s: any) => {
          const q = qtySel(s);
          if (q <= 0) return;
          const p = s.amountUSD && +s.amountUSD > 0 ? +s.amountUSD / Math.abs(q) : 0;
          if (p > 0) {
            vAcc += p * Math.abs(q);
            qAcc += Math.abs(q);
          }
        });
        skip += swaps.length;
        if (swaps.length < 1000) break;
      }
      return qAcc > 0 ? vAcc / qAcc : null;
    },
    [dataSourceType, poolAddress, walletAddress],
  );

  const drawAvgLine = useCallback(
    (side: 'buy' | 'sell', hex: string, ref, tokenRef) => {
      if (!poolAddress || !walletAddress || !chartRef.current) return;
      const gqlFor = (side: 'buy' | 'sell'): DocumentNode =>
        dataSourceType === 'v3'
          ? side === 'buy'
            ? GET_WALLET_BUYS_V3
            : GET_WALLET_SELLS_V3
          : GET_WALLET_BUY_AND_SELLS_V2;
      const qtyFn = (side: 'buy' | 'sell') => (s: any) => {
        const isT0 = s.token0.id.toLowerCase() === tokenId?.toLowerCase();
        if (dataSourceType === 'v3') {
          const q = isT0 ? Number(s.amount0) : Number(s.amount1);
          return side === 'buy' ? -q : q;
        }
        const q = isT0 ? Number(s.amount0Out) - Number(s.amount0In) : Number(s.amount1Out) - Number(s.amount1In);
        return side === 'buy' ? q : -q;
      };
      const run = ++tokenRef.current;
      const removeSafe = (id?: any) => {
        if (id)
          try {
            chartRef.current.removeEntity(id);
          } catch {}
      };
      removeSafe(ref.current?.id);
      ref.current = null;
      fetchAvgPrice(gqlFor(side), qtyFn(side)).then((price) => {
        if (run !== tokenRef.current || price == null) return;
        const idObj = chartRef.current.createShape(
          { price },
          {
            shape: 'horizontal_line',
            text: `Average ${side === 'buy' ? 'Buy' : 'Sell'} Price`,
            lock: true,
            disableSelection: true,
            disableSave: true,
            overrides: {
              linecolor: hex,
              linestyle: 2,
              linewidth: 1,
              showLabel: true,
              textcolor: hex,
              fontsize: isMobile ? 8 : 10,
              horzLabelsAlign: 'left',
              vertLabelsAlign: 'middle',
            },
          },
        );
        const id = typeof idObj === 'string' ? idObj : idObj?.id;
        if (!id) return;
        if (run !== tokenRef.current) {
          removeSafe(id);
          return;
        }
        ref.current = { id };
      });
    },
    [fetchAvgPrice, poolAddress, walletAddress, dataSourceType, tokenId, isMobile],
  );

  useEffect(() => {
    if (!tokenId || !tokenSymbol) return;
    let alive = true;
    const load = async () => {
      if (!window.TradingView?.widget) {
        await new Promise<void>((ok, err) => {
          const sId = 'tv-lib';
          let s = document.getElementById(sId) as HTMLScriptElement | null;
          if (s && s.getAttribute('data-loaded')) return ok();
          if (s) {
            s.addEventListener(
              'load',
              () => {
                s.setAttribute('data-loaded', 'true');
                ok();
              },
              { once: true },
            );
            s.addEventListener('error', () => err(new Error()), { once: true });
          } else {
            s = document.createElement('script');
            s.id = sId;
            s.src = '/charting_library/charting_library.js';
            s.async = true;
            s.onload = () => {
              s.setAttribute('data-loaded', 'true');
              ok();
            };
            s.onerror = () => err(new Error());
            document.body.appendChild(s);
          }
        });
      }
      if (!alive) return;
      const datafeed = createDatafeed();
      widgetRef.current?.remove?.();

      // Mobile-specific disabled features
      const baseDisabledFeatures = [
        'header_symbol_search',
        'header_compare',
        'go_to_date',
        'use_localstorage_for_settings',
        'timeframes_toolbar',
        'popup_hints',
      ];

      const mobileDisabledFeatures = isMobile
        ? [...baseDisabledFeatures, 'left_toolbar', 'control_bar', 'border_around_the_chart']
        : baseDisabledFeatures;

      widgetRef.current = new window.TradingView.widget({
        symbol: tokenSymbol,
        interval: '60',
        container: containerId,
        library_path: '/charting_library/',
        datafeed,
        locale: 'en',
        theme: 'Dark',
        autosize: true,
        disabled_features: mobileDisabledFeatures,
        overrides: {
          'paneProperties.background': '#111214',
          'paneProperties.backgroundType': 'solid',
          // Mobile-specific font sizes
          'scalesProperties.fontSize': isMobile ? 10 : 12,
          'paneProperties.legendProperties.showSeriesTitle': !isMobile,
          'paneProperties.legendProperties.fontSize': isMobile ? 10 : 12,
        },
      });
      widgetRef.current.onChartReady(() => {
        chartRef.current = widgetRef.current.chart();
        dataReady.current = true;
        widgetRef.current.setCSSCustomProperty('--tv-color-pane-background', '#111214');
        drawAvgLine('buy', '#35de51', avgBuyLineRef, avgBuyTokenRef);
        drawAvgLine('sell', '#dc2626', avgSellLineRef, avgSellTokenRef);
      });
    };
    load();
    return () => {
      alive = false;
      dataReady.current = false;
      widgetRef.current?.remove();
      widgetRef.current = null;
      chartRef.current = null;
    };
  }, [tokenId, tokenSymbol, containerId, poolAddress, isToken0, createDatafeed, drawAvgLine, isMobile]);

  useEffect(() => {
    if (!dataReady.current || !chartRef.current) return;
    drawAvgLine('buy', '#35de51', avgBuyLineRef, avgBuyTokenRef);
    drawAvgLine('sell', '#dc2626', avgSellLineRef, avgSellTokenRef);
    chartRef.current.refreshMarks?.();
  }, [refreshCounter, drawAvgLine]);

  const handleZoom = useCallback((dir: 'in' | 'out') => {
    const chart = chartRef.current;
    const widget = widgetRef.current;
    const actionId = dir === 'in' ? 'chartZoomIn' : 'chartZoomOut';
    try {
      chart?.executeActionById?.(actionId);
    } catch {}
    try {
      widget?.executeActionById?.(actionId);
    } catch {}
  }, []);

  return (
    <div className="relative h-full w-full">
      <div
        id={containerId}
        className="border-default h-full w-full border-y"
      />
      {isMobile && (
        <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => handleZoom('in')}
            className="h-10 w-10 rounded-md border border-[#2b2c30] bg-[#1f2023] text-white shadow-sm active:scale-95">
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => handleZoom('out')}
            className="h-10 w-10 rounded-md border border-[#2b2c30] bg-[#1f2023] text-white shadow-sm active:scale-95">
            −
          </button>
        </div>
      )}
    </div>
  );
}
