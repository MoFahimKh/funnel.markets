export const TerminalTokenInfoSkeleton = () => {
  return (
    <div className="flex w-full flex-col gap-2 px-4 py-3 md:flex-row md:gap-3">
      <div className="flex items-center gap-1">
        <div className="h-10 w-10 rounded-full bg-white/5" />
        <div className="h-6 w-32 rounded bg-white/5" />
      </div>
      <div className="flex w-full flex-col gap-2 md:flex-row md:flex-nowrap md:items-center md:justify-between md:gap-6">
        <div className="flex w-full items-center justify-between gap-4 md:contents">
          <div className="flex flex-col">
            <span className="h-3 w-16 rounded bg-white/5" />
            <div className="mt-1 h-4 w-24 rounded bg-white/5" />
          </div>

          <div className="flex flex-col">
            <span className="h-3 w-16 rounded bg-white/5" />
            <div className="mt-1 h-4 w-24 rounded bg-white/5" />
          </div>

          <div className="flex flex-col">
            <span className="h-3 w-16 rounded bg-white/5" />
            <div className="mt-1 h-4 w-24 rounded bg-white/5" />
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-4 md:contents">
          <div className="flex flex-col">
            <span className="h-3 w-16 rounded bg-white/5" />
            <div className="mt-1 h-4 w-24 rounded bg-white/5" />
          </div>

          <div className="flex flex-col">
            <span className="h-3 w-16 rounded bg-white/5" />
            <div className="mt-1 h-4 w-32 rounded bg-white/5" />
          </div>
        </div>
      </div>
    </div>
  );
};
