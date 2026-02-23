import { Info } from 'lucide-react';
import { Tooltip } from '../common/tooltip';
import { twMerge } from 'tailwind-merge';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePrivy } from '@privy-io/react-auth';
import { useBadgeConfigStore } from '@/app/stores/badgeConfigStore';
import { TokenIcon } from '../common/tokenIcon.component';
import { ClaimModal } from './rewardClaimModal';

export const Multiplier = () => {
  const [claimModal, setClaimModal] = useState(false);
  const [hoveredBadgeIndex, setHoveredBadgeIndex] = useState<number | null>(
    null,
  );
  const { user, getAccessToken, authenticated } = usePrivy();
  const userAddress = user?.wallet?.address;

  const { reconciledBadges, totalMultiplier, fetchAndReconcileBadges } =
    useBadgeConfigStore();

  useEffect(() => {
    if (userAddress) {
      fetchAndReconcileBadges(userAddress);
    }
  }, [userAddress, fetchAndReconcileBadges]);

  const badgesToShowInStack = reconciledBadges.filter(
    (b) => b.status === 'claimable' || b.status === 'claimed',
  );

  return (
    <>
      <div className="w-full px-4 pt-5 pb-0 lg:py-5 lg:border-b border-[#454545B2]">
        <div className="relative bg-gradient-to-b from-[#022D92] to-[#010E2C] h-[189px] lg:h-[14.7rem] rounded-md flex flex-col items-center justify-between">
          <div className="absolute top-0 w-[90%] h-[60%] z-0">
            <img
              src="/assets/icons/reward/dotted.svg"
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col items-center justify-center absolute top-[45%] left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <img
              src="/assets/icons/reward/trophy2.svg"
              alt="User"
              className="w-[42px] md:w-14 h-[42px] md:h-14"
            />
            <span className="text-white text-[47px] md:text-6xl font-bold mt-3 leading-10">
              {authenticated ? `${totalMultiplier}X` : '-'}
            </span>
            <span className="text-muted text-[15px] md:text-xl font-bold mt-1">Rewards</span>
          </div>
          <div className="flex justify-between items-center p-3 lg:p-4 w-full z-10">
            <p className="font-bold text-white text-[13px] lg:text-base flex items-center gap-1 lg:gap-2">
              Multiplier
              <Tooltip
                text="Earn multipliers by claiming badges and levelling up."
                placement="right"
                link="https://docs.funnel.markets/about-funnel/rewards/fun-points"
              >
                <Info
                  size={12}
                  className="cursor-pointer hover:opacity-80 transition-all duration-200"
                />
              </Tooltip>
            </p>
          </div>
          {authenticated && (
            <div className="flex justify-between items-center px-4 w-full pb-3">
              <div className="flex items-center">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.2 }}
                  className="w-7 h-7 relative"
                >
                  <img
                    src="/assets/icons/reward/badgeLevel.svg"
                    alt=""
                    className="w-full h-full object-contain"
                  />
                  <p className="absolute inset-0 flex items-start justify-center text-black font-bold text-xs pt-0.5">
                    {badgesToShowInStack.length}
                  </p>
                </motion.div>
                <div className="flex items-center -space-x-3 relative">
                  {badgesToShowInStack?.map((badge, index) => {
                    return (
                      <div key={index} className="relative">
                        <motion.div
                          className={twMerge(
                            'relative w-9 h-9 rounded-full border-2 border-[#4545458c] bg-[#131313] p-0.5 cursor-pointer',
                            badge.status === 'claimed' && 'border-[#00ff26a6]',
                            badge.status === 'claimable' && ' border-[#05A5FF]',
                          )}
                          style={{ zIndex: badgesToShowInStack.length - index }}
                          whileHover={{ scale: 1.2, zIndex: 10, y: -5 }}
                          transition={{ duration: 0.2 }}
                          onMouseEnter={() => setHoveredBadgeIndex(index)}
                          onMouseLeave={() => setHoveredBadgeIndex(null)}
                        >
                          <TokenIcon
                            src={null}
                            symbol={badge.symbol}
                            className="!w-full !h-full"
                          />
                          {badge.status === 'claimable' && (
                            <div className="absolute -top-1 -right-1 bg-[#2B2B2B] text-[#00FF26] rounded-full w-4 h-4 flex items-center justify-center text-sm font-medium p-[3.5px]">
                              <img
                                src="/assets/icons/reward/asterisk.svg"
                                alt="claimed"
                                className="w-full h-full"
                              />
                            </div>
                          )}
                        </motion.div>

                        <AnimatePresence>
                          {hoveredBadgeIndex === index && (
                            <motion.div
                              initial={{
                                opacity: 0,
                                y: 10,
                                scale: 0.8,
                              }}
                              animate={{
                                opacity: 1,
                                y: -10,
                                scale: 1,
                              }}
                              exit={{
                                opacity: 0,
                                y: 5,
                                scale: 0.9,
                              }}
                              transition={{
                                type: 'spring',
                                damping: 20,
                                stiffness: 300,
                                duration: 0.2,
                              }}
                              className="absolute -top-12 left-1/2 transform -translate-x-1/2 z-50"
                            >
                              <div className="bg-[#1a1a1a] border border-default rounded-lg px-3 py-1.5 shadow-lg backdrop-blur-sm">
                                <div className="text-white text-xs font-semibold whitespace-nowrap">
                                  {badge.name}
                                </div>
                                <div className="text-[#999999] text-xs font-medium whitespace-nowrap">
                                  {badge.multiplier}x multiplier
                                </div>
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2">
                                  <div className="border-4 border-transparent border-t-[#1a1a1a]"></div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
              <motion.button
                onClick={() => setClaimModal(true)}
                className={twMerge(
                  'bg-gradient-to-r to-[#0020B0] from-[#000B3D] px-3 py-1.5 flex items-center gap-1.5 rounded-default outline-none border border-[#0250D76B]',
                  !authenticated && 'opacity-50 cursor-not-allowed',
                )}
                whileHover={{
                  scale: authenticated ? 1.05 : 1,
                }}
                disabled={!authenticated}
                whileTap={{ scale: authenticated ? 0.95 : 1 }}
                transition={{ duration: 0.2 }}
              >
                <img
                  src="/assets/icons/reward/asterisk.svg"
                  alt=""
                  className="w-4 h-4"
                />
                <p className="text-[10px] md:text-sm font-semibold text-white capitalize">
                  view badges
                </p>
              </motion.button>
            </div>
          )}
        </div>
      </div>
      {claimModal && userAddress && (
        <ClaimModal
          isOpen={claimModal}
          onClose={() => setClaimModal(false)}
          userAddress={userAddress}
          getAccessToken={getAccessToken}
        />
      )}
    </>
  );
};
