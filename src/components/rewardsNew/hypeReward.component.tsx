'use client';

import { ChartNoAxesCombined, LogIn } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Tooltip as TooltipToUse } from '@/components/common/tooltip';
import { useUserAccount } from '@/hooks/useUserAccounts';
import { usePrivy } from '@privy-io/react-auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatUnits } from 'viem';
import { toast } from 'sonner';
import { GET_HISTORICAL_REWARD_DATA } from '@/app/graphql/queries';
import { formatTokenValue } from '@/utils/formatNumbers';
import { AnimatePresence, motion } from 'framer-motion';

const DECIMALS = BigInt(18);
const CLAIM_API = process.env.NEXT_PUBLIC_CLAIM_API || '';

interface HypeRewardsProps {
  privyId: string;
}

type HistoryPoint = { date: string; hype: number };

const HypeRewards = ({ privyId }: HypeRewardsProps) => {
  const { data: acct, refetch } = useUserAccount(privyId);
  const userId = acct?.userId;

  const { getAccessToken, user, authenticated } = usePrivy();

  const claimableRaw = useMemo(() => {
    if (!acct) return BigInt(0);
    const rebate = BigInt(acct.userFeeRebate ?? '0');
    const claimed = BigInt(acct.userClaimedFee ?? '0');
    return rebate > claimed ? rebate - claimed : BigInt(0);
  }, [acct]);

  const claimable = Number(formatUnits(claimableRaw, Number(DECIMALS)));
  const MIN_CLAIMABLE = BigInt(1e17);

  const [claiming, setClaiming] = useState(false);
  const [historyData, setHistoryData] = useState<HistoryPoint[]>([]);
  const [histLoading, setHistLoading] = useState(true);

  const fetchHistoricalRewardData = useCallback(async () => {
    if (!userId) {
      setHistLoading(false);
      return;
    }
    setHistLoading(true);
    try {
      const res = await fetch('/api/hasura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: GET_HISTORICAL_REWARD_DATA,
          variables: { _eq: userId },
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json = await res.json();

      if (json.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
      }

      const rows: Array<{
        fee_rebate: string;
        timestamp: string;
      }> = json?.data?.historical_user_data ?? [];

      if (!rows.length) {
        setHistoryData([]);
        return;
      }

      const dayKeys = new Set(rows.map((r) => r.timestamp.slice(0, 10)));
      const multipleDays = dayKeys.size > 1;

      const mapped: HistoryPoint[] = rows
        .sort(
          (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        )
        .map((r) => {
          const d = new Date(r.timestamp);
          const dateLabel = multipleDays
            ? d.toLocaleDateString(undefined, {
                month: 'short',
                day: '2-digit',
              })
            : d.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              });
          return {
            date: dateLabel,
            hype: Number(
              formatUnits(BigInt(r.fee_rebate ?? '0'), Number(DECIMALS)),
            ),
          };
        });

      setHistoryData(mapped);
    } catch (error) {
      console.error('Error fetching historical reward data:', error);
      setHistoryData([]);
    } finally {
      setTimeout(() => setHistLoading(false), 300);
    }
  }, [userId]);

  useEffect(() => {
    fetchHistoricalRewardData();
  }, [fetchHistoricalRewardData, userId]);

  const yConfig = useMemo(() => {
    if (!historyData.length) {
      return {
        domain: [0, 1] as [number, number],
        ticks: [0, 0.5, 1],
        fmt: (v: number) => `${formatTokenValue(v, '0.00', 3, 1)}HYPE`,
      };
    }

    const vals = historyData.map((d) => d.hype);
    let min = Math.min(...vals);
    let max = Math.max(...vals);

    if (min === max) {
      const pad = min === 0 ? 1e-9 : Math.max(Math.abs(min) * 0.01, 1e-9);
      min = min - pad;
      max = max + pad;
    }

    const range = max - min;
    const t1 = min + range / 3;
    const t2 = min + (2 * range) / 3;
    const ticks = [min, t1, t2, max];

    return {
      domain: [min, max] as [number, number],
      ticks,
      fmt: (v: number) => `${formatTokenValue(v, '0.00', 3, 1)}HYPE`,
    };
  }, [historyData]);

  const chartSeries: HistoryPoint[] = historyData.length
    ? historyData
    : [
        { date: '—', hype: 0 },
        { date: '—', hype: 0 },
      ];

  const handleClaim = useCallback(async () => {
    if (claimableRaw === BigInt(0) || claiming) return;
    setClaiming(true);
    try {
      const privy_token = await getAccessToken();
      const claimAddress = user?.wallet?.address ?? '';
      const url = `${CLAIM_API}?claimAddress=${claimAddress}&claimAmount=${claimableRaw.toString()}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privy_token }),
      });

      if (!res.ok) throw new Error(await res.text());

      toast.success('Claim Successful');
      await refetch();
      await fetchHistoricalRewardData();
    } catch (err) {
      toast.error('Claim Failed. Please Try Again');
      console.error('[HypeRewards] Claim failed:', err);
    } finally {
      setClaiming(false);
    }
  }, [
    claimableRaw,
    getAccessToken,
    user,
    claiming,
    refetch,
    fetchHistoricalRewardData,
  ]);

  return (
    <div className="main-bg border-b border-solid border-[#454545B2] flex flex-col relative h-full">
      <div className="flex h-10 items-center justify-between border-b border-default gap-2 px-4">
        <div className="flex items-center gap-2">
          <ChartNoAxesCombined size={15} className="text-white sm:fill-white" />
          <span className="text-white uppercase text-sm font-bold lg:font-medium">
            Hype Rewards
          </span>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            className="flex items-center gap-1 border border-default rounded-default px-2 py-1 text-xs hover:bg-white/5 font-medium"
            disabled
          >
            <img
              src="/assets/icons/tokens/hype.svg"
              alt="HYPE"
              className="w-4 h-4"
            />
            <span>+{formatTokenValue(claimable, '0.00', 3, 1)}</span>
          </button>
          {claimableRaw === BigInt(0) ? (
            <button
              disabled
              className="bg-[#2B2B2B] text-white/50 text-xs font-medium rounded-default uppercase px-3 py-1 !cursor-not-allowed"
            >
              Nothing to Claim
            </button>
          ) : claimableRaw < MIN_CLAIMABLE ? (
            <TooltipToUse
              text="Cannot claim under 0.1 HYPE"
              placement="top"
              toolTipClassName="!text-xs"
            >
              <div>
                <button
                  disabled
                  className="bg-[#2B2B2B] text-white/50 text-xs font-medium rounded-default uppercase px-3 py-1 !cursor-not-allowed"
                >
                  Claim
                </button>
              </div>
            </TooltipToUse>
          ) : (
            <button
              onClick={handleClaim}
              disabled={claiming}
              className="bg-white text-black text-xs font-medium rounded-default uppercase px-3 py-1"
            >
              {claiming ? 'Claiming…' : 'Claim'}
            </button>
          )}
        </div>
      </div>

      <div className="flex-grow flex items-center justify-center py-6 relative">
        {!authenticated && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center backdrop-blur-sm bg-black/30 gap-2">
            <LogIn size={30} className="text-[#727272]" />
            <span className="text-lg font-semibold text-[#727272] uppercase">
              Login to Access
            </span>
          </div>
        )}
        <AnimatePresence>
          {histLoading && (
            <motion.div
              key="loader"
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-10"
            >
              <div className="text-white/80 text-sm">Loading Rewards...</div>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          key={historyData.length > 0 ? 'data' : 'no-data'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full h-full"
        >
          <ResponsiveContainer width="100%" height={300} className="px-4">
            <LineChart
              data={chartSeries}
              margin={{ left: 10, right: 10, top: 10, bottom: 0 }}
            >
              <CartesianGrid stroke="#727272" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: '#fff', fontSize: 12, fontWeight: 500 }}
                axisLine={false}
                padding={{ left: 0, right: 15 }}
                tickLine={false}
                tickMargin={15}
                minTickGap={20}
              />
              <YAxis
                domain={yConfig.domain}
                ticks={yConfig.ticks}
                tickMargin={0}
                tickFormatter={yConfig.fmt}
                tick={{ fill: '#fff', fontSize: 12, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Line
                type="monotone"
                dataKey="hype"
                stroke="#fff"
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
              />
              <Tooltip
                contentStyle={{
                  background: '#2B2B2B',
                  border: 'none',
                  borderRadius: 10,
                  color: '#fff',
                  padding: '6px 12px',
                  fontSize: 12,
                  minWidth: 0,
                  maxWidth: 220,
                  lineHeight: 1.3,
                }}
                labelStyle={{ color: '#fff', fontSize: 12, lineHeight: 1.3 }}
                cursor={{ stroke: '#fff', strokeWidth: 1, opacity: 0.2 }}
                formatter={(val: number) => [
                  val.toLocaleString(undefined, { maximumFractionDigits: 8 }),
                  'HYPE',
                ]}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className={`flex items-center bg-black/30 justify-between gap-3 ${authenticated ? 'border-t border-default':''} px-4 py-3 lg:hidden`}>
        <button
          className={`flex items-center gap-1 border border-default rounded-default px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] hover:bg-white/5 ${!authenticated ? 'filter blur-sm pointer-events-none' : ''}`}
          disabled
        >
          <img
            src="/assets/icons/tokens/hype.svg"
            alt="HYPE"
            className="w-4 h-4"
          />
          <span>+{formatTokenValue(claimable, '0.00', 3, 1)}</span>
        </button>

        {claimableRaw === BigInt(0) ? (
          <button
            disabled
            className={`bg-[#2B2B2B] text-white/50 text-[10px] font-semibold rounded-[10px] uppercase px-4 py-2 tracking-[0.16em] !cursor-not-allowed ${!authenticated ? 'filter blur-sm' : ''}`}
          >
            Nothing to Claim
          </button>
        ) : claimableRaw < MIN_CLAIMABLE ? (
          <TooltipToUse
            text="Cannot claim under 0.1 HYPE"
            placement="top"
            toolTipClassName="!text-xs"
          >
            <div>
              <button
                disabled
                className="bg-[#2B2B2B] text-white/50 text-[10px] font-semibold rounded-[10px] uppercase px-4 py-2 tracking-[0.16em] !cursor-not-allowed"
              >
                Claim
              </button>
            </div>
          </TooltipToUse>
        ) : (
          <button
            onClick={handleClaim}
            disabled={claiming}
            className="bg-white text-black text-[10px] font-semibold rounded-[10px] uppercase px-4 py-2 tracking-[0.16em]"
          >
            {claiming ? 'Claiming…' : 'Claim'}
          </button>
        )}
      </div>
    </div>
  );
};

export default HypeRewards;
