import { useWhatsHappeningStore } from '@/app/stores/whatsHappeningStore';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

type Item = {
  id: string;
  title: string;
  titleColor: string;
  bodyColor: string;
  icon?: string;
  shadowColor?: string;
  body: string;
};

const WHATS_HAPPENING: Item[] = [
  {
    id: 'LISTING',
    title: 'LISTING',
    titleColor: 'text-[#97FCE4]',
    bodyColor: 'bg-gradient-to-r from-[#0c423299] to-[#00E6B099]',
    icon: '/assets/icons/tokens/unknown.svg',
    shadowColor: 'rgba(0, 64, 45, 0.65)',
    body: `100% of DEX trading fees are redirected toward the token’s Hyperliquid Orderbook Listing.
LPs forgo direct fees in exchange for a perpetual share of HyperCore spot fees post-listing - rewarded in proportion to the effectiveness of their LP, ensuring early supporters earn the most.`,
  },

  {
    id: 'BURN-FLYWHEEL',
    title: 'Burn Flywheel',
    titleColor: 'text-[#EE9B00]',
    icon: '/assets/icons/pools/burn.svg',
    bodyColor: 'bg-gradient-to-r from-[#EE9B0099] to-[#FF170099]',
    shadowColor: 'rgba(255, 92, 0, 0.32)',
    body: `ALL protocol fees from this pool (16% of every tx) are routed to the token's Buy+Burn Flywheel, ensuring deflationary pressure from every trade.`,
  },
  {
    id: 'CREATOR-FLYWHEEL',
    title: 'Creator Flywheel',
    titleColor: 'text-[#FB00FF]',
    icon: '/assets/icons/pools/creator.svg',
    bodyColor: 'bg-gradient-to-r from-[#C7119999] to-[#008CFF99]',
    shadowColor: 'rgba(199, 17, 153, 0.32)',
    body: `Your liquidity powers both trading and token sustainability.
    A portion of fees from this pool are routed directly to creator rewards, providing the token project with sustainable revenue flows.`,
  },
  {
    id: 'SUPPORT-POOLS',
    title: 'Support Pools',
    titleColor: 'text-[#FFEE00]',
    icon: '/assets/icons/pools/support.svg',
    bodyColor: 'bg-gradient-to-r from-[#FFEE0099] to-[#CC980099]',
    shadowColor: 'rgba(204, 152, 0, 0.32)',
    body: `Earn 100% of DEX fees back as LP rewards. No protocol cut - just pure yield.
Designed as a public good for tokens focused on depth & maximum LP efficiency.`,
  },
];

function WhatsHappeningAccordion({ storeKey }: { storeKey: string }) {
  console.log('storeKey', storeKey);
  const { openMap, toggle } = useWhatsHappeningStore();

  console.log('openMap', openMap);
  const open = openMap[storeKey] || {
    LISTING: false,
    'BURN-FLYWHEEL': false,
    'CREATOR-FLYWHEEL': false,
    'SUPPORT-POOLS': false,
  };

  return (
    <AnimatePresence mode="wait">
      <div className="space-y-3">
        {WHATS_HAPPENING.map((item) => {
          const isOpen = Boolean(open[item.id as keyof typeof open]);
          if (!isOpen) return null;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className={twMerge('overflow-hidden rounded-lg backdrop-blur-md', item.bodyColor)}
              style={{ boxShadow: `0 0 30px ${item.shadowColor}` }}>
              <div className="flex w-full items-center gap-1.5 px-4 py-3 text-left">
                <img
                  src={item.icon}
                  alt=""
                  className="h-4 w-4 object-contain brightness-125"
                />
                <span
                  className={twMerge(
                    'text-xs font-semibold tracking-wide uppercase brightness-125 sm:text-sm',
                    item.titleColor,
                  )}>
                  {item.title}
                </span>
                {/* <img
                  src="/assets/icons/info.svg"
                  alt=""
                  className="w-3 h-3 rotate-180 opacity-70"
                /> */}
              </div>

              <div className="px-4 pb-4 text-[11px] leading-relaxed font-medium tracking-wide text-white brightness-110 sm:text-xs">
                {item.body.split('\n').map((line, i) => (
                  <p
                    key={i}
                    className={i > 0 ? 'mt-2' : ''}>
                    {line}
                  </p>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </AnimatePresence>
  );
}

function normalizeKey(a?: string | null, b?: string | null) {
  const norm = (s?: string | null) => (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${norm(a)}/${norm(b)}`;
}

interface Token {
  id: string;
  address: string;
  symbol?: string;
  imageUrl?: string;
  decimals?: string;
}

export const StepsPanel = ({
  selectedToken1,
  selectedToken2,
  showPriceWarning,
}: {
  selectedToken1: Token | null;
  selectedToken2: Token | null;
  showPriceWarning?: boolean;
}) => {
  const step1Complete = Boolean(selectedToken1 && selectedToken2);

  return (
    <div className="w-xs space-y-6">
      <div className="border-default rounded-xl border p-4">
        <div className="relative space-y-4">
          <div className="flex items-start gap-3">
            <motion.div
              className={`mt-1 flex h-4 w-4 items-center justify-center rounded-full`}
              animate={{
                backgroundColor: step1Complete ? '#10B981' : '#727272',
              }}>
              <Check
                color={step1Complete ? 'black' : 'white'}
                size={12}
                strokeWidth={3}
              />
            </motion.div>

            <div>
              <div className="text-muted text-xs font-medium">Step 1</div>
              <div className={`text-sm font-semibold transition-colors ${step1Complete ? 'text-white' : 'text-muted'}`}>
                Select token pair and fees
              </div>
            </div>
          </div>

          <div className="absolute top-6 left-1 h-[2.5rem] w-1 border-r border-dashed border-white/20" />

          <div className="flex items-start gap-3">
            <div className="mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#727272]">
              <Check
                color="black"
                size={12}
                strokeWidth={3}
              />
            </div>
            <div>
              <div className="text-muted text-xs font-medium">Step 2</div>
              <div className="text-muted text-sm font-semibold">Select price range and deposit amount</div>
            </div>
          </div>
        </div>
      </div>

      <WhatsHappeningAccordion storeKey={normalizeKey(selectedToken1?.symbol, selectedToken2?.symbol)} />

      {showPriceWarning && <PriceOutOfRangeWarning />}
    </div>
  );
};

const PriceOutOfRangeWarning = () => {
  return (
    <div className="border-default rounded-xl border-2 bg-gradient-to-r from-[#00115E] to-[#0029BF] px-4 py-2 shadow-[0_0_15px_3px_rgba(0,55,150,0.62)]">
      <div className="flex items-center gap-2.5">
        <img
          src="/assets/icons/pools/outRange.svg"
          alt=""
          className="h-3.5 w-3.5 object-contain"
        />
        <p className="text-sm font-semibold text-white">Price out of range</p>
      </div>
      <p className="mt-2 text-xs leading-relaxed font-medium">
        The market price is currently outside your selected range. While it stays outside, your liquidity is held
        entirely in one token and won’t earn fees. When the price moves back into your range, your liquidity will become
        active again, and your single-token balance will be gradually swapped into the other token as trades occur.
      </p>
    </div>
  );
};
