import { Badge, useBadgeConfigStore } from '@/app/stores/badgeConfigStore';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { TokenIcon } from '../common/tokenIcon.component';
import { Tooltip } from '../common/tooltip';
import { BadgeCheck, Info, Loader2, X } from 'lucide-react';
import { ClaimScreen } from './rewardClaimScreen';

export const ClaimModal = ({
  isOpen,
  onClose,
  userAddress,
  getAccessToken,
}: {
  isOpen: boolean;
  onClose: () => void;
  userAddress: string;
  getAccessToken: () => Promise<string | null>;
}) => {
  const [claimScreenData, setClaimScreenData] = useState<Badge | null>(null);
  const { reconciledBadges, isLoading, isClaiming, claimBadge } =
    useBadgeConfigStore();

  const handleClaim = async (badge: Badge) => {
    const success = await claimBadge(badge, userAddress, getAccessToken);
    if (success) {
      setClaimScreenData(badge);
    }
  };

  const handleCloseClaimScreen = () => {
    setClaimScreenData(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
          >
            <motion.div
              className={`w-full max-w-2xl main-bg rounded-lg p-4 shadow-2xl relative  border border-default mx-4 `}
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              transition={{
                duration: 0.3,
                type: 'spring',
                stiffness: 300,
                damping: 20,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h1 className="font-medium text-white">BADGES</h1>
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <X
                    size={20}
                    onClick={onClose}
                    className="cursor-pointer text-white hover:opacity-80"
                  />
                </motion.div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 mt-4 gap-4">
                {isLoading && (
                  <p className="text-muted col-span-full text-center py-4">
                    Loading eligible badges...
                  </p>
                )}

                {!isLoading && reconciledBadges.length === 0 && (
                  <p className="text-muted col-span-full text-center py-8">
                    You do not own any NFTs eligible for a badge.
                  </p>
                )}
                {!isLoading &&
                  reconciledBadges.map((badge, index) => (
                    <motion.div
                      key={index}
                      className="px-4 py-3 flex items-center gap-3 border border-default card-bg rounded-lg"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      whileHover={{
                        scale: 1.01,
                      }}
                    >
                      <div
                        className={twMerge(
                          'w-12 h-12 rounded-full border-2 border-[#4545458c]  p-1 shrink-0',
                          badge.status === 'claimed' && 'border-[#00ff26a6]',
                          badge.status === 'claimable' && 'border-[#05A5FF]',
                        )}
                      >
                        <TokenIcon
                          src={null}
                          symbol={badge.symbol}
                          className="!w-full !h-full"
                        />
                      </div>

                      <div className="w-full flex flex-col justify-center">
                        <p className="font-semibold text-white flex gap-2 items-center">
                          {badge.name}
                          <Tooltip
                            text={`Hold 1 ${badge.name} NFT to claim this badge`}
                            placement="top"
                          >
                            <Info size={13} fill="#727272" color="#17181B" />
                          </Tooltip>
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-white">
                              {badge.multiplier}X
                            </p>
                            <img
                              src="/assets/icons/reward/trophy2.svg"
                              alt=""
                              className="w-4 h-4"
                            />
                          </div>

                          {badge.status === 'claimed' && (
                            <button
                              disabled
                              className="bg-gradient-to-r to-[#007F13] from-[#002E07] px-2 py-1 flex items-center gap-1 rounded-default outline-none border border-[#00FF26] opacity-70"
                            >
                              <BadgeCheck
                                size={17}
                                fill="white"
                                color="#01520d"
                              />
                              <p className="text-xs font-semibold text-white capitalize">
                                Claimed
                              </p>
                            </button>
                          )}
                          {badge.status === 'claimable' && (
                            <motion.button
                              onClick={() => handleClaim(badge)}
                              disabled={isClaiming !== null}
                              className="bg-gradient-to-r to-[#0020B0] from-[#000B3D] px-2 py-1 flex items-center gap-1.5 rounded-default outline-none border border-[#0250D76B] disabled:opacity-50 disabled:cursor-not-allowed"
                              whileTap={{ scale: 0.95 }}
                              transition={{ duration: 0.2 }}
                            >
                              {isClaiming === badge.address ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <img
                                  src="/assets/icons/reward/asterisk.svg"
                                  alt=""
                                  className="w-3 h-3"
                                />
                              )}
                              <p className="text-xs font-semibold text-white capitalize">
                                {isClaiming === badge.address
                                  ? 'Claiming...'
                                  : 'Claim'}
                              </p>
                            </motion.button>
                          )}
                          {badge.status === 'not_owned' && (
                            <button
                              disabled
                              className="bg-gray-700 px-2 py-1 flex items-center gap-1 rounded-default outline-none border border-gray-600 opacity-50"
                            >
                              <p className="text-xs font-semibold text-gray-400 capitalize">
                                Not Owned
                              </p>
                            </button>
                          )}
                          {badge.status === 'not_claimable' && (
                            <button
                              disabled
                              className="bg-gray-700 px-2 py-1 flex items-center gap-1 rounded-default outline-none border border-gray-600 opacity-50"
                            >
                              <p className="text-xs font-semibold text-gray-400 capitalize">
                                Not Claimable
                              </p>
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
              </div>
            </motion.div>
          </motion.div>
          {claimScreenData && (
            <ClaimScreen
              isOpen={!!claimScreenData}
              onClose={handleCloseClaimScreen}
              badge={claimScreenData}
            />
          )}
        </>
      )}
    </AnimatePresence>
  );
};
