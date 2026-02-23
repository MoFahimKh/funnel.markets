import { formatTokenValue } from '@/utils/formatNumbers';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClientPortal } from '../../ClientPortal';
import { InlineShimmer } from '../../loadingSkeletons/inlineShimmer';
import { TokenIcon } from '../../tokenIcon.component';

const Networks = [
  { name: 'Hyperliquid', symbol: 'HYPE' },
  { name: 'Binance Smart Chain', symbol: 'BSC' },
  { name: 'Solana', symbol: 'SOL' },
];

export const MigrationStepsModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [steps, setSteps] = useState(1);

  const goToNextStep = () => {
    if (steps === 3) {
      onClose();
      return;
    }
    setSteps(steps + 1);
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
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="border-default rounded-default main-bg w-md border p-6">
              <ModalHeader
                onClose={onClose}
                stepNumber={steps}
              />
              <MigrationModalForms stepNumber={steps} />
              <button
                onClick={goToNextStep}
                className="w-full rounded-md bg-white py-2 text-sm font-semibold tracking-wide text-black">
                {steps === 3 ? 'Finish' : steps === 2 ? 'Submit' : 'Next'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};

const ModalHeader = ({ onClose, stepNumber }: { onClose: () => void; stepNumber: number }) => {
  if (stepNumber === 1) {
    return (
      <div className="relative mb-4 flex h-[7rem] flex-col items-start justify-between overflow-hidden rounded-xl">
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/images/migrationModal.jpg"
            alt=""
            className="h-full w-full opacity-70"
          />
        </div>
        <div className="relative z-20 flex w-full items-center justify-between px-4 py-2">
          <p className="text-2xl font-bold tracking-wider text-white uppercase">Create Hyperliquid Listing</p>
          <X
            onClick={onClose}
            className="cursor-pointer text-white transition-all duration-200 hover:opacity-70"
            size={17}
            strokeWidth={3}
          />
        </div>
        <p className="z-20 w-full px-4 pb-2.5 text-xs font-medium tracking-wider">
          Lorem ipsum dolor sit amet consectetur adipisicing elit. Illo nulla in similique fugit cum distinctio sed,
          delectus atque.
        </p>
      </div>
    );
  }

  if (stepNumber === 2) {
    return (
      <div className="relative mb-4 flex h-[7rem] flex-col items-start justify-between overflow-hidden rounded-xl">
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/images/migrationModal.jpg"
            alt=""
            className="h-full w-full opacity-70"
          />
        </div>
        <div className="relative z-20 flex w-full items-center justify-between px-4 py-2">
          <p className="text-2xl font-bold tracking-wider text-white uppercase">Sponsor</p>
          <X
            onClick={onClose}
            className="cursor-pointer text-white transition-all duration-200 hover:opacity-70"
            size={17}
            strokeWidth={3}
          />
        </div>
        <p className="z-20 w-full px-4 pb-2.5 text-xs font-medium tracking-wider">
          Lorem ipsum dolor sit amet consectetur adipisicing elit. Illo nulla in similique fugit cum distinctio sed,
          delectus atque.
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase">Sponsor</h2>
        <X
          onClick={onClose}
          className="cursor-pointer text-white transition-all duration-200 hover:opacity-70"
          size={17}
          strokeWidth={3}
        />
      </div>
      <div className="rounded-default relative mb-2 h-[14rem] flex-col overflow-hidden">
        <video
          src="/assets/animations/rewards/pips.webm"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
          autoPlay
          loop
          muted
          playsInline
          webkit-playsinline="true"
          controls={false}
          controlsList="nodownload nofullscreen noplaybackrate noremoteplayback"
          disablePictureInPicture
          preload="auto"
          poster="/assets/animations/rewards/poster.jpg"
        />
      </div>
    </div>
  );
};

const MigrationModalForms = ({ stepNumber }: { stepNumber: number }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [amount, setAmount] = useState('');
  const [txLoading, setTxLoading] = useState(false);

  if (stepNumber === 1) {
    return (
      <>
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
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium tracking-wide text-white capitalize">Enter Token Address</p>
          <div className="border-default card-bg flex w-full items-center justify-between rounded-lg border px-3 py-2">
            <input
              type="text"
              placeholder="0x1234....abcd"
              className="h-full w-full border-none bg-transparent py-1 text-sm font-semibold tracking-wider outline-none placeholder:text-white/50"
            />
          </div>
        </div>
        <div className="border-default mt-6 border-t py-6">
          <div className="card-bg border-default flex w-full items-center justify-between rounded-lg border px-3 py-3">
            <div className="flex flex-col items-start space-y-3">
              <p className="text-sm font-medium text-white uppercase">Token</p>
              <p className="text-sm font-medium text-white uppercase">name</p>
              <p className="text-sm font-medium text-white uppercase">icon</p>
            </div>
            <div className="flex flex-col items-end space-y-3">
              <p className="text-sm font-medium text-white uppercase">HYPE</p>
              <p className="text-sm font-medium text-white uppercase">Hyperliquid</p>
              <TokenIcon
                src={null}
                symbol="HYPE"
                size={6}
              />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (stepNumber === 3) {
    return (
      <div className="border-default rounded-default mb-4 space-y-2 border p-4">
        <div className="flex items-center justify-between">
          <p className="border-default rounded-default border px-3 py-1.5 text-sm font-semibold">
            Current Auction Price
          </p>
          <div className="border-default rounded-default flex items-center gap-2 border px-2 py-1">
            <TokenIcon
              src={null}
              symbol="HYPE"
              size={5}
            />
            <p className="text-sm font-semibold">0.1234</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="border-default rounded-default border px-3 py-1.5 text-sm font-semibold">
            Current Auction Price
          </p>
          <div className="border-default rounded-default flex items-center gap-2 border px-2 py-1">
            <TokenIcon
              src={null}
              symbol="HYPE"
              size={5}
            />
            <p className="text-sm font-semibold">0.1234</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="border-default rounded-default border px-3 py-1.5 text-sm font-semibold">
            Current Auction Price
          </p>
          <div className="border-default rounded-default flex items-center gap-2 border px-2 py-1">
            <TokenIcon
              src={null}
              symbol="HYPE"
              size={5}
            />
            <p className="text-sm font-semibold">0.1234</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-default rounded-default mb-4 w-full border bg-[#1B1B1B] p-3">
      <div className="relative mb-2 w-full">
        <div className="relative h-[28px] w-full overflow-hidden bg-[#242424]">
          <div className="absolute inset-y-0 left-2 flex items-center">
            <img
              src="/assets/icons/tokens/hype.svg"
              alt="HYPE"
              className="h-4 w-4"
            />
            <span className="ml-1 text-[11px] leading-none font-semibold text-white">0.00%</span>
          </div>
        </div>
      </div>

      <div className="my-3 flex items-center justify-between">
        <div className="min-w-0 text-left">
          <p className="text-[11px] font-medium tracking-wider whitespace-nowrap text-neutral-400">WAR CHEST (USD)</p>
          <p className="text-2xl font-bold">
            {loading ? (
              <InlineShimmer
                height="h-6"
                width="w-16"
              />
            ) : error ? (
              'ERR'
            ) : true ? (
              <span className="flex items-center gap-2">{`$${formatTokenValue(3242323, '0', 2)}`}</span>
            ) : (
              '—'
            )}
          </p>
        </div>

        <div className="min-w-0 text-center">
          <p className="text-[11px] font-medium tracking-wider whitespace-nowrap text-neutral-400">CURRENT AUCTION</p>
          <span className="ml-auto inline-flex items-center gap-1">
            <img
              src="/assets/icons/tokens/hype.svg"
              alt="HYPE"
              className="h-5 w-5"
            />

            <p className="text-2xl font-bold">0.00</p>
          </span>
        </div>

        <div className="min-w-0 text-right">
          <p className="text-[11px] font-medium tracking-wider whitespace-nowrap text-neutral-400">OWNERSHIP</p>
          <div className="flex min-h-[32px] items-center justify-end gap-2">
            <p
              className="text-2xl font-bold"
              style={{
                background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                alignItems: 'center',
                textTransform: 'none',
              }}>
              {loading ? (
                <InlineShimmer
                  height="h-6"
                  width="w-16"
                />
              ) : (
                '0.00%'
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="border-default border-t pt-3">
        <div className="mb-2 flex items-start gap-2 px-1">
          <img
            src="/assets/icons/sponsor.svg"
            alt="sponsor"
            className="h-3.5 w-3.5"
          />
          <div>
            <p className="text-xs font-bold tracking-wide">SPONSOR</p>
            <p className="mt-0.5 -ml-6 text-[11px] font-semibold tracking-wide text-white/90">
              Contribute HYPE to sponsor this token's HIP-1 listing.
            </p>
          </div>
        </div>
        <div>
          <div className="rounded-default border-default main-bg mb-2 border px-4 py-2 transition-colors duration-200">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-muted text-xs font-medium uppercase">Sponshorship amount</p>
              <div className="flex items-center gap-2">
                <span className="text-xs">0.00</span>
                <button className="border-default rounded-default border px-1.5 py-1 text-xs font-medium text-green-300 transition-colors duration-200 hover:bg-[#2B2B2B] disabled:opacity-50">
                  Max
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 pr-2">
              <input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value;

                  if (val === '-') {
                    setAmount('');
                    return;
                  }
                  if (val.startsWith('-')) {
                    setAmount(val.replace(/^-+/, ''));
                    return;
                  }
                  setAmount(val);
                }}
                onKeyDown={(e) => {
                  if (e.key === '-' || e.key === 'e' || e.key === 'E' || e.key === '+') {
                    e.preventDefault();
                  }
                }}
                min={0}
                step="0.0001"
                inputMode="decimal"
                pattern="[0-9]*"
                className="h-full w-full bg-transparent py-1 pr-4 text-xl font-medium text-white outline-none placeholder:text-white/50"
                disabled={txLoading}
              />
              <div className="flex items-center justify-center gap-2">
                <img
                  src="/assets/icons/tokens/hype.svg"
                  className="h-6 w-6 flex-shrink-0 rounded-full"
                />
                <span className="text-sm font-medium">HYPE</span>
              </div>
            </div>
          </div>
          <p className="text-center text-xs leading-[19px] font-bold text-white capitalize">
            Earn upto <span className="">20% lifetime revenue share</span> from $TOKABU's HyperCore Spot Market (At
            Current Auction Price)
          </p>
        </div>
      </div>
    </div>
  );
};
