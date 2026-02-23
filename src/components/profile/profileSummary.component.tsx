//@ts-nocheck
'use client';

import { GET_TRADER_ACTIVITIES_V2, GET_TRADER_ACTIVITIES_V3 } from '@/app/graphql/profilePageQueries';
import { GET_MULTIPLE_TOKENS_MARKET_DETAILS_V3 } from '@/app/graphql/queries';
import { HYPE_TOKEN_ADDRESS } from '@/constants/constants';
import { useAllErc20Balances } from '@/hooks/useErc20Balances';
import {
  funnelClient,
  hyperSwapV3ClientNew,
  kittenSwapV3ClientNew,
  newClientV2,
  newClientV3,
} from '@/lib/apolloClient';
import { formatPriceWithSubscript, formatTokenValue } from '@/utils/formatNumbers';
import { useLazyQuery } from '@apollo/client';
import React, { useEffect, useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyLoader from '../common/emptyGraphLoader.component';
import { InlineShimmer } from '../common/loadingSkeletons/inlineShimmer';
import { PerformanceInfo } from './performanceInfo.component';

import { Address, formatUnits, parseAbi } from 'viem';

import { useRegionStore } from '@/app/stores/rpcStore';
import { makePublicClient, type Region } from '@/config/chains';

export function getRegionalClient() {
  const region = useRegionStore.getState().region as Region;
  return makePublicClient(region);
}

const ERC20_BAL_ABI = parseAbi(['function balanceOf(address) view returns (uint256)']);
const ERC20_DEC_ABI = parseAbi(['function decimals() view returns (uint8)']);
const MULTICALL3_ABI = parseAbi(['function getEthBalance(address addr) view returns (uint256 balance)']);

async function multicallBalances(holder: Address, tokenAddrs: Address[]) {
  if (!holder || tokenAddrs.length === 0) return {} as Record<string, string>;
  const viemClient = getRegionalClient();

  const res = await viemClient.multicall({
    allowFailure: true,
    contracts: tokenAddrs.map((addr) => ({
      address: addr,
      abi: ERC20_BAL_ABI,
      functionName: 'balanceOf' as const,
      args: [holder],
    })),
  });
  const out: Record<string, string> = {};
  res.forEach((r, i) => {
    const addr = tokenAddrs[i]!;
    out[addr.toLowerCase()] = r.status === 'success' ? (r.result as bigint).toString() : '0';
  });
  return out;
}

async function multicallDecimals(tokenAddrs: Address[]) {
  if (tokenAddrs.length === 0) return {} as Record<string, number>;
  const viemClient = getRegionalClient();

  const res = await viemClient.multicall({
    allowFailure: true,
    contracts: tokenAddrs.map((addr) => ({
      address: addr,
      abi: ERC20_DEC_ABI,
      functionName: 'decimals' as const,
      args: [],
    })),
  });
  const out: Record<string, number> = {};
  res.forEach((r, i) => {
    const addr = tokenAddrs[i]!;
    out[addr.toLowerCase()] = r.status === 'success' ? Number(r.result as number) : 18;
  });
  return out;
}

async function multicallNativeHypeBalance(holder: Address) {
  if (!holder) return '0';
  const viemClient = getRegionalClient();
  const multicallAddress = viemClient.chain.contracts?.multicall3?.address;

  const bal = await viemClient.readContract({
    address: multicallAddress,
    abi: MULTICALL3_ABI,
    functionName: 'getEthBalance',
    args: [holder],
  });
  return (bal as bigint).toString();
}

interface TokenMarketData {
  id: string;
  derivedETH: string;
}
interface ActivityToken {
  id: string;
  derivedETH: string;
}
interface Activity {
  soldUSD: string;
  soldTokenAmount: string;
  boughtTokenAmount: string;
  boughtUSD: string;
  lastTxTimestamp: string;
  token: ActivityToken;
}
interface ProfileSummaryProps {
  activities: Activity[]; // time-ranged: only for PNL/chart
  activityLoading: boolean;
  walletAddress?: string; // portfolio address to evaluate
  ethPriceUSD?: number; // from parent; only for PNL calc
}

/* ------------------------------ Small helpers ----------------------------- */

const getPnlDisplayParts = (usd: number, pct: number) => {
  const sign = usd === 0 ? '' : usd > 0 ? '+' : '-';
  const usdFormatted = formatTokenValue(usd, '0.00', 3);
  const pctFormatted = isFinite(pct) ? Math.abs(pct).toFixed(0) : '0';
  const value = `${sign}${usdFormatted === '0' ? '0.00' : usdFormatted}`;
  const percentage = `(${pctFormatted}%)`;

  return { value, percentage };
};

const renderPnlDisplay = (usd: number, pct: number): React.ReactNode => {
  const { value, percentage } = getPnlDisplayParts(usd, pct);

  return (
    <>
      <span>{value}</span>
      <span className="ml-1 text-[16px] md:text-[16px]">{percentage}</span>
    </>
  );
};

/* --------------------------------- Component ------------------------------ */

export const ProfileSummary: React.FC<ProfileSummaryProps> = ({
  activities,
  activityLoading,
  walletAddress,
  ethPriceUSD,
}) => {
  /* ------------------------------ Price queries ------------------------------ */
  const [fetchMultipleTokenPrices] = useLazyQuery(GET_MULTIPLE_TOKENS_MARKET_DETAILS_V3, { client: newClientV3 });

  const [fetchMultipleTokenPricesKitten] = useLazyQuery(GET_MULTIPLE_TOKENS_MARKET_DETAILS_V3, {
    client: kittenSwapV3ClientNew,
  });

  const [fetchMultipleTokenPriceFun] = useLazyQuery(GET_MULTIPLE_TOKENS_MARKET_DETAILS_V3, { client: funnelClient });

  const [tokenPrices, setTokenPrices] = useState<Map<string, number>>(new Map());
  const [hypePriceUSD, setHypePriceUSD] = useState<number | null>(null);
  const [tokenPricesLoading, setTokenPricesLoading] = useState(false);

  /* ---------------------- On-chain portfolio (multicall) --------------------- */
  const [balancesLoading, setBalancesLoading] = useState(false);
  const [erc20BalancesRaw, setErc20BalancesRaw] = useState<Record<string, string>>({});
  const [erc20Decimals, setErc20Decimals] = useState<Record<string, number>>({});
  const [nativeHypeRaw, setNativeHypeRaw] = useState<string>('0');

  /* ----------------------- Settle flags + reveal debounce -------------------- */
  const [pricesSettled, setPricesSettled] = useState(false);
  const [reveal, setReveal] = useState(false);

  /* -------------------- TOKEN UNIVERSE (independent of range) ---------------- */

  // 1) Primary: enumerate via wallet holdings hook (if it supports arbitrary addresses)
  const { tokens: walletTokens } = useAllErc20Balances(walletAddress);

  const primaryWalletTokenAddrs = useMemo(() => {
    const ZEROISH = '0x5555555555555555555555555555555555555555';
    const hype = HYPE_TOKEN_ADDRESS.toLowerCase();
    return Array.from(
      new Set(
        (walletTokens ?? [])
          .map((t) => t.address?.toLowerCase?.())
          .filter((a): a is string => !!a && a !== hype && a !== ZEROISH),
      ),
    );
  }, [walletTokens]);

  // 2) Fallback: one-time ALL-TIME subgraph scan for traded tokens of `walletAddress`
  const [fetchV3All, { data: v3All }] = useLazyQuery(GET_TRADER_ACTIVITIES_V3, {
    client: hyperSwapV3ClientNew,
    fetchPolicy: 'network-only',
  });
  const [fetchFunAll, { data: funAll }] = useLazyQuery(GET_TRADER_ACTIVITIES_V3, {
    client: funnelClient,
    fetchPolicy: 'network-only',
  });
  const [fetchKittenAll, { data: kittenAll }] = useLazyQuery(GET_TRADER_ACTIVITIES_V3, {
    client: kittenSwapV3ClientNew,
    fetchPolicy: 'network-only',
  });
  const [fetchV2All, { data: v2All }] = useLazyQuery(GET_TRADER_ACTIVITIES_V2, {
    client: newClientV2,
    fetchPolicy: 'network-only',
  });

  // Kick off the all-time fetch only when walletAddress changes (not on range change)
  useEffect(() => {
    if (!walletAddress) return;
    const varsV3 = {
      traderAddress: walletAddress.toLowerCase(),
      fromTimestamp: '0',
    };
    const varsV2 = {
      trader: walletAddress.toLowerCase(),
      lastTxTimestamp_gte: '0',
    };
    fetchFunAll({ variables: varsV3 });
    fetchV3All({ variables: varsV3 });
    fetchKittenAll({ variables: varsV3 });
    fetchV2All({ variables: varsV2 });
  }, [walletAddress, fetchV3All, fetchKittenAll, fetchV2All, fetchFunAll]);

  const fallbackTokenAddrs = useMemo(() => {
    const set = new Set<string>();
    const push = (arr: any[] | undefined, path: string) => {
      (arr ?? []).forEach((a: any) => {
        const id = a?.token?.id?.toLowerCase?.();
        if (id) set.add(id);
      });
    };
    push(funAll?.tokenTraderActivities, 'v3');
    push(v3All?.tokenTraderActivities, 'v3');
    push(kittenAll?.tokenTraderActivities, 'kitten');
    (v2All?.traderTokenStats_collection ?? []).forEach((a: any) => {
      const id = a?.token?.id?.toLowerCase?.();
      if (id) set.add(id);
    });

    const hype = HYPE_TOKEN_ADDRESS.toLowerCase();
    const ZEROISH = '0x5555555555555555555555555555555555555555';
    return Array.from(set).filter((a) => a !== hype && a !== ZEROISH);
  }, [v3All, kittenAll, v2All, funAll]);

  // Union: prefer primary (wallet hook), but include fallback tokens
  const walletTokenAddresses: string[] = useMemo(() => {
    const merged = new Set<string>(primaryWalletTokenAddrs);
    fallbackTokenAddrs.forEach((a) => merged.add(a));
    return Array.from(merged);
  }, [primaryWalletTokenAddrs, fallbackTokenAddrs]);

  /* ---------------------- Fetch balances/decimals/native ---------------------- */
  useEffect(() => {
    const run = async () => {
      if (!walletAddress) {
        setErc20BalancesRaw({});
        setErc20Decimals({});
        setNativeHypeRaw('0');
        return;
      }
      setBalancesLoading(true);
      try {
        const [raw, decs, nat] = await Promise.all([
          multicallBalances(walletAddress as Address, walletTokenAddresses as Address[]),
          multicallDecimals(walletTokenAddresses as Address[]),
          multicallNativeHypeBalance(walletAddress as Address),
        ]);
        setErc20BalancesRaw(raw);
        setErc20Decimals(decs);
        setNativeHypeRaw(nat);
      } catch (e) {
        console.error('Portfolio multicall failed:', e);
        setErc20BalancesRaw({});
        setErc20Decimals({});
        setNativeHypeRaw('0');
      } finally {
        setBalancesLoading(false);
      }
    };
    run();
  }, [walletAddress, walletTokenAddresses]);

  /* --------------------------- Price fetching logic --------------------------- */
  async function fetchHypePriceFallback() {
    try {
      const [u, k] = await Promise.all([
        fetchMultipleTokenPrices({
          variables: { tokenIds: [HYPE_TOKEN_ADDRESS] },
        }),
        fetchMultipleTokenPricesKitten({
          variables: { tokenIds: [HYPE_TOKEN_ADDRESS] },
        }),
        fetchMultipleTokenPriceFun({
          variables: { tokenIds: [HYPE_TOKEN_ADDRESS] },
        }),
        fetchMultipleTokenPriceFun({
          variables: { tokenIds: [HYPE_TOKEN_ADDRESS] },
        }),
      ]);
      const extract = (r: any) => {
        const ethPrice = parseFloat(r?.data?.bundles?.[0]?.ethPriceUSD || '0');
        const token = (r?.data?.tokens || []).find(
          (t: any) => t.id?.toLowerCase?.() === HYPE_TOKEN_ADDRESS.toLowerCase(),
        );
        const derived = parseFloat(token?.derivedETH || '0');
        return ethPrice > 0 && derived > 0 ? ethPrice * derived : 0;
      };
      return extract(u) || extract(k) || 0;
    } catch {
      return 0;
    }
  }

  useEffect(() => {
    let cancelled = false;
    setPricesSettled(false);
    const fetchAll = async () => {
      setTokenPricesLoading(true);
      try {
        const ids = [...walletTokenAddresses, HYPE_TOKEN_ADDRESS];
        const [uniRes, funRes, kitRes] = await Promise.all([
          fetchMultipleTokenPrices({ variables: { tokenIds: ids } }),
          fetchMultipleTokenPriceFun({ variables: { tokenIds: ids } }),
          fetchMultipleTokenPricesKitten({ variables: { tokenIds: ids } }),
        ]);

        const process = (r: any) => {
          const tokens: TokenMarketData[] = r?.data?.tokens ?? [];
          const ethPrice = parseFloat(r?.data?.bundles?.[0]?.ethPriceUSD || '0');
          if (!ethPrice) return { map: new Map<string, number>(), hype: 0 };
          const map = new Map<string, number>();
          let hype = 0;
          tokens.forEach((t) => {
            const p = parseFloat(t.derivedETH || '0') * ethPrice;
            if (t.id.toLowerCase() === HYPE_TOKEN_ADDRESS.toLowerCase()) hype = p;
            else map.set(t.id.toLowerCase(), p);
          });
          return { map, hype };
        };

        const uni = process(uniRes);
        const fun = process(funRes);
        const kit = process(kitRes);

        if (cancelled) return;

        const final = new Map<string, number>(uni.map);
        kit.map.forEach((v, k) => {
          if (!final.has(k)) final.set(k, v);
        });

        let hype = uni.hype || kit.hype || fun.hype || 0;
        if (!hype) {
          const fb = await fetchHypePriceFallback();
          if (fb > 0) hype = fb;
        }

        setTokenPrices(final);
        setHypePriceUSD(hype || null);
        setPricesSettled(true);
      } catch (e) {
        console.error('Price fetch failed:', e);
        setTokenPrices(new Map());
        setHypePriceUSD(null);
        setPricesSettled(true);
      } finally {
        setTokenPricesLoading(false);
      }
    };
    fetchAll();
    return () => {
      cancelled = true;
    };
  }, [walletTokenAddresses, fetchMultipleTokenPrices, fetchMultipleTokenPriceFun, fetchMultipleTokenPricesKitten]);

  /* ------------------------- Loader gating & debounce ------------------------- */
  const portfolioLoading =
    !walletAddress || balancesLoading || tokenPricesLoading || !pricesSettled || !(hypePriceUSD && hypePriceUSD > 0);

  useEffect(() => {
    if (!portfolioLoading) {
      const t = setTimeout(() => setReveal(true), 220);
      return () => clearTimeout(t);
    }
    setReveal(false);
  }, [portfolioLoading]);

  /* ------------------------------ Value in HYPE ------------------------------- */
  const nativeHypeUnits = useMemo(() => {
    try {
      return Number(formatUnits(BigInt(nativeHypeRaw || '0'), 18));
    } catch {
      return 0;
    }
  }, [nativeHypeRaw]);

  const tokensValueInHype = useMemo(() => {
    if (!hypePriceUSD || hypePriceUSD === 0) return 0;
    return walletTokenAddresses.reduce((total, addr) => {
      const raw = erc20BalancesRaw[addr.toLowerCase()] || '0';
      const dec = erc20Decimals[addr.toLowerCase()] ?? 18;
      let units = 0;
      try {
        units = Number(formatUnits(BigInt(raw), dec));
      } catch {
        units = 0;
      }
      if (units <= 0) return total;
      const tokenUSD = tokenPrices.get(addr.toLowerCase()) || 0;
      if (tokenUSD <= 0) return total;
      return total + (units * tokenUSD) / hypePriceUSD;
    }, 0);
  }, [walletTokenAddresses, erc20BalancesRaw, erc20Decimals, tokenPrices, hypePriceUSD]);

  const totalAvailableHype = useMemo(() => nativeHypeUnits + tokensValueInHype, [nativeHypeUnits, tokensValueInHype]);

  /* ------------------------------ PNL (unchanged) ----------------------------- */
  const realizedPnl = useMemo(() => {
    if (!activities || activities.length === 0) return { usd: 0, pct: 0 };
    const closed = activities.filter(
      (a) => Number(a.soldUSD) > 0 && a.token.id !== '0x5555555555555555555555555555555555555555',
    );
    let usd = 0,
      cost = 0;
    closed.forEach((a) => {
      const sAmt = parseFloat(a.soldTokenAmount);
      const sUsd = parseFloat(a.soldUSD);
      const bAmt = parseFloat(a.boughtTokenAmount);
      const bUsd = parseFloat(a.boughtUSD);
      if (sAmt <= 0 || bAmt <= 0) return;
      const avgSold = sUsd / sAmt;
      const avgBuy = bUsd / bAmt;
      usd += (avgSold - avgBuy) * sAmt;
      cost += avgBuy * sAmt;
    });
    return { usd, pct: cost > 0 ? (usd / cost) * 100 : 0 };
  }, [activities]);

  const unrealizedPnl = useMemo(() => {
    if (!activities || activities.length === 0 || !ethPriceUSD) return { usd: 0, pct: 0 };
    let usd = 0,
      cost = 0;
    const open = activities.filter((a) => parseFloat(a.boughtTokenAmount) > parseFloat(a.soldTokenAmount));
    open.forEach((a) => {
      if (a.token.id === '0x5555555555555555555555555555555555555555') return;
      const bAmt = parseFloat(a.boughtTokenAmount);
      const sAmt = parseFloat(a.soldTokenAmount);
      const bUsd = parseFloat(a.boughtUSD);
      if (bAmt <= 0) return;
      const remaining = bAmt - sAmt;
      const avgBuy = bUsd / bAmt;
      const current = parseFloat(a.token.derivedETH) * ethPriceUSD;
      usd += (current - avgBuy) * remaining;
      cost += avgBuy * remaining;
    });
    return { usd, pct: cost > 0 ? (usd / cost) * 100 : 0 };
  }, [activities, ethPriceUSD]);

  const chartData = useMemo(() => {
    if (!activities || activities.length === 0) return [];
    const events = activities
      .filter((a) => Number(a.soldUSD) > 0)
      .map((a) => {
        const sAmt = parseFloat(a.soldTokenAmount);
        const sUsd = parseFloat(a.soldUSD);
        const bAmt = parseFloat(a.boughtTokenAmount);
        const bUsd = parseFloat(a.boughtUSD);
        if (sAmt <= 0 || bAmt <= 0) return null;
        const avgSold = sUsd / sAmt;
        const avgBuy = bUsd / bAmt;
        const pnl = (avgSold - avgBuy) * sAmt;
        return { pnl, timestamp: parseInt(a.lastTxTimestamp, 10) * 1000 };
      })
      .filter(Boolean) as { pnl: number; timestamp: number }[];
    events.sort((a, b) => a.timestamp - b.timestamp);
    let cum = 0;
    return events.map((e) => ({
      time: new Date(e.timestamp),
      value: (cum += e.pnl),
    }));
  }, [activities]);

  const pnlColor = realizedPnl.usd > 0 ? '#10B981' : realizedPnl.usd === 0 ? '#ffffff' : '#EF4444';

  const realizedPnlColorClass =
    realizedPnl.usd > 0 ? 'text-[#00D395]' : realizedPnl.usd === 0 ? 'text-white' : 'text-[#FF4D4D]';

  const unrealizedPnlColorClass =
    unrealizedPnl.usd > 0 ? 'text-[#00D395]' : unrealizedPnl.usd === 0 ? 'text-white' : 'text-[#FF4D4D]';

  const totalValueUsdDisplay =
    hypePriceUSD && hypePriceUSD > 0 ? formatTokenValue(totalAvailableHype * hypePriceUSD, '0.00', 3) : null;

  const renderPnlChart = (wrapperClassName: string) => (
    <div className={wrapperClassName}>
      <ResponsiveContainer
        width="100%"
        height="100%">
        {chartData.length === 0 && !activityLoading ? (
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex h-full w-full items-center justify-center">
              <EmptyLoader />
            </div>
          </div>
        ) : (
          <LineChart data={chartData}>
            <XAxis
              dataKey="time"
              hide
            />
            <YAxis
              hide
              domain={['dataMin', 'dataMax']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F1F1F',
                borderColor: '#374151',
                fontSize: '0.875rem',
              }}
              labelFormatter={(label) => new Date(label).toLocaleString()}
              formatter={(value: number) => [
                value.toLocaleString('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  signDisplay: 'always',
                }),
                'Cumulative PNL',
              ]}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={pnlColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, fill: pnlColor }}
              isAnimationActive={false}
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );

  return (
    <>
      <div className="border-default hidden border-b lg:flex">
        <div className="flex flex-col lg:w-[40%]">
          <div className="px-6 py-6">
            <span className="text-xs font-medium text-white/80 uppercase">Portfolio Balance</span>
            <div className="mt-3 text-4xl tracking-tighter">
              {!reveal ? (
                <InlineShimmer
                  width="w-20"
                  height="h-6"
                />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span>{formatPriceWithSubscript(totalAvailableHype, '0.00')} HYPE</span>
                  {hypePriceUSD && hypePriceUSD > 0 && (
                    <span className="text-lg text-white/60">
                      ( ${formatTokenValue(totalAvailableHype * hypePriceUSD, '0.00', 3)} )
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="border-default grid grid-cols-2 border-t">
            <div className="px-6 py-6">
              <span className="text-xs font-medium text-white/80 uppercase">Realized PNL</span>
              <div
                className={`mt-1 text-2xl font-semibold tracking-tight ${
                  realizedPnl.usd > 0 ? 'text-green-500' : realizedPnl.usd === 0 ? 'text-white' : 'text-red-500'
                }`}>
                {activityLoading ? '...' : renderPnlDisplay(realizedPnl.usd, realizedPnl.pct)}
              </div>
            </div>

            <div className="border-default border-l px-6 py-6">
              <span className="text-xs font-medium text-white/80 uppercase">Unrealized PNL</span>
              <div
                className={`mt-1 text-2xl font-semibold tracking-tight ${
                  unrealizedPnl.usd > 0 ? 'text-green-500' : unrealizedPnl.usd === 0 ? 'text-white' : 'text-red-500'
                }`}>
                {activityLoading ? '...' : renderPnlDisplay(unrealizedPnl.usd, unrealizedPnl.pct)}
              </div>
            </div>
          </div>
        </div>

        <div className="border-default relative border-r border-l px-6 pt-6 pb-4 lg:w-[60%]">
          <span className="text-xs font-medium text-white uppercase">Realized PNL</span>
          {renderPnlChart('w-full h-40 mt-4')}
        </div>
        <PerformanceInfo />
      </div>

      <div className="border-default flex flex-col gap-4 border-b px-[15px] pb-[18px] md:px-4 md:pt-5 md:pb-6 lg:hidden">
        <div className="flex flex-col gap-0 rounded-xl border border-[#2F2F2F] sm:gap-4 md:rounded-2xl md:bg-[#121212] md:p-5">
          <div className="space-y-2 p-[22px] md:p-0">
            <span className="md:text-muted mb-[19px] text-[16px] font-medium text-[#F5F5F5] uppercase md:mb-0 md:text-[10px] md:font-semibold md:tracking-[0.08em]">
              Total Value
            </span>
            <div className="flex flex-wrap items-end gap-x-2 gap-y-1 text-[29px] leading-[1.1] font-medium text-white md:text-[28px] md:font-semibold">
              {!reveal ? (
                <InlineShimmer
                  width="w-20"
                  height="h-6"
                />
              ) : (
                <>
                  <span className="tracking-[-0.01em]">
                    {formatPriceWithSubscript(totalAvailableHype, '0.00')} HYPE
                  </span>
                  {totalValueUsdDisplay && (
                    <span className="text-base font-medium text-white/60">(${totalValueUsdDisplay})</span>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 border-t border-[#1F1F1F] md:gap-3 md:pt-4">
            <div className="border-default flex flex-col gap-1.5 border-r p-[22px] md:border-none md:p-0">
              <span className="md:text-muted text-[16px] font-medium text-[#F5F5F5] uppercase md:text-[10px] md:font-semibold md:tracking-[0.08em]">
                Realized PNL
              </span>
              <div className={`text-[29px] font-medium md:text-xl md:font-semibold ${realizedPnlColorClass}`}>
                {activityLoading ? '...' : renderPnlDisplay(realizedPnl.usd, realizedPnl.pct)}
              </div>
            </div>
            <div className="flex flex-col gap-1.5 p-[22px] md:p-0">
              <span className="md:text-muted text-[16px] font-medium text-[#F5F5F5] uppercase md:text-[10px] md:font-semibold md:tracking-[0.08em]">
                Unrealized PNL
              </span>
              <div className={`text-[29px] font-medium md:text-xl md:font-semibold ${unrealizedPnlColorClass}`}>
                {activityLoading ? '...' : renderPnlDisplay(unrealizedPnl.usd, unrealizedPnl.pct)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-[#2F2F2F] p-[22px] md:rounded-2xl md:bg-[#121212] md:p-5">
          <div className="flex items-center justify-between">
            <span className="md:text-muted text-[16px] font-medium text-[#F5F5F5] uppercase md:text-[10px] md:font-semibold md:tracking-[0.08em]">
              Realized PNL
            </span>
          </div>
          <div className={`hidden text-2xl font-semibold tracking-tight md:block ${realizedPnlColorClass}`}>
            {activityLoading ? '...' : renderPnlDisplay(realizedPnl.usd, realizedPnl.pct)}
          </div>
          {renderPnlChart('mt-4 h-44')}
        </div>

        <PerformanceInfo />
      </div>
    </>
  );
};
