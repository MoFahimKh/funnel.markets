import { Badge } from '@/app/stores/badgeConfigStore';
import { AnimatePresence, motion } from 'framer-motion';
import { TokenIcon } from '../common/tokenIcon.component';
import { downloadPublicAsset } from '@/utils/downloadAsset';
import { ArrowDownToLine, Copy, X } from 'lucide-react';
import { openTweet } from '@/utils/openTweet';
import { twMerge } from 'tailwind-merge';
import React, { useMemo } from 'react';

export const ClaimScreen = ({
  isOpen,
  onClose,
  badge,
}: {
  isOpen: boolean;
  onClose: () => void;
  badge: Badge;
}) => {
  const isWhales = useMemo(
    () => badge?.name?.toLowerCase() === 'savethewhal3s',
    [badge?.name],
  );

  const findAnimation = (symbol?: string) => {
    switch (symbol) {
      case 'PIPS':
        return '/assets/animations/rewards/pips.webm';
      case 'PIPF':
        return '/assets/animations/rewards/pips.webm';
      case 'ODD':
        return '/assets/animations/rewards/OddOtties.webm';
      case 'HYPURR':
        return '/assets/animations/rewards/Hypurr.webm';
      case 'Hyperevm':
        return '/assets/animations/rewards/SaveTheWhal3s.webm';
      case 'ATL':
        return '/assets/animations/rewards/SaveTheWhal3s.webm';
      default:
        return '/assets/animations/rewards/Catbal.webm';
    }
  };

  const getShareCard = (symbol?: string) => {
    if (!symbol) return '';
    switch (symbol) {
      case 'PIPF':
      case 'PIPS':
        return '/assets/icons/reward/pipsBadge.png';
      case 'ATL':
        return '/assets/icons/reward/atlBadge.png';
      default:
        return '/assets/icons/reward/catbalBadge.png';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-black/70 flex items-center justify-center"
        >
          <div className="relative w-full h-full">
            <video
              src={findAnimation(badge.symbol)}
              className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none"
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

            <div className="absolute inset-0 bg-black/10 backdrop-blur-md text-center text-white z-20">
              <X
                onClick={onClose}
                size={28}
                className={twMerge(
                  'absolute top-18 right-2 md:top-6 md:right-6 cursor-pointer hover:opacity-80',
                  isWhales && 'text-[#0031A3]',
                )}
              />

              <div
                className={twMerge(
                  'absolute left-4 md:left-1/2 md:-translate-x-1/2 w-full',
                  'top-16 md:top-[15%] md:-translate-y-1/2',
                  'max-w-[82%] md:max-w-3xl',
                  'rounded-lg border backdrop-blur-sm px-3 py-2 md:px-6 md:py-4 flex items-center justify-between',
                  isWhales
                    ? 'bg-white/50 border-white/10 shadow-md'
                    : 'bg-black/30 border-white/10 shadow-md',
                )}
              >
                <div className="w-24 md:w-32">
                  <img
                    src={
                      isWhales
                        ? '/assets/images/funnelLogoBlue.svg'
                        : '/assets/images/funnelLogo.svg'
                    }
                    alt="funnel"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {['x', 'download'].map((btn, i) => (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      key={btn}
                      onClick={() => {
                        if (btn === 'x') {
                          openTweet({
                            text:
                              `I unlocked the ${badge.name} Badge and now earn a ${badge.multiplier}x multiplier on all points on @funnel_markets.\n\n` +
                              `Head over to https://www.funnel.markets to try it out.`,
                            related: ['funnel_markets'],
                          });
                        } else if (btn === 'download') {
                          const shareImagePath = getShareCard(badge.symbol);
                          const fileName = `${
                            badge.symbol || 'badge'
                          }-funnel.png`;
                          downloadPublicAsset(shareImagePath, fileName);
                        }
                      }}
                      className={twMerge(
                        'bg-black text-white rounded-lg uppercase flex items-center gap-2 border border-[#45454580] font-semibold',
                        'text-[10px] md:text-xs px-2.5 md:px-3 py-1.5',
                      )}
                    >
                      {btn === 'copy' ? (
                        <Copy size={13} className="md:block hidden" />
                      ) : btn === 'download' ? (
                        <ArrowDownToLine
                          size={14}
                          className="hidden md:block"
                        />
                      ) : (
                        <img
                          src={`/assets/icons/reward/${btn}.png`}
                          alt={btn}
                          className="h-3 w-3 hidden md:block"
                        />
                      )}
                      {i === 0 ? 'Share on X' : 'Save Image'}
                    </motion.button>
                  ))}
                </div>
              </div>
              <div
                className={twMerge(
                  'absolute left-1/2 -translate-x-1/2 flex flex-col items-center',

                  'top-[38%] md:top-[45%] -translate-y-1/2',
                )}
              >
                <h1
                  className={twMerge(
                    'mb-4 font-bold',
                    'text-3xl sm:text-4xl md:text-6xl',
                    isWhales && 'text-[#0031A3]',
                  )}
                >
                  {badge.name}
                </h1>

                <div
                  className={twMerge(
                    'relative flex items-center justify-center rounded-full border-4 bg-[#131313]',
                    'border-[#05A5FF]',

                    'w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52',
                  )}
                >
                  <TokenIcon
                    src={null}
                    symbol={badge.symbol}
                    className="!w-full !h-full"
                  />
                  <div
                    className={twMerge(
                      'absolute -top-1 -right-1 bg-[#131313] rounded-full font-bold border-2 border-[#05A5FF] flex items-center justify-center',

                      'w-10 h-10 text-sm sm:w-12 sm:h-12 sm:text-base md:w-14 md:h-14 md:text-lg',
                    )}
                  >
                    {badge.multiplier}X
                  </div>
                </div>
              </div>
              <div
                className={twMerge(
                  'absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 px-4 w-full',
                  'bottom-36 md:bottom-28',
                )}
              >
                <p
                  className={twMerge(
                    'w-full leading-none font-medium mb-2',
                    'text-[2.2rem] sm:text-[3rem] md:text-[4.5rem]',
                    isWhales && 'text-[#0031A3]',
                  )}
                >
                  Congratulations!
                </p>

                <p
                  className={twMerge(
                    'w-full uppercase tracking-wide font-medium mb-2',

                    'text-base sm:text-xl md:text-2xl',
                    isWhales && 'text-[#0031A3]',
                  )}
                >
                  You Claimed Your {badge.name} Badge!
                </p>

                <p
                  className={twMerge(
                    'uppercase tracking-wide font-medium',

                    'text-sm sm:text-base md:text-2xl',
                    isWhales && 'text-[#0031A3]',
                  )}
                >
                  Earn {badge.multiplier}x points when you trade, bridge, and LP
                  on Funnel
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
