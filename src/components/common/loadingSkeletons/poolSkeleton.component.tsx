const shimmer =
  'relative overflow-hidden before:content-[""] before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer2_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent';

const SkelLine = ({ className = '' }: { className?: string }) => (
  <div className={`bg-white/10 rounded ${shimmer} ${className}`} />
);

const SkelCircle = ({ size = 40 }: { size?: number }) => (
  <div
    className={`rounded-full bg-white/10 ${shimmer}`}
    style={{ width: size, height: size }}
  />
);

const SkelBadge = () => <SkelLine className="h-4 w-16" />;

export const SkeletonMetricCard = () => (
  <div className="main-bg border border-default rounded-xl">
    <div className="flex justify-between items-start mb-3 p-4">
      <SkelLine className="h-4 w-24" />
      <SkelLine className="h-5 w-20" />
    </div>
    <div className="h-[150px] p-3">
      <div className={`h-full w-full rounded-md bg-white/5 ${shimmer}`} />
      {/* <div className={`h-full w-full rounded-md bg-white/5 `} /> */}
    </div>
  </div>
);

export const SkeletonPoolRow = () => (
  <div className="border border-default bg-white/5 overflow-hidden">
    <div className="flex flex-col sm:grid sm:grid-cols-11 gap-4 p-4 sm:items-center">
      <div className="sm:col-span-3 flex items-center gap-3">
        <div className="flex items-center -space-x-3">
          <SkelCircle size={40} />
          <SkelCircle size={40} />
        </div>
        <div className="space-y-2">
          <SkelLine className="h-4 w-32" />
          <div className="flex gap-2">
            <SkelBadge />
            <SkelBadge />
          </div>
        </div>
      </div>

      <div className="flex sm:hidden flex-row justify-around text-left w-full">
        <div className="flex flex-col gap-1">
          <SkelLine className="h-3 w-14" />
          <SkelLine className="h-4 w-16" />
        </div>
        <div className="flex flex-col gap-1">
          <SkelLine className="h-3 w-16" />
          <SkelLine className="h-4 w-20" />
        </div>
        <div className="flex flex-col gap-1">
          <SkelLine className="h-3 w-12" />
          <SkelLine className="h-4 w-16" />
        </div>
        <div className="flex flex-col gap-1">
          <SkelLine className="h-3 w-16" />
          <SkelLine className="h-4 w-20" />
        </div>
      </div>

      <div className="hidden sm:flex sm:col-span-1 flex-col items-center justify-center gap-2">
        <SkelLine className="h-3 w-12" />
        <SkelLine className="h-4 w-16" />
      </div>

      <div className="hidden sm:flex sm:col-span-2 flex-col items-center justify-center gap-2">
        <SkelLine className="h-3 w-16" />
        <SkelLine className="h-4 w-20" />
      </div>

      <div className="hidden sm:flex sm:col-span-1 flex-col items-center justify-center gap-2">
        <SkelLine className="h-3 w-10" />
        <SkelLine className="h-4 w-16" />
      </div>

      <div className="hidden sm:flex sm:col-span-2 flex-col items-center justify-center gap-2">
        <SkelLine className="h-3 w-20" />
        <SkelLine className="h-4 w-24" />
      </div>

      <div className="sm:col-span-2 flex items-center justify-around sm:justify-end gap-2">
        <SkelLine className="h-7 w-24 rounded-md" />
        <SkelLine className="h-7 w-28 rounded-md" />
      </div>
    </div>
  </div>
);
