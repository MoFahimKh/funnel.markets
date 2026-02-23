//@ts-nocheck
'use client';

import { useCallback, useEffect, useId, useRef } from 'react';

interface TVChartWidgetProps {
  tokenSymbol: string;
  ticker: string;
}

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_WS_URL = 'wss://api-ui.hyperliquid.xyz/ws';

const INTERVAL_MAP: Record<string, string> = {
  '1': '1m',
  '5': '5m',
  '15': '15m',
  '60': '1h',
  '240': '4h',
  D: '1d',
  '1D': '1d',
};

export default function TVChartWidget({ tokenSymbol, ticker }: TVChartWidgetProps) {
  const uniqueIdPart = useId();
  const containerId = `tv_chart_${uniqueIdPart.replace(/:/g, '')}`;
  const widgetRef = useRef<any>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const createDatafeed = useCallback(() => {
    return {
      onReady: (cb) => {
        setTimeout(
          () =>
            cb({
              supported_resolutions: ['1', '5', '15', '60', '240', 'D'],
              supports_marks: false,
              supports_timescale_marks: false,
              supports_time: true,
            }),
          0,
        );
      },
      resolveSymbol: (symbolName, cb) => {
        setTimeout(
          () =>
            cb({
              name: symbolName,
              full_name: symbolName,
              ticker: symbolName,
              type: 'crypto',
              session: '24x7',
              exchange: 'Hyperliquid',
              timezone: 'Etc/UTC',
              format: 'price',
              pricescale: 10000,
              minmov: 1,
              has_intraday: true,
              supported_resolutions: ['1', '5', '15', '60', '240', 'D'],
              data_status: 'streaming',
            }),
          0,
        );
      },
      getBars: async (symbolInfo, resolution, periodParams, onHistoryCallback, onErrorCallback) => {
        const hlInterval = INTERVAL_MAP[resolution] || '1h';

        try {
          const response = await fetch(HL_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'candleSnapshot',
              req: {
                coin: `${tokenSymbol}`,
                interval: hlInterval,
                startTime: periodParams.from * 1000,
                endTime: periodParams.to * 1000,
              },
            }),
          });

          const data = await response.json();
          if (!data || data.length === 0) {
            onHistoryCallback([], { noData: true });
            return;
          }

          const bars = data
            .map((c: any) => ({
              time: c.t,
              open: parseFloat(c.o),
              high: parseFloat(c.h),
              low: parseFloat(c.l),
              close: parseFloat(c.c),
              volume: parseFloat(c.v),
            }))
            .sort((a, b) => a.time - b.time);

          onHistoryCallback(bars, { noData: false });
        } catch (error) {
          onErrorCallback(error);
        }
      },
      subscribeBars: (symbolInfo, resolution, onRealtimeCallback, subscribeUID) => {
        const hlInterval = INTERVAL_MAP[resolution] || '1h';

        if (wsRef.current) wsRef.current.close();

        wsRef.current = new WebSocket(HL_WS_URL);
        wsRef.current.onopen = () => {
          wsRef.current?.send(
            JSON.stringify({
              method: 'subscribe',
              subscription: { type: 'candles', coin: tokenSymbol, interval: hlInterval },
            }),
          );
        };

        wsRef.current.onmessage = (event) => {
          const message = JSON.parse(event.data);
          if (message.channel === 'candles' && message.data.s === tokenSymbol) {
            const candle = message.data;
            onRealtimeCallback({
              time: candle.t,
              open: parseFloat(candle.o),
              high: parseFloat(candle.h),
              low: parseFloat(candle.l),
              close: parseFloat(candle.c),
              volume: parseFloat(candle.v),
            });
          }
        };
      },
      unsubscribeBars: () => {
        if (wsRef.current) {
          wsRef.current.close();
          wsRef.current = null;
        }
      },
    };
  }, [tokenSymbol]);

  const THEME_BG = '#0D0D0E';

  useEffect(() => {
    let alive = true;
    const initChart = async () => {
      if (!window.TradingView) {
        const script = document.createElement('script');
        script.src = '/charting_library/charting_library.js';
        script.async = true;
        document.head.appendChild(script);
        await new Promise((resolve) => (script.onload = resolve));
      }

      if (!alive) return;

      widgetRef.current = new window.TradingView.widget({
        symbol: ticker,
        interval: '60',
        container: containerId,
        library_path: '/charting_library/',
        datafeed: createDatafeed(),
        locale: 'en',
        theme: 'Dark',
        autosize: true,
        disabled_features: [
          'header_symbol_search',
          'header_compare',
          'display_market_status',
          'symbol_info',
          'timeframes_toolbar',
          'use_localstorage_for_settings', // ADDED THIS TO PREVENT CACHED OVERRIDES
        ],
        overrides: {
          'paneProperties.background': THEME_BG,
          'paneProperties.backgroundType': 'solid',
        },
      });

      widgetRef.current.onChartReady(() => {
        widgetRef.current.setCSSCustomProperty('--tv-color-pane-background', THEME_BG);
      });
    };

    initChart();

    return () => {
      alive = false;
      if (widgetRef.current) widgetRef.current.remove();
    };
  }, [tokenSymbol, containerId]);

  return (
    <div className="relative h-full w-full">
      <div
        id={containerId}
        className="h-full w-full"
      />
    </div>
  );
}
