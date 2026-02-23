import React from 'react';

export const PerformanceInfo = () => {
  return (
    <div className="lg:w-[25%] px-6 pb-4 pt-6  border-default relative">
      <ComingSoonBanner />
      <div className="flex items-center justify-between">
        <span className="text-xs text-white font-medium uppercase">
          Performance
        </span>
        <span className="text-xs text-white font-medium uppercase">
          Last 30 Days
        </span>
      </div>
      <div className="mt-3 space-y-2.5 text-xs font-medium text-white">
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <GreenDot />
            <span className="text-white/80">{'> 500%'}</span>
          </div>
          <span>543</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <GreenDot />
            <span className="text-white/80">{'200% --> 500%'}</span>
          </div>
          <span>345</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <GreenDot />
            <span className="text-white/80">{'100% --> 200%'}</span>
          </div>
          <span>1875</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <RedDot />
            <span className="text-white/80">{'0% --> 100%'}</span>
          </div>
          <span>211</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <RedDot />
            <span className="text-white/80">{'-50% --> 0%'}</span>
          </div>
          <span>109</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center gap-1">
            <RedDot />
            <span className="text-white/80">{'-50% --> 100%'}</span>
          </div>
          <span>134</span>
        </div>
        <div className="w-full h-[5px] mt-5 bg-gradient-to-r from-[#00D395] via-[#00D395] to-[#FF0000] rounded-full" />
      </div>
    </div>
  );
};

const ComingSoonBanner = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
    <span className="text-muted text-sm font-semibold uppercase">
      Coming Soon
    </span>
  </div>
);

const RedDot = () => (
  <span className="inline-block w-2 h-2 bg-red-500 rounded-full" />
);

const GreenDot = () => (
  <span className="inline-block w-2 h-2 bg-green-500 rounded-full" />
);
