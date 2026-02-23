'use client';

import { formatTokenValue, formatUSDOrSub } from '@/utils/formatNumbers';
import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  Tooltip,
} from 'recharts';

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border border-default bg-[#0D0D0F]/95 px-3 py-2 shadow-lg">
      <div className="text-[10px] text-white/60">{point.dateLabel}</div>
      <div className="text-sm font-semibold text-white [word-spacing:-2px]">
        {formatTokenValue(Number(point.value), '0.00', 3, 2, true)}
      </div>
    </div>
  );
};

type MetricCardProps = {
  title: string;
  value: React.ReactNode;
  data: Array<{ dateLabel: string; value: number }>;
  type?: 'area' | 'bar';
  gradientId: string;
  timeframes?: string[];
  activeTimeframe?: string;
  onChangeTimeframe?: (tf: any) => void;
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  data,
  type = 'area',
  gradientId,
  timeframes,
  activeTimeframe,
  onChangeTimeframe,
}) => (
<div className="main-bg flex flex-col border border-default rounded-xl max-h-[135px] sm:max-h-full flex-1 min-w-[90px] transition-all duration-200 ease-in-out">
    <div className="flex flex-col sm:flex-row justify-between items-start sm:mb-3 px-2 pt-2 sm:p-4">
      <div className="flex items-center gap-4">
        <h3 className="font-bold text-[8px] sm:text-sm text-white/80">{title}</h3>

        {!!timeframes?.length && onChangeTimeframe && (
          <div className="gap-1 hidden sm:flex">
            {timeframes.map((tf) => (
              <button
                key={tf}
                onClick={() => onChangeTimeframe(tf)}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                  activeTimeframe === tf
                    ? 'bg-white/10 text-white'
                    : 'text-white/50 hover:text-white/70'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="sm:font-semibold font-bold text-[12px] sm:text-[16px] sm:mb-4 text-muted [word-spacing:-2px]">
        {value}
      </div>
    </div>

    <div className="h-20 sm:h-32">
      <ResponsiveContainer width="100%" height="100%">
        {type === 'area' ? (
          <AreaChart data={data}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="dateLabel" hide />
            <YAxis hide />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: '#FFFFFF', strokeOpacity: 0.08 }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#3B82F6"
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 2 }}
            />
          </AreaChart>
        ) : (
          <BarChart data={data}>
            <XAxis dataKey="dateLabel" hide />
            <YAxis hide />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'rgba(255,255,255,0.06)' }}
            />
            <Bar dataKey="value" fill="#3B82F6" radius={[2, 2, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  </div>
);
