import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { funnelClient } from '@/lib/apolloClient';
import { formatTokenValue, formatUSD } from '@/utils/formatNumbers';
import { useMemo, useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { TokenIcon } from '../common/tokenIcon.component';
import { X } from 'lucide-react';
import { FeeTier } from '../common/feeTier.component';
import { motion } from 'framer-motion';
import { Pool } from './poolRow.component';
import { GET_INDIVIDUAL_POOL_DAY_DATA } from '@/app/graphql/queries';

const CustomTooltip = ({
  active,
  payload,
  baseSymbol,
  quoteSymbol,
  activeMetric,
}: {
  active?: boolean;
  payload?: any[];
  baseSymbol: string;
  quoteSymbol: string;
  activeMetric: Metric;
}) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload as { value: number; dateLabel: string };

  let mainLine: string | null;

  switch (activeMetric) {
    case 'APR': {
      const pct = Number.isFinite(point.value)
        ? point.value.toFixed(2)
        : '0.00';
      mainLine = `${pct}%`;
      break;
    }
    case 'PRICE': {
      const v = Number.isFinite(point.value) ? point.value : 0;
      const pretty = formatTokenValue(v, '$0.0000', 5, 4);
      mainLine = `1 ${baseSymbol} = ${pretty} ${quoteSymbol}`;
      break;
    }
    case 'TVL':
    case 'VOL': {
      mainLine = formatTokenValue(point.value, '$0.00', 3, 2);
      break;
    }
    default:
      mainLine = String(point.value ?? '');
  }

  return (
    <div className="rounded-md border border-default bg-[#0D0D0F]/95 px-3 py-2 shadow-lg">
      <div className="text-[10px] text-white/60">{point.dateLabel}</div>
      <div className="text-sm font-semibold text-white tracking-wide">
        {mainLine}
      </div>
    </div>
  );
};

type Metric = 'APR' | 'VOL' | 'TVL' | 'PRICE';
type Timeframe = '7D' | '30D';
const METRICS: Metric[] = ['APR', 'VOL', 'TVL', 'PRICE'];
const TIMEFRAMES: Timeframe[] = ['7D', '30D'];

export const PoolDetailsModal: React.FC<{
  pool: Pool;
  onClose: () => void;
}> = ({ pool, onClose }) => {
  const [activeMetric, setActiveMetric] = useState<Metric>('APR');
  const [timeframe, setTimeframe] = useState<Timeframe>('7D');

  const { data, loading, error } = useQuery(GET_INDIVIDUAL_POOL_DAY_DATA, {
    client: funnelClient,
    variables: {
      poolId: pool.poolId,
      days: timeframe === '7D' ? 7 : 30,
    },
    fetchPolicy: 'cache-and-network',
  });

  const chartData = useMemo(() => {
    if (!data?.pool?.poolDayData) return [];

    return [...data.pool.poolDayData].reverse().map((d: any) => {
      let value = 0;
      switch (activeMetric) {
        case 'APR':
          const tvl = Number(d.tvlUSD);
          const fees = Number(d.feesUSD);
          if (tvl > 0) {
            const dailyApr = (fees / tvl) * 365;
            value = dailyApr * 100;
          }
          break;
        case 'TVL':
          value = Number(d.tvlUSD);
          break;
        case 'VOL':
          value = Number(d.volumeUSD);
          break;
        case 'PRICE':
          value = Number(d.token1Price);
          break;
      }
      return {
        dateLabel: new Date(d.date * 1000).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        value,
      };
    });
  }, [data, activeMetric]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:grid md:place-items-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 backdrop-blur-sm"
      />

      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative w-full max-w-none md:min-w-md md:w-[32rem] border border-default rounded-t-2xl md:rounded-default main-bg px-4 py-4 md:px-5 md:py-5 z-10 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="flex items-center -space-x-2 md:-space-x-3">
              <TokenIcon symbol={pool.token0Symbol} src={null} size={8} />
              <TokenIcon symbol={pool.token1Symbol} src={null} size={8} />
            </div>
            <div>
              <p className="font-semibold text-white text-[24px] md:text-xl leading-none mb-0.5">
                {pool.pair}
              </p>
              <FeeTier fee={pool.feeTierBps / 10000} className="!text-[10px] md:!text-[11px]" />
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-md flex-shrink-0"
          >
            <X className="cursor-pointer" size={16} />
          </button>
        </div>

        <div className="flex flex-row items-stretch md:items-center justify-between gap-3 md:gap-0 mb-4">
          <div className="flex items-center justify-center rounded-sm overflow-hidden border border-default">
            {METRICS.map((label) => (
              <button
                key={label}
                onClick={() => setActiveMetric(label)}
                className={`text-[10px] md:text-[11px] font-medium px-2 md:px-2.5 py-1 border-r border-default last:border-r-0 transition-colors ${
                  activeMetric === label
                    ? 'bg-white/10 text-white'
                    : 'text-white/50 hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center rounded-sm overflow-hidden border border-default">
            {TIMEFRAMES.map((label) => (
              <button
                key={label}
                onClick={() => setTimeframe(label)}
                className={`text-[10px] md:text-[11px] font-medium px-2 md:px-2.5 py-1 border-r border-default last:border-r-0 transition-colors ${
                  timeframe === label
                    ? 'bg-white/10 text-white'
                    : 'text-white/50 hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-default rounded-default h-[12rem] md:h-[15rem] mb-4 p-2">
          {loading && (
            <div className="w-full h-full bg-white/5 animate-pulse rounded-md" />
          )}
          {error && (
            <div className="text-red-400 text-sm text-center pt-12 md:pt-16">
              Failed to load chart data.
            </div>
          )}
          {!loading && !error && chartData.length > 0 && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="dateLabel" hide />
                <YAxis hide domain={['dataMin', 'dataMax']} />
                <Tooltip
                  content={
                    <CustomTooltip
                      activeMetric={activeMetric}
                      baseSymbol={pool.token0Symbol}
                      quoteSymbol={pool.token1Symbol}
                    />
                  }
                  cursor={{ stroke: '#FFFFFF', strokeOpacity: 0.08 }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#chart-grad)"
                  dot={false}
                  activeDot={{ r: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-full py-2 rounded-default bg-white hover:bg-white/90 transition-colors text-black text-sm font-semibold"
        >
          Close
        </button>
      </motion.div>
    </div>
  );
};
