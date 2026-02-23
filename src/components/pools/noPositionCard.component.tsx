import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

const CARD_HEIGHT_MOBILE = 567;

type NoPositionsCardProps = {
  onExplore?: () => void;
  onConnect?: () => void;
  connectLabel?: string;
};

export const NoPositionsCard: React.FC<NoPositionsCardProps> = ({
  onExplore,
  onConnect,
  connectLabel,
}) => {
  const router = useRouter();

  const handleExplore = useMemo(
    () =>
      onExplore ??
      (() => {
        router.push('/pools/explore');
      }),
    [onExplore, router],
  );

  const handleConnect = useMemo(
    () =>
      onConnect ??
      (() => {
        router.push('/pools/new');
      }),
    [onConnect, router],
  );

  return (
    <div className="flex justify-center">
      <div className="flex w-full flex-col items-center gap-6 lg:hidden">
        <div
          className="relative flex w-full items-center justify-center overflow-hidden rounded-[12px] text-center text-white shadow-[0_18px_36px_rgba(2,9,28,0.45)] lg:rounded-[24px]"
          style={{
            height: `${CARD_HEIGHT_MOBILE}px`,
          }}
        >
          <img
            src="/assets/images/pools/poolsCardsMobileBg.svg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="relative flex w-full max-w-[289px] flex-col items-center gap-6 px-5">
            <div className="w-10 h-10 mx-auto bg-gradient-to-b from-[#022D92] to-[#010E2C] rounded-xl flex items-center justify-center border border-gray-500/50 p-2.5 mb-2 ">
              <img
                src="/assets/icons/pools/feature.svg"
                alt="No positions"
                className="h-6 w-6"
              />
            </div>
            <div className="space-y-3">
              <p className="text-[26px] font-semibold leading-snug">No Positions</p>
              <p className="text-xs leading-relaxed text-white/85">
                You don’t have any liquidity positions. Create a new position to start earning
                fees and rewards on eligible pools.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3">
              <button
                onClick={handleExplore}
                className="w-full rounded-xl bg-[#1B1C20] py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
              >
                Explore Pools
              </button>
              <button
                onClick={handleConnect}
                className="w-full rounded-xl border border-white/25 bg-white py-3 text-xs font-semibold uppercase tracking-[0.12em] text-black shadow-[0_10px_20px_rgba(10,24,66,0.25)]"
              >
                {connectLabel ?? 'Connect Wallet'}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden flex-col items-center pt-6 text-center lg:flex">
        <div className="w-10 h-10 mx-auto bg-gradient-to-b from-[#022D92] to-[#010E2C] rounded-xl flex items-center justify-center border border-gray-500/50 p-2.5 mb-2">
          <img
            src="/assets/icons/pools/feature.svg"
            alt=""
            className="w-full h-full object-contain relative bottom-0.5"
          />
        </div>
        <p className="text-xl font-semibold mb-2">No positions</p>
        <p className="text-white/50 text-sm mb-4 max-w-md mx-auto font-normal">
          You don't have any liquidity positions. Create a new position to start earning
          fees and rewards on eligible pools.
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={handleExplore}
            className="px-6 py-2 card-bg border border-default rounded-md font-semibold text-xs"
          >
            EXPLORE POOLS
          </button>
          <button
            onClick={handleConnect}
            className="px-6 py-2 bg-white text-black rounded-md font-semibold text-xs"
          >
            {connectLabel ?? 'NEW POSITIONS'}
          </button>
        </div>
      </div>
    </div>
  );
};
