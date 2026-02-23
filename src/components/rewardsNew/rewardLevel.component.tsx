type RewardLevelProps = {
  progress?: number;
};

export const RewardLevel: React.FC<RewardLevelProps> = ({ progress = 1 }) => {
  const pct = Math.max(0, Math.min(1, progress)) * 100;

  return (
    <div className="space-y-2 w-full border-b border-[#454545B2] p-4 text-[7px] lg:text-xs">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-1">
          <img
            src="/assets/icons/reward/upward.svg"
            alt=""
            className="icon object-contain"
          />
          <p className="text-white font-medium leading-tight">
            Next Level:&nbsp;
            <span className="font-semibold text-[#05A5FF]">
              2X&nbsp;Multiplier for Points
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          <img
            src="/assets/icons/reward/diamond.svg"
            alt=""
            className="icon object-contain"
          />
          <p className="text-muted font-medium leading-tight">
            Reward tiers coming soon! Watch this space
            {/* <span className="text-[#D39629] font-semibold">Pilot</span> */}
          </p>
        </div>
      </div>

      <div
        className="relative w-full h-1.5 rounded-full overflow-hidden"
        style={{ background: '#1A1A1A' }}
        aria-label="Reward progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuenow={Math.round(pct)}
        aria-valuemax={100}
      >
        <div
          className="absolute inset-y-0 left-0"
          style={{
            width: `${pct}%`,
            background: '#05A5FF',
            clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 100%, 0 100%)',
          }}
        />
      </div>
    </div>
  );
};
