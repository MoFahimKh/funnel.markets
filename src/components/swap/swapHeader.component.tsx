import { usePrivy } from '@privy-io/react-auth';
import { AnimatePresence, motion } from 'framer-motion';
import { Info } from 'lucide-react';
import { Dispatch, SetStateAction, useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { Tooltip } from '../common/tooltip';
import OrderHistory from './orderHistory.component';

export const SwapHeader = ({
  historyTrigger,
  isLiquidSwapEnable,
  setIsLiquidSwapEnable,
}: {
  historyTrigger: any;
  isLiquidSwapEnable: boolean;
  setIsLiquidSwapEnable: Dispatch<SetStateAction<boolean>>;
}) => {
  const [settingModal, setSettingModal] = useState(false);
  const { authenticated } = usePrivy();
  const [maxSlippage, setMaxSlippage] = useState('Auto');
  const [txDeadline, setTxDeadline] = useState('30');
  const [customSlippage, setCustomSlippage] = useState('2.5');
  const modalRef = useRef<HTMLDivElement>(null);
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false);

  return (
    <>
      <div className="relative flex h-[5.5rem] w-full flex-col justify-between rounded-lg">
        <div
          className="absolute inset-0 overflow-hidden rounded-lg opacity-80"
          style={{
            backgroundImage: `url('/assets/icons/swapbg.webp')`,
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
          }}
        />
        <div className="flex w-full items-start justify-between px-4 pt-2">
          <h1 className="z-10 text-3xl font-bold text-white uppercase md:text-4xl">Swap</h1>
          <div className="z-20 mt-2 flex items-center gap-4">
            {/* <Tooltip text="Swap using liquidSwap">
              <button
              onClick={() => setIsLiquidSwapEnable(!isLiquidSwapEnable)}
              className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors duration-300 ${isLiquidSwapEnable ? 'bg-blue-700' : 'bg-[#1f1f1f]'
                }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-300 ${isLiquidSwapEnable ? 'translate-x-4' : 'translate-x-1'
                  }`}
              />
            </button>
            </Tooltip> */}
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

            <div
              ref={modalRef}
              className="relative z-20 flex items-center">
              <motion.button
                onClick={() => setSettingModal(!settingModal)}
                className="bg-transparent">
                <img
                  src="/assets/icons/settings.svg"
                  alt="settings"
                  className="h-4 w-4"
                />
              </motion.button>
              <AnimatePresence>
                {settingModal && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="main-bg rounded-default border-default absolute top-6 -right-3 z-20 w-64 space-y-2 border py-2 pr-2 pl-4">
                    <div className="flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        Max Slippage{' '}
                        <Info
                          fill="#727272"
                          color="black"
                          size={14}
                        />
                      </p>
                      <div className="card-bg border-default flex items-center justify-between gap-1 rounded border px-1 py-0.5">
                        <button
                          onClick={() => setMaxSlippage('Auto')}
                          className={`rounded-xs px-1.5 text-xs font-semibold transition-colors ${
                            maxSlippage === 'Auto' ? 'bg-blue-700 text-white' : 'text-white/70 hover:text-white'
                          }`}>
                          Auto
                        </button>
                        <input
                          type="number"
                          value={customSlippage}
                          onChange={(e) => {
                            setCustomSlippage(e.target.value);
                            setMaxSlippage('Custom');
                          }}
                          className={twMerge(
                            'w-9 border-none bg-transparent px-1 py-0.5 text-center text-xs font-semibold outline-none placeholder:text-white/40',
                            maxSlippage === 'Auto' ? 'text-muted' : 'text-white',
                          )}
                          placeholder="2.5"
                        />
                        <p className="text-muted text-xs font-semibold">%</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        Tx. deadline{' '}
                        <Info
                          fill="#727272"
                          color="black"
                          size={14}
                        />
                      </p>
                      <div className="card-bg border-default rounded-default flex items-center justify-between gap-1 border px-1 py-0.5">
                        <input
                          type="number"
                          value={txDeadline}
                          onChange={(e) => setTxDeadline(e.target.value)}
                          className="w-12 border-none bg-transparent px-1 py-0.5 text-xs font-medium text-white outline-none placeholder:text-white/40"
                          placeholder="30"
                        />
                        <p className="text-muted text-xs font-semibold">minutes</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <motion.button className="flex items-center bg-transparent">
              <Tooltip
                text="Learn more about how Funnel routes fees and distributes value across War Chests, buybacks, and rewards in the docs."
                link="https://docs.funnel.markets/about-funnel/for-tokens">
                <img
                  src="/assets/icons/info.svg"
                  alt="info"
                  className="h-4 w-4 rotate-180"
                />
              </Tooltip>
            </motion.button>
          </div>
        </div>
        <p className="z-10 w-full px-4 pb-3 text-[11px] font-semibold tracking-wide text-white md:text-xs">
          Smart-routed swaps across all HyperEVM DEXs for optimal execution.
        </p>
      </div>
      <OrderHistory
        historyTrigger={historyTrigger}
        orderHistoryOpen={orderHistoryOpen}
        setOrderHistoryOpen={setOrderHistoryOpen}
      />
    </>
  );
};
