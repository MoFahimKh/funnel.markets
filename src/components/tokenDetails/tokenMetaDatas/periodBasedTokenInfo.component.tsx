//@ts-nocheck
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { twMerge } from 'tailwind-merge';
import {
  useQuery,
  ApolloClient,
  NormalizedCacheObject,
  DocumentNode,
} from '@apollo/client';

import {
  GET_TOKEN_PERIOD_STATS_V2,
  GET_TOKEN_PERIOD_STATS_V3,
} from '@/app/graphql/queries';
import { envoiClient, newClientV2 } from '@/lib/apolloClient';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import { useParams } from 'next/navigation';

const TIMEFRAMES = ['1M', '5M', '1H', '24H'] as const;
type TimeFrame = (typeof TIMEFRAMES)[number];

const drawerVariants = {
  hidden: { opacity: 0, y: -12, height: 0 },
  visible: {
    opacity: 1,
    y: 0,
    height: 'auto',
    transition: { duration: 0.3, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    y: -12,
    height: 0,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
};

const fmtNum = (v: number | string | undefined, p = 0) =>
  isNaN(Number(v))
    ? '0'
    : Number(v).toLocaleString(undefined, {
        minimumFractionDigits: p,
        maximumFractionDigits: p,
      });

const fmtUsd = (v: number | string | undefined, p = 2, abbr = false) => {
  const n = Number(v);
  if (isNaN(n)) return '$0';
  if (abbr) {
    if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
    if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
    if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  }
  return (
    '$' +
    n.toLocaleString(undefined, {
      minimumFractionDigits: p,
      maximumFractionDigits: p,
    })
  );
};

const pct = (cur?: string, open?: string) => {
  const c = Number(cur),
    o = Number(open);
  return o > 0 ? ((c - o) / o) * 100 : undefined;
};

interface Bucket {
  open?: string;
  close?: string;
  volumeUSD?: string;
  dailyVolumeUSD?: string;
  hourlyVolumeUSD?: string;
  fiveMinuteVolumeUSD?: string;
  oneMinuteVolumeUSD?: string;
  buyVolumeUSD?: string;
  sellVolumeUSD?: string;
  txCount?: string;
  dailyTxns?: string;
  hourlyTxns?: string;
  fiveMinuteTxns?: string;
  oneMinuteTxns?: string;
  buyCount?: string;
  sellCount?: string;
  makers?: string;
  buyers?: string;
  sellers?: string;
}

interface Props {
  poolType: 'v2' | 'v3';
  poolId?: string;
}

export const PeriodBasedTokenInfo: React.FC<Props> = ({ poolType, poolId }) => {
  const [srcType, setSrcType] = useState<'v2' | 'v3'>(poolType);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const s = localStorage.getItem('ACTIVE_POOL_SRC');
      if (s === 'uniV2' || s === 'kittenV2') setSrcType('v2');
      else setSrcType('v3');
    }
  }, []);
  const [tf, setTf] = useState<TimeFrame>('24H');

  const tokenStore = useTokenDetailsStore((s) => s.details[poolId || '']);

  const isV2 = srcType === 'v2';
  const doc: DocumentNode = isV2
    ? GET_TOKEN_PERIOD_STATS_V2
    : GET_TOKEN_PERIOD_STATS_V3;
  const client: ApolloClient<NormalizedCacheObject> = isV2
    ? newClientV2
    : envoiClient;
  const vars = isV2 ? { pairId: poolId } : { poolId };
  const skip = !poolId;

  const { data, loading, error } = useQuery(doc, {
    client,
    variables: vars,
    skip,
    fetchPolicy: 'cache-and-network',
  });

  const buckets = useMemo<Record<TimeFrame, Bucket | undefined>>(() => {
    if (!data) {
      return {
        '1M': undefined,
        '5M': undefined,
        '1H': undefined,
        '24H': undefined,
      };
    }

    const p =
      (data as any)?.Pool?.[0] ||
      (data as any)?.pair;

    if (p) {
      const primaryId = tokenStore?.primaryToken?.id;
      const token0Id = p.token0?.id || tokenStore?.token0?.id;
      const is0 = primaryId === token0Id;

      const mapData = (b: any = {}, isToken0: boolean): Bucket => {
        if (!Object.keys(b).length) return {};
        return {
          open: isToken0
            ? b.token0OpenUsd ?? b.token0OpenUSD
            : b.token1OpenUsd ?? b.token1OpenUSD,
          close: isToken0
            ? b.token0CloseUsd ?? b.token0CloseUSD
            : b.token1CloseUsd ?? b.token1CloseUSD,
          volumeUSD: b.volumeUSD,
          dailyVolumeUSD: b.dailyVolumeUSD,
          hourlyVolumeUSD: b.hourlyVolumeUSD,
          fiveMinuteVolumeUSD: b.fiveMinuteVolumeUSD,
          oneMinuteVolumeUSD: b.oneMinuteVolumeUSD,
          buyVolumeUSD: b.buyVolumeUSD,
          sellVolumeUSD: b.sellVolumeUSD,
          txCount: b.txCount,
          dailyTxns: b.dailyTxns,
          hourlyTxns: b.hourlyTxns,
          fiveMinuteTxns: b.fiveMinuteTxns,
          oneMinuteTxns: b.oneMinuteTxns,
          buyCount: b.buyCount,
          sellCount: b.sellCount,
          makers: b.makers,
          buyers: b.buyers,
          sellers: b.sellers,
        };
      };

      return {
        '24H': mapData(p.poolDayData?.[0] || p.pairDayData?.[0], is0),
        '1H': mapData(p.poolHourData?.[0] || p.pairHourData?.[0], is0),
        '5M': mapData(
          p.poolFiveMinuteData?.[0] || p.pairFiveMinuteData?.[0],
          is0,
        ),
        '1M': mapData(
          p.poolOneMinuteData?.[0] || p.pairOneMinuteData?.[0],
          is0,
        ),
      };
    }

    return {
      '1M': undefined,
      '5M': undefined,
      '1H': undefined,
      '24H': undefined,
    };
  }, [data, srcType, tokenStore]);

  const active = buckets[tf];

  const txn = (b?: Bucket) =>
    b?.dailyTxns ??
    b?.hourlyTxns ??
    b?.fiveMinuteTxns ??
    b?.oneMinuteTxns ??
    b?.txCount ??
    0;

  const vol = (b?: Bucket) =>
    b?.dailyVolumeUSD ??
    b?.hourlyVolumeUSD ??
    b?.fiveMinuteVolumeUSD ??
    b?.oneMinuteVolumeUSD ??
    b?.volumeUSD ??
    0;

  const pctStr = (t: TimeFrame) => {
    const b = buckets[t];
    const v = pct(b?.close, b?.open);
    return v === undefined ? '0.0%' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
  };

  const activeBucket = buckets[tf];
  const buys = Number(activeBucket?.buyCount || 0);
  const sells = Number(activeBucket?.sellCount || 0);
  const total = buys + sells;

  const buyBarStyle =
    total === 0
      ? { width: '50%' }
      : sells === 0
      ? { width: '100%' }
      : { width: `${(buys / total) * 100}%` };

  const sellBarStyle =
    total === 0
      ? { width: '50%' }
      : buys === 0
      ? { width: '100%' }
      : { width: `${(sells / total) * 100}%` };

  return (
    <div className="space-y-1 px-2 py-2 border-b border-default">
      <div className="grid grid-cols-4 gap-1">
        {TIMEFRAMES.map((t) => {
          const s = pctStr(t);
          const n = parseFloat(s);
          const c = isNaN(n)
            ? 'text-muted'
            : n >= 0
            ? 'text-green-400'
            : 'text-red-400';
          return (
            <div
              key={t}
              onClick={() => setTf((p) => (p === t ? ('' as any) : t))}
              className={twMerge(
                'text-center px-4 py-2 rounded-default text-xs uppercase cursor-pointer transition-colors',
                tf === t ? 'bg-[#2B2B2B]' : 'bg-[#171717]',
              )}
            >
              <h1>{t}</h1>
              <p className={c}>{s}</p>
            </div>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {tf && (
          <motion.div
            key="drawer"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="overflow-hidden"
          >
            {loading && (
              <div className="py-4 text-xs text-center text-muted">
                Loading…
              </div>
            )}
            {error && (
              <div className="py-4 text-xs text-center text-red-500">
                {error.message}
              </div>
            )}
            {!loading && !error && !active && (
              <div className="py-4 text-xs text-center text-muted">
                No data.
              </div>
            )}

            {active && !loading && !error && (
              <div className="grid grid-cols-[1fr_4fr]">
                <div className="py-2 pl-2 pr-6 flex flex-col justify-between items-start border-r border-default">
                  {[
                    { l: 'TXNS', v: fmtNum(txn(active)) },
                    {
                      l: 'VOLUME',
                      v: fmtUsd(vol(active), 2, true),
                    },
                    { l: 'MAKERS', v: fmtNum(active.makers) },
                  ].map(({ l, v }) => (
                    <div
                      key={l}
                      className="space-y-1 text-xs font-medium uppercase"
                    >
                      <p className="text-muted">{l}</p>
                      <p>{v}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-4 py-2 pl-4 pr-2">
                  {[
                    {
                      lL: 'BUYS',
                      lR: 'SELLS',
                      vL: fmtNum(active.buyCount),
                      vR: fmtNum(active.sellCount),
                    },
                    {
                      lL: 'BUYS VOL',
                      lR: 'SELLS VOL',
                      vL: fmtUsd(active.buyVolumeUSD, 2, true),
                      vR: fmtUsd(active.sellVolumeUSD, 2, true),
                    },
                    {
                      lL: 'BUYERS',
                      lR: 'SELLERS',
                      vL: fmtNum(active.buyers),
                      vR: fmtNum(active.sellers),
                    },
                  ].map(({ lL, lR, vL, vR }) => (
                    <div key={lL} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-muted">
                        <p>{lL}</p>
                        <p>{lR}</p>
                      </div>
                      <div className="flex justify-between text-xs font-medium">
                        <p>{vL}</p>
                        <p>{vR}</p>
                      </div>
                      <div className="h-0.5 w-full bg-[#2B2B2B] rounded-full overflow-hidden flex">
                        <span className="bg-[#09FF00]" style={buyBarStyle} />
                        <span className="bg-[#FF0004]" style={sellBarStyle} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
