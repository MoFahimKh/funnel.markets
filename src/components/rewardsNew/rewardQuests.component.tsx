import { Bubbles, ChartNoAxesCombined, Gem, Sparkles } from 'lucide-react';
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar';

const questData = [
  { value: 60, max: 100, label: '+1,500', desc: 'Refer 3 more people' },
  { value: 30, max: 100, label: '+1,500', desc: 'Trade 5 more HYPE in Volume' },
  { value: 80, max: 100, label: '+1,500', desc: 'Make 10 more transactions' },
  { value: 50, max: 100, label: '+1,500', desc: 'Make 10 more swaps' },
];

const QuestItem = ({
  value,
  max,
  label,
  desc,
}: {
  value: number;
  max: number;
  label: string;
  desc: string;
}) => (
  <div className="flex flex-col items-center gap-4 text-center">
    <div className="w-24 h-full flex items-center justify-between">
      <CircularProgressbar
        value={value}
        maxValue={max}
        text={label}
        strokeWidth={8}
        styles={buildStyles({
          pathColor: '#444',
          trailColor: '#222',
          textColor: '#fff',
          textSize: '1.2rem',
        })}
      />
    </div>
    <p className="text-xs text-white w-32 h-8 font-medium">{desc}</p>
  </div>
);

export const QuestsNew = () => {
  return (
    <div className="border-b border-l border-solid border-[#454545B2] flex flex-col h-full">
      <div className="border-b border-default px-4">
        <div className="flex h-10 items-center gap-2">
          <Sparkles size={15} className="text-white" />
          <span className="text-white uppercase text-sm font-bold">
            Quests
          </span>
        </div>
      </div>
      <div className="flex flex-col flex-grow relative h-full">
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center backdrop-blur-sm bg-black/30 gap-3">
          <Sparkles size={30} fill="#727272" color="#727272" />
          <span className="text-lg font-semibold text-[#727272] tracking-wider uppercase">
            Coming Soon
          </span>
        </div>
        <div className="py-4 border-b border-default flex flex-col gap-4">
          <div className="flex justify-between items-center mb-2 px-4">
            <h3 className="text-xs font-medium uppercase text-white flex items-center gap-2">
              <Bubbles size={14} />
              Points Breakdown
            </h3>
            <p className="text-xs text-muted">
              You've earned a total of{' '}
              <span className="text-white font-bold">0</span> Acc8x points!
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2 px-4">
            <div className="bg-[#1B1B1B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1  text-base">
                <ChartNoAxesCombined size={12} fill="white" />
                <Gem size={12} /> 0
              </p>
              <p className="text-sm text-white flex items-center justify-center gap-1 font-medium">
                Trading
              </p>
            </div>
            <div className="bg-[#1B1B1B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1 text-base">
                <ChartNoAxesCombined size={12} fill="white" />
                <Gem size={12} /> 0
              </p>
              <p className="text-sm text-white flex items-center justify-center gap-1 font-medium">
                LP
              </p>
            </div>
            <div className="bg-[#1B1B1B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1 text-base">
                <ChartNoAxesCombined size={12} fill="white" />
                <Gem size={12} /> 0
              </p>
              <p className="text-sm text-white flex items-center justify-center gap-1 font-medium">
                Bridge
              </p>
            </div>
            <div className="bg-[#1B1B1B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1 text-base">
                <ChartNoAxesCombined size={12} fill="white" />
                <Gem size={12} /> 0
              </p>
              <p className="text-sm text-white flex items-center justify-center gap-1 font-medium">
                Referrals
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-around py-8">
          {questData.map((q) => (
            <QuestItem key={q.desc} {...q} />
          ))}
        </div>
      </div>
    </div>
  );
};
