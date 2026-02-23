import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Link2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClientPortal } from '../../ClientPortal';
import { TokenIcon } from '../../tokenIcon.component';

export const HowMigrationWorksModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [steps, setSteps] = useState(1);

  const goToNextStep = () => {
    if (steps === 3) {
      onClose();
      return;
    }
    setSteps(steps + 1);
  };

  const goToPreviousStep = () => {
    if (steps === 1) return;
    setSteps(steps - 1);
  };

  useEffect(() => {
    if (isOpen) setSteps(1);
  }, [isOpen]);

  return (
    <ClientPortal>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="border-default rounded-default main-bg w-lg border p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-wide text-white">How it works?</h2>
                <div className="flex items-center gap-2">
                  <button className="border-default rounded-default card-bg border px-1 text-xs font-semibold tracking-wider text-white">
                    {steps}/3
                  </button>
                  <X
                    onClick={onClose}
                    className="cursor-pointer"
                    size={16}
                  />
                </div>
              </div>

              {steps === 1 ? (
                <div className="pointer-events-none my-4">
                  <div className="relative mb-4 flex h-[6rem] flex-col items-start justify-between overflow-hidden rounded-xl">
                    <div className="absolute inset-0 z-0">
                      <img
                        src="/assets/icons/home/migrationModalBg.svg"
                        className="h-full w-full object-cover opacity-70"
                        alt=""
                      />
                    </div>
                    <div className="relative z-20 flex w-full items-center justify-between px-4 py-2">
                      <p className="text-2xl font-bold tracking-wider text-white uppercase">
                        Create Hyperliquid Listing
                      </p>
                    </div>
                    <p className="z-20 w-full px-4 pb-2.5 text-[11px] font-medium tracking-wider">
                      Funnel lets anyone create a listing campaign that can be openly sponsored by teams, treasuries, or
                      the community.
                    </p>
                  </div>
                  <div className="mb-4">
                    <p className="mb-2 text-xs font-medium tracking-wide text-white capitalize">Select your Network</p>
                    <button className="border-default card-bg flex w-full items-center justify-between rounded-lg border px-3 py-2">
                      <div className="flex items-center gap-2">
                        <TokenIcon
                          src={null}
                          symbol="HYPE"
                          size={8}
                        />
                        <p className="text-sm font-semibold">HYPE</p>
                      </div>
                      <ChevronDown
                        size={17}
                        fill="white"
                      />
                    </button>
                  </div>
                  <div className="mb-6">
                    <p className="mb-2 text-xs font-medium tracking-wide text-white capitalize">Enter Token Address</p>
                    <div className="border-default card-bg flex w-full items-center justify-between rounded-lg border px-3 py-2">
                      <input
                        type="text"
                        placeholder="0x1234....abcd"
                        className="h-full w-full border-none bg-transparent py-1 text-sm font-semibold tracking-wider outline-none placeholder:text-white/50"
                      />
                    </div>
                  </div>
                </div>
              ) : steps === 2 ? (
                <div className="pointer-events-none my-4">
                  <div className="relative mb-4 flex h-[6rem] flex-col items-start justify-between overflow-hidden rounded-xl">
                    <div className="absolute inset-0 z-0">
                      <img
                        src="/assets/icons/home/migrationModalBg.svg"
                        alt=""
                        className="h-full w-full object-cover opacity-70"
                      />
                    </div>
                    <div className="relative z-20 flex w-full items-center justify-between px-4 py-2">
                      <p className="text-2xl font-bold tracking-wider text-white uppercase">Sponsor Listing</p>
                    </div>
                    <p className="z-20 w-full px-4 pb-2.5 text-[11px] font-medium tracking-wider">
                      Sponsors collectively build the token's "war chest," used to win the Dutch auction for listing.
                    </p>
                  </div>
                  <div>
                    <img
                      src="/assets/icons/home/newSponsor.png"
                      alt=""
                      className="h-full w-full"
                    />
                  </div>
                </div>
              ) : (
                <div className="my-5">
                  <div className="relative mb-4 flex h-[6rem] flex-col items-start justify-between overflow-hidden rounded-xl">
                    <div className="absolute inset-0 z-0 h-full w-full">
                      <img
                        src="/assets/icons/home/migrationCoins.svg"
                        alt=""
                        className="h-full w-full object-cover opacity-70"
                      />
                    </div>
                    <div className="relative z-20 flex w-full items-center justify-between px-4 py-2">
                      <p className="text-2xl font-bold tracking-wider text-white uppercase">
                        Deploying on Hyperliquid!
                      </p>
                    </div>
                    <p className="z-20 w-full px-4 pb-2.5 text-[11px] font-medium tracking-wider">
                      Once the listing's war chest reaches the target auction price, Funnel automatically executes the
                      Dutch auction purchase for Hyperliquid Spot.
                    </p>
                  </div>
                  <div className="border-default rounded-default relative border bg-[#1A1A1A] px-4 py-3">
                    <p className="text-sm font-medium tracking-wide text-white">
                      Funnel then deploys the token's LayerZero OFT bridge - linking the token across:
                    </p>
                    <div className="my-3 flex items-center justify-around rounded-md border border-[#00D395] bg-[#00543B] py-0.5">
                      <p className="font-semibold text-white">Native Chain</p>
                      <img
                        src="/assets/icons/home/arrow_range.svg"
                        alt="Arrow"
                        className="h-4 w-4"
                      />
                      <p className="font-semibold text-white">HyperEVM</p>
                      <img
                        src="/assets/icons/home/arrow_range.svg"
                        alt="Arrow"
                        className="h-4 w-4"
                      />
                      <p className="font-semibold text-white">HyperCore</p>
                    </div>
                    <div className="text-white">
                      <p className="inline text-sm font-medium tracking-wide">
                        After the bridge goes live, the token is officially listed & will be tradable on
                      </p>
                      <Link
                        href={'https://app.hyperliquid.xyz'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative top-1 mx-2 inline-flex items-center gap-1 rounded-md border-[1.5px] border-[#0250D7] bg-[#0250d777] px-2">
                        <Link2
                          size={16}
                          color="#05A5FF"
                        />
                        <span
                          style={{
                            background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            alignItems: 'center',
                            textTransform: 'none',
                          }}
                          className="relative bottom-0.5 leading-tight">
                          app.hyperliquid.xyz
                        </span>
                      </Link>
                    </div>
                    <div className="absolute -right-7 -bottom-10 h-24 w-24">
                      <img
                        src="/assets/icons/home/coin.svg"
                        className="h-full w-full object-contain"
                        alt=""
                      />
                    </div>
                  </div>
                </div>
              )}

              {steps === 3 ? (
                <div className="flex items-center justify-between gap-3">
                  <button
                    onClick={goToPreviousStep}
                    className="rounded-default border-default w-full max-w-1/3 border bg-[var(--color-card-secondary)] py-1.5 text-sm font-medium text-white">
                    Back
                  </button>
                  <button
                    onClick={goToNextStep}
                    className="rounded-default w-full bg-[#F5F5F5] py-1.5 text-sm font-semibold text-black">
                    Finish
                  </button>
                </div>
              ) : steps === 2 ? (
                <div className="flex items-center justify-between gap-3">
                  <button
                    onClick={goToPreviousStep}
                    className="rounded-default border-default w-full max-w-1/3 border bg-[var(--color-card-secondary)] py-1.5 text-sm font-medium text-white">
                    Back
                  </button>
                  <button
                    onClick={goToNextStep}
                    className="rounded-default w-full bg-[#F5F5F5] py-1.5 text-sm font-semibold text-black">
                    Next
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <button
                    onClick={goToNextStep}
                    className="rounded-default w-full bg-[#F5F5F5] py-1.5 text-sm font-semibold text-black">
                    Next
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
