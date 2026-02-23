import { ChartNoAxesCombined, Star, Diamond, Download } from 'lucide-react';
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
import Button from '@/components/common/button.component';
import { useUserAccount } from '@/hooks/useUserAccounts';
import { usePrivy } from '@privy-io/react-auth';
import { useCallback, useMemo, useState } from 'react';
import { formatUnits } from 'viem';
import { toast } from 'sonner';

const chartData = [
  { date: 'Jun 13', hype: 0 },
  { date: 'Jun 14', hype: 0.2 },
  { date: 'Jun 15', hype: 0.5 },
  { date: 'Jun 16', hype: 0.7 },
  { date: 'Jun 17', hype: 1 },
  { date: 'Jun 18', hype: 0.8 },
];

const DECIMALS = BigInt(18);
const CLAIM_API = process.env.NEXT_PUBLIC_CLAIM_API || '';

interface HypeRewardsProps {
  privyId: string;
}

const HypeRewards = ({ privyId }: HypeRewardsProps) => {
  const { data, refetch } = useUserAccount(privyId);

  const { getAccessToken, user, authenticated } = usePrivy();

  const claimableRaw = useMemo(() => {
    if (!data) return BigInt(0);
    const rebate = BigInt(data.userFeeRebate ?? '0');
    const claimed = BigInt(data.userClaimedFee ?? '0');
    return rebate > claimed ? rebate - claimed : BigInt(0);
  }, [data]);

  const claimable = Number(formatUnits(claimableRaw, Number(DECIMALS)));

  const MIN_CLAIMABLE = BigInt(1e17);

  const [claiming, setClaiming] = useState(false);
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
    } catch (err) {
      toast.error('Claim Failed. Please Try Again');
      console.error('[HypeRewards] Claim failed:', err);
    } finally {
      setClaiming(false);
    }
  }, [claimableRaw, getAccessToken, data, claiming, refetch]);

  return (
    <div className="main-bg border-r border-b border-solid border-[#454545B2] flex flex-col h-full relative">
      <div className="h-10 flex items-center border-b border-default gap-2 px-6">
        <ChartNoAxesCombined size={15} className="text-white" />
        <span className="text-white uppercase text-sm font-medium">
          Hype Rewards
        </span>
      </div>
      <div className="flex flex-col flex-grow relative">
        {!authenticated ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center backdrop-blur-sm bg-[#1F1F1F]/40 gap-2 uppercase">
            <Download size={40} className="text-[#727272]" />
            <span className="text-xl font-semibold text-[#727272]">
              Login to Access
            </span>
          </div>
        ) : (
          <div className="absolute inset-0 h-[83%] z-10 flex flex-col items-center justify-center backdrop-blur-sm bg-[#1F1F1F]/40 gap-2">
            <ChartNoAxesCombined size={40} className="text-[#727272]" />
            <span className="text-xl font-semibold text-[#727272]">
              COMING SOON
            </span>
          </div>
        )}
        <div className="flex flex-col flex-grow px-6 py-4 max-h-[300px]">
          <div className="flex-grow flex items-center justify-center">
            <ResponsiveContainer width="100%" height={230}>
              <LineChart
                data={chartData}
                margin={{ left: 0, right: 10, top: 10, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="#444"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#fff', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 1]}
                  ticks={[0, 0.5, 1]}
                  tickFormatter={(v) =>
                    `${v === 0 ? '0 HYPE' : v === 1 ? '1 HYPE' : '0.5 HYPE'}`
                  }
                  tick={{ fill: '#fff', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Line
                  type="monotone"
                  dataKey="hype"
                  stroke="#fff"
                  strokeWidth={2}
                  dot={false}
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
                    maxWidth: 160,
                    lineHeight: 1.3,
                  }}
                  labelStyle={{ color: '#fff', fontSize: 12, lineHeight: 1.3 }}
                  cursor={{ stroke: '#fff', strokeWidth: 1, opacity: 0.2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-default h-[60px] px-6">
          <div className="flex items-center gap-2">
            {/* <button className="flex items-center gap-1 border border-default rounded-default px-3 py-1.5 text-sm hover:bg-white/5">
              <Star size={16} className="text-yellow-400" />
              <span>+0</span>
            </button> */}
            <button
              className="flex items-center gap-1 border border-default rounded-default px-3 py-1.5 text-sm hover:bg-white/5"
              disabled
            >
              <img
                src="assets/icons/tokens/hype.svg"
                alt="HYPE"
                className="w-4 h-4"
              />
              <span>
                +
                {claimable.toLocaleString(undefined, {
                  maximumFractionDigits: 8,
                })}
              </span>
            </button>
          </div>
          {claimableRaw === BigInt(0) ? (
            <Button
              disabled
              className="!bg-[#2B2B2B] text-white/50 text-sm font-medium rounded-[10px] uppercase px-4 py-2 cursor-not-allowed"
            >
              Nothing to Claim
            </Button>
          ) : claimableRaw < MIN_CLAIMABLE ? (
            <TooltipToUse
              text="Cannot claim under 0.1 HYPE"
              placement="top"
              toolTipClassName="!text-xs"
            >
              <div>
                <Button
                  disabled
                  className="!bg-[#2B2B2B] text-white/50 text-sm font-medium rounded-[10px] uppercase px-4 py-2 cursor-not-allowed"
                >
                  Claim
                </Button>
              </div>
            </TooltipToUse>
          ) : (
            <Button
              onClick={handleClaim}
              disabled={claiming}
              className="!bg-white text-sm font-medium rounded-[10px] uppercase px-4 py-2"
            >
              {claiming ? 'Claiming…' : 'Claim'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HypeRewards;
