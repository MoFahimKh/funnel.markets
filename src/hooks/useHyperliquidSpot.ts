import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

const HL_API_URL = 'https://api-ui.hyperliquid.xyz/info';
const HL_WS_URL = 'wss://api-ui.hyperliquid.xyz/ws';
const HL_INFO_URL = 'https://api-ui.hyperliquid.xyz/info';

async function fetchTickSizeFromBook(coin: string) {
  try {
    const res = await fetch(HL_INFO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'l2Book', coin }),
    });

    const book = await res.json();
    const levels: any[] = [...(book?.levels?.[0] ?? []), ...(book?.levels?.[1] ?? [])];
    const pxs = levels.map((l) => Number(l?.px ?? l?.p ?? l?.[0])).filter((x) => Number.isFinite(x));
    const uniq = Array.from(new Set(pxs)).sort((a, b) => a - b);

    let minDiff = Infinity;
    for (let i = 1; i < uniq.length; i++) {
      const d = uniq[i] - uniq[i - 1];
      if (d > 0 && d < minDiff) minDiff = d;
    }

    if (!Number.isFinite(minDiff) || minDiff <= 0) return 0.01;
    return Number(minDiff.toFixed(12));
  } catch {
    return 0.01;
  }
}

type SpotMeta = {
  token: any;
  quoteToken: any;
  pair: any;
  pairId: string;
  initialCtx?: any;
};

export function useHyperliquidSpotLive(ticker: string) {
  const searchParams = useSearchParams();
  const quote = (searchParams?.get('quote') || 'USDC').toUpperCase();

  const [meta, setMeta] = useState<SpotMeta | null>(null);
  const [ctx, setCtx] = useState<any>(null);
  const [tickSize, setTickSize] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  // 1) One-time REST: resolve ticker+quote -> pairId
  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      try {
        setMeta(null);
        setCtx(null);
        setTickSize(null);

        const res = await fetch(HL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'spotMetaAndAssetCtxs' }),
        });

        const [metaData, contexts] = await res.json();

        const baseToken = metaData.tokens.find((t: any) => t.name === ticker);
        const quoteToken = metaData.tokens.find((t: any) => t.name === quote);

        let pair = metaData.universe.find((u: any) => u.name === `${ticker}/${quote}`);

        if (!pair && baseToken && quoteToken) {
          pair = metaData.universe.find(
            (u: any) => u.tokens?.[0] === baseToken.index && u.tokens?.[1] === quoteToken.index,
          );
        }

        if (!pair && baseToken) {
          pair = metaData.universe.find((u: any) => u.tokens?.[0] === baseToken.index && u.tokens?.[1] === 0);
        }

        if (!pair) throw new Error(`No spot pair found for ${ticker}/${quote}`);

        const pairId = `@${pair.index}`;

        fetchTickSizeFromBook(pairId)
          .then((ts) => {
            if (!cancelled) setTickSize(ts);
          })
          .catch(() => {
            if (!cancelled) setTickSize(0.01);
          });

        const initialCtx =
          contexts?.find((c: any) => c.coin === pairId)?.ctx ?? contexts?.find((c: any) => c.coin === pairId);

        if (cancelled) return;

        setMeta({ token: baseToken, quoteToken, pair, pairId, initialCtx });
        if (initialCtx) setCtx(initialCtx);
      } catch (e) {
        console.error('Failed to fetch HL Spot Meta', e);
      }
    }

    loadMeta();
    return () => {
      cancelled = true;
    };
  }, [ticker, quote]);

  // 2) WS: Subscribe to real-time updates
  useEffect(() => {
    if (!meta?.pairId) return;

    wsRef.current?.close();

    const ws = new WebSocket(HL_WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      // CORRECT: Subscribe using 'activeAssetCtx' (Documentation Item 15)
      ws.send(
        JSON.stringify({
          method: 'subscribe',
          subscription: { type: 'activeAssetCtx', coin: meta.pairId },
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        // CORRECT: Listen for 'activeSpotAssetCtx' OR 'activeAssetCtx'
        // Spot assets often return on the specific 'activeSpotAssetCtx' channel.
        if (
          (msg.channel === 'activeSpotAssetCtx' || msg.channel === 'activeAssetCtx') &&
          msg.data?.coin === meta.pairId
        ) {
          setCtx(msg.data.ctx);
        }
      } catch (e) {
        console.error(e);
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws) wsRef.current = null;
    };

    return () => {
      ws.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [meta?.pairId]);

  return useMemo(() => {
    if (!meta || !ctx) return null;

    const mark = Number(ctx.markPx);
    const prevDay = Number(ctx.prevDayPx);
    const dayNtlVlm = Number(ctx.dayNtlVlm);

    const circulatingSupply = Number(ctx.circulatingSupply ?? 0);
    const marketCap = Number.isFinite(mark) ? mark * circulatingSupply : 0;

    const changeAbs = mark - prevDay;
    const changePct = prevDay > 0 ? (changeAbs / prevDay) * 100 : 0;

    return {
      symbol: `${ticker}/${quote}`,
      baseSymbol: ticker,
      quoteSymbol: quote,

      pairId: meta.pairId,
      tokenId: meta.token?.tokenId || null,

      mark: Number.isFinite(mark) ? mark : 0,
      changeAbs: Number.isFinite(changeAbs) ? changeAbs : 0,
      changePct: Number.isFinite(changePct) ? changePct : 0,

      volume24h: Number.isFinite(dayNtlVlm) ? dayNtlVlm : 0,
      marketCap: Number.isFinite(marketCap) ? marketCap : 0,

      address:
        ticker === 'HYPE' ? '0x5555555555555555555555555555555555555555' : meta.token?.evmContract?.address || '',

      decimals: meta.token?.szDecimals,
      szDecimals: Number(meta.token?.szDecimals ?? 0),

      tickSize: tickSize ?? 0.01,
      pair: meta.pair,
      token: meta.token,
      quoteToken: meta.quoteToken,
    };
  }, [meta, ctx, ticker, quote, tickSize]);
}

export type HyperliquidSpotLiveData = ReturnType<typeof useHyperliquidSpotLive>;
