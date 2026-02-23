import { usePrivy } from '@privy-io/react-auth';
import { useState } from 'react';
import { Tooltip } from '../common/tooltip';
import BridgeTransxHistory from './bridgeTransxHistory.component';

export const BridgeBanner = ({
  historyTrigger,
  transxDetails,
}: {
  historyTrigger: number;
  transxDetails?: {
    hash: string | number;
    status: string;
  };
}) => {
  const { authenticated } = usePrivy();
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false);

  return (
    <>
      <div className="relative h-[7.5rem] rounded-lg md:h-[8rem]">
        <div
          className="absolute inset-0 overflow-hidden rounded-lg opacity-80"
          style={{
            backgroundImage: `url('/assets/icons/bridgeBg.webp')`,
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative flex h-full flex-col justify-between px-4 py-2">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-white md:text-4xl">BRIDGE</h1>
            <div className="flex items-center gap-4">
              {/* {authenticated && (
                <motion.button
                  onClick={() => setOrderHistoryOpen(true)}
                  className="flex items-center bg-transparent">
                  <Tooltip text="Order history">
                    <img
                      src="/assets/icons/alarm.svg"
                      alt="info"
                      className="h-[17px] w-[17px]"
                    />
                  </Tooltip>
                </motion.button>
              )} */}
              <button className="flex items-center rounded-lg transition-colors hover:bg-white/10">
                <Tooltip
                  text="Interested in migrating your token to Hyperliquid? Reach out to us via"
                  link="https://x.com/funnel_markets"
                  linkText="X!">
                  <img
                    src="/assets/icons/info.svg"
                    alt=""
                    className="h-4 w-4 rotate-180"
                  />
                </Tooltip>
              </button>
              {/* <button className="hover:bg-white/10 rounded-lg transition-colors">
              <img src="/assets/icons/settings.svg" alt="" className="w-4 h-4" />
          </button> */}
            </div>
          </div>
          <div>
            <p className="z-10 hidden w-full pb-1.5 text-xs font-semibold tracking-wide text-white md:block">
              0% Slippage, 0% Fees!
            </p>
            <p className="z-10 w-full pb-1 text-[11px] font-semibold tracking-wide text-white md:text-xs">
              A LayerZero-powered bridge supporting permissionless migration of assets from any chain to HyperEVM &
              HyperCore.
            </p>
          </div>
        </div>
      </div>
      <BridgeTransxHistory
        historyTrigger={historyTrigger}
        transxDetails={transxDetails}
        orderHistoryOpen={orderHistoryOpen}
        setOrderHistoryOpen={setOrderHistoryOpen}
      />
    </>
  );
};
