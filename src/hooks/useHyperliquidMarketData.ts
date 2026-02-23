'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const HL_WS_URL = 'wss://api-ui.hyperliquid.xyz/ws';

export type HLOrder = {
  price: string;
  amount: string;
  total: string;
  depthPercent: number;
};

export type HLTrade = {
  time: string;
  price: string;
  amount: string;
  total: string;
  type: 'buy' | 'sell';
  hash: string;
};

// Helper: Calculate the best nSigFigs to request from server
function getSubscriptionSigFigs(price: number, grouping: number): number {
  if (!price || price <= 0) return 4;
  const priceDigits = Math.floor(Math.log10(price)) + 1;
  const groupingDecimals = Math.max(0, -Math.floor(Math.log10(grouping)));
  const idealSigFigs = priceDigits + groupingDecimals;
  return Math.min(5, Math.max(2, idealSigFigs));
}

export function useHyperliquidMarketData(
  pairId: string | undefined,
  grouping: number,
  markPrice: number = 0,
  denomination: 'base' | 'quote' = 'base', // New Parameter
) {
  const [rawLevels, setRawLevels] = useState<{ bids: any[]; asks: any[] }>({ bids: [], asks: [] });
  const [trades, setTrades] = useState<HLTrade[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const nSigFigs = useMemo(() => getSubscriptionSigFigs(markPrice, grouping), [markPrice, grouping]);

  useEffect(() => {
    if (!pairId) return;

    wsRef.current?.close();
    const ws = new WebSocket(HL_WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'l2Book', coin: pairId, nSigFigs: nSigFigs },
        }),
      );
      ws.send(
        JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'trades', coin: pairId },
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.channel === 'l2Book' && msg.data?.levels) {
          setRawLevels({ bids: msg.data.levels[0], asks: msg.data.levels[1] });
        }
        if (msg.channel === 'trades') {
          const incoming = (msg.data ?? []).map(
            (t: any): HLTrade => ({
              hash: t.hash || `${t.time}-${t.tid}`,
              time: new Date(t.time).toLocaleTimeString([], {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
              price: t.px,
              amount: t.sz,
              total: (Number(t.px) * Number(t.sz)).toFixed(2),
              type: t.side === 'B' ? 'buy' : 'sell',
            }),
          );
          setTrades((prev) => [...incoming, ...prev].slice(0, 50));
        }
      } catch (e) {
        console.error(e);
      }
    };

    return () => ws.close();
  }, [pairId, nSigFigs]);

  // Aggregation Logic
  const bookData = useMemo(() => {
    const displayDecimals = Math.max(0, -Math.floor(Math.log10(grouping)));

    const aggregate = (levels: any[], isBid: boolean) => {
      const map = new Map<string, number>();

      levels.forEach((l) => {
        const px = Number(l.px);
        const sz = Number(l.sz);

        const value = denomination === 'base' ? sz : px * sz;

        let bucketPrice = 0;
        if (isBid) {
          bucketPrice = Math.floor(Number((px / grouping).toFixed(6))) * grouping;
        } else {
          bucketPrice = Math.ceil(Number((px / grouping).toFixed(6))) * grouping;
        }

        const key = bucketPrice.toFixed(displayDecimals);
        map.set(key, (map.get(key) || 0) + value);
      });

      return Array.from(map.entries())
        .map(([price, amount]) => ({ price: parseFloat(price), amount }))
        .sort((a, b) => (isBid ? b.price - a.price : a.price - b.price));
    };

    const aggAsks = aggregate(rawLevels.asks, false);
    const aggBids = aggregate(rawLevels.bids, true);

    let askCum = 0;
    const finalAsks = aggAsks.slice(0, 25).map((r) => {
      askCum += r.amount;
      return {
        price: r.price.toFixed(displayDecimals),
        amount:
          denomination === 'base'
            ? r.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
            : r.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
        total: askCum.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
        rawTotal: askCum,
      };
    });

    let bidCum = 0;
    const finalBids = aggBids.slice(0, 25).map((r) => {
      bidCum += r.amount;
      return {
        price: r.price.toFixed(displayDecimals),
        amount:
          denomination === 'base'
            ? r.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
            : r.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
        total: bidCum.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
        rawTotal: bidCum,
      };
    });

    const maxDepth = Math.max(askCum, bidCum);

    const formatRow = (r: any) => ({
      ...r,
      depthPercent: maxDepth > 0 ? (r.rawTotal / maxDepth) * 100 : 0,
    });

    let spread = '—';
    let spreadPercent = '—';
    if (finalAsks.length && finalBids.length) {
      const bestAsk = Number(finalAsks[0].price);
      const bestBid = Number(finalBids[0].price);
      if (bestAsk > 0 && bestBid > 0) {
        const s = bestAsk - bestBid;
        spread = s.toFixed(displayDecimals);
        spreadPercent = `${((s / bestAsk) * 100).toFixed(2)}%`;
      }
    }

    return {
      asks: finalAsks.map(formatRow),
      bids: finalBids.map(formatRow),
      spread,
      spreadPercent,
    };
  }, [rawLevels, grouping, denomination]);

  return { ...bookData, trades };
}
