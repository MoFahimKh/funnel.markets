import {
  Star,
  Users,
  Bubbles,
  ShoppingCart,
  Sparkles,
  Gem,
} from 'lucide-react';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

const questData = [
  { value: 60, max: 100, label: '+1,500', desc: 'Refer 3 more people' },
  { value: 30, max: 100, label: '+1,500', desc: 'Trade 5 more HYPE in Volume' },
  { value: 80, max: 100, label: '+1,500', desc: 'Make 10 more transactions' },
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
    <p className="text-xs text-white w-32 h-8">{desc}</p>
  </div>
);

const Quests = () => {
  return (
    <div className="main-bg border-b border-solid border-[#454545B2] flex flex-col">
      <div className="h-10 flex items-center border-b border-default gap-2">
        <Sparkles size={15} className="text-white ml-4" />
        <span className="text-white uppercase text-sm font-medium py-3">
          Quests
        </span>
      </div>
      <div className="flex flex-col flex-grow relative h-full">
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center backdrop-blur-sm bg-[#1F1F1F]/40 gap-2">
          <Sparkles size={35} className="text-[#727272]" />
          <span className="text-xl font-semibold text-[#727272]">
            COMING SOON
          </span>
        </div>
        <div className="py-4 border-b border-default flex flex-col gap-4 h-[40%]">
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
          <div className="grid grid-cols-3 gap-2 px-10">
            <div className="bg-[#17181B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1 ">
                <Gem size={12} /> 0
              </p>
              <p className="text-xs text-white flex items-center justify-center gap-1">
                <ShoppingCart size={12} /> Trading
              </p>
            </div>
            <div className="bg-[#17181B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1">
                <Gem size={12} /> 0
              </p>
              <p className="text-xs text-white flex items-center justify-center gap-1">
                <Star size={12} /> Quests
              </p>
            </div>
            <div className="bg-[#17181B] rounded-sm p-4 text-center border border-[#454545]/50">
              <p className="text-white font-bold flex items-center justify-center gap-1">
                <Gem size={12} /> 0
              </p>
              <p className="text-xs text-white flex items-center justify-center gap-1">
                <Users size={12} /> Referrals
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-around py-8">
          {questData.map((q, i) => (
            <QuestItem key={i} {...q} />
          ))}
        </div>
      </div>
    </div>
  );
};
export default Quests;
