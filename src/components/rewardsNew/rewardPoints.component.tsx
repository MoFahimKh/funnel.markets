import { Crown, Info, X } from 'lucide-react';
import { Tooltip } from '../common/tooltip';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePrivy } from '@privy-io/react-auth';
import { useReferralCode } from '@/hooks/useReferralCode';
import { twMerge } from 'tailwind-merge';
import useIsMobile from '@/hooks/useIsMobile';

const rewardsLevelData = [
  {
    id: 1,
    levelName: 'Cadet',
    multiplier: 1,
    levelColor: '#966F33',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl1.svg',
  },
  {
    id: 2,
    levelName: 'Pilot',
    multiplier: 2,
    levelColor: '#05A5FF',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl2.svg',
  },
  {
    id: 3,
    levelName: 'Navigator',
    multiplier: 2.5,
    levelColor: '#FFD700',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl3.svg',
  },
  {
    id: 4,
    levelName: 'Commander',
    multiplier: 3,
    levelColor: '#3CA259',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl4.svg',
  },
  {
    id: 5,
    levelName: 'Captain',
    multiplier: 3.5,
    levelColor: '#F90606',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl5.svg',
  },
  {
    id: 6,
    levelName: 'Admiral',
    multiplier: 4,
    levelColor: '#D4E6E7',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl6.svg',
  },
  {
    id: 7,
    levelName: 'Legend',
    multiplier: 5,
    levelColor: '#F19846',
    levelImage: '/assets/icons/reward/rewardsLevel/lvl7.svg',
  },
];

const fmt0 = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const fmt2 = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const Points = () => {
  const [open, setOpen] = useState(false);
  const [hoveredLevel, setHoveredLevel] = useState<number | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMobile = useIsMobile();

  const { authenticated, user } = usePrivy();
  const privyId = user?.id;
  const { userPoints, currentGlobalRank, currentWeeklyRank } =
    useReferralCode(privyId);

  useEffect(() => {
    if (isMobile && open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isMobile, open]);

  useEffect(() => {
    if (!open || isMobile) return;
    const onClick = (e: MouseEvent) => {
      if (!sheetRef.current) return;
      if (!sheetRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open, isMobile]);

  const modalVariants = {
    hidden: { scale: 0.95, opacity: 0, y: 20 },
    visible: { scale: 1, opacity: 1, y: 0 },
    exit: { scale: 0.95, opacity: 0, y: 20 },
  };

  const drawerVariants = {
    hidden: { opacity: 0, y: '100%' },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: '100%' },
  };

  const formattedPoints = useMemo(() => {
    if (!authenticated) return '-';
    const n = Number(userPoints);
    if (!Number.isFinite(n)) return '-';
    if (Math.abs(n) > 10_000) return fmt0.format(n);
    return Number.isInteger(n) ? fmt0.format(n) : fmt2.format(n);
  }, [authenticated, userPoints]);

  const handleMouseEnter = () => {
    if (isMobile) return;
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    setOpen(true);
  };

  const handleMouseLeave = () => {
    if (isMobile) return;
    hoverTimeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const openPanel = () => setOpen(true);
  const closePanel = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    setOpen(false);
    setHoveredLevel(null);
  };

  return (
    <div className="w-full px-4 pt-5 pb-0 lg:py-5 lg:border-b border-[#454545B2]">
      <div className="relative overflow-visible bg-[#B35F493B] h-[189px] lg:h-[14.7rem] rounded-md flex flex-col items-center justify-between">
        <div className="flex flex-col items-center justify-center absolute top-[45%] left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <motion.img
            src="/assets/icons/reward/lvl1.png"
            alt="User"
            className="w-12 lg:w-16 h-12 lg:h-16 cursor-pointer"
            onClick={() =>
              isMobile ? (open ? closePanel() : openPanel()) : undefined
            }
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            whileHover={{ scale: isMobile ? 1 : 1.1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            aria-haspopup="dialog"
            aria-expanded={open}
          />
          <p className="text-white text-5xl lg:text-6xl font-bold lg:mt-3 leading-10">
            {formattedPoints}
          </p>

          <div className="flex items-center gap-2 mt-1">
            <img
              src="/assets/icons/reward/funnelPoints2.svg"
              alt="Funnel Points"
              className="w-[22px] lg:w-8 h-[22px] lg:h-8"
            />
            <span className="text-muted text-[15px] lg:text-xl font-bold">
              FUN Points
            </span>
          </div>
        </div>

        <AnimatePresence>
          {isMobile && open && (
            <motion.div
              className="fixed inset-0 z-40 bg-black/50"
              onClick={closePanel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {open && (
            <motion.div
              ref={sheetRef}
              variants={isMobile ? drawerVariants : modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30,
                opacity: { duration: 0.4 },
                scale: { duration: 0.5 },
              }}
              className={twMerge(
                'border border-default rounded-lg overflow-hidden bg-[#0D0D0F] backdrop-blur-sm py-4 lg:px-10 flex items-center justify-around z-50 gap-5 shadow-2xl',
                isMobile
                  ? 'fixed bottom-12 left-0 right-0 w-full flex-col px-4'
                  : 'absolute w-auto top-[95%] left-1/2 transform -translate-x-1/2 px-6',
              )}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              drag={isMobile ? 'y' : false}
              dragConstraints={isMobile ? { top: 0, bottom: 0 } : undefined}
              dragElastic={isMobile ? 0.2 : undefined}
              onDragEnd={(e, info) => {
                if (isMobile && info.offset.y > 80) closePanel();
              }}
            >
              {isMobile && (
                <div className="w-full flex items-center justify-between pb-2 px-2">
                  <span className="text-white/80 font-semibold text-base">
                    Your Levels
                  </span>
                  <button
                    onClick={closePanel}
                    className="p-1 rounded-md hover:bg-white/5 active:bg-white/10"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5 text-white/80" />
                  </button>
                </div>
              )}

              <div
                className={twMerge(
                  'w-full',
                  isMobile
                    ? 'grid grid-cols-4 gap-3 px-1'
                    : 'flex items-center justify-around gap-5',
                )}
              >
                {rewardsLevelData.map((level, index) => {
                  const active = hoveredLevel === level.id;
                  return (
                    <motion.button
                      type="button"
                      key={level.id}
                      className={twMerge(
                        'relative flex flex-col items-center justify-center cursor-pointer group w-20 h-20 lg:w-24 lg:h-24 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/20',
                        active ? 'ring-1 ring-[var(--ring-color)]' : '',
                      )}
                      style={
                        {
                          ['--ring-color' as any]: level.levelColor,
                        } as React.CSSProperties
                      }
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.06, duration: 0.25 }}
                      onMouseEnter={() =>
                        !isMobile ? setHoveredLevel(level.id) : undefined
                      }
                      onMouseLeave={() =>
                        !isMobile ? setHoveredLevel(null) : undefined
                      }
                      onClick={() =>
                        isMobile
                          ? setHoveredLevel(active ? null : level.id)
                          : undefined
                      }
                      whileTap={{ scale: 0.96 }}
                      aria-pressed={active}
                    >
                      <motion.div
                        className="w-9 h-9 lg:w-10 lg:h-10 shrink-0 relative"
                        animate={{ rotate: active ? [0, -10, 10, -10, 0] : 0 }}
                        transition={{ duration: 0.45 }}
                      >
                        <img
                          src={level.levelImage}
                          alt={`${level.levelName} badge`}
                          className="w-full h-full object-contain transition-all duration-300"
                        />
                        <motion.div
                          className="absolute inset-0 rounded-full"
                          style={{
                            boxShadow: `0 0 20px ${level.levelColor}40`,
                            background: `radial-gradient(circle, ${level.levelColor}20 0%, transparent 70%)`,
                          }}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: active ? 1 : 0 }}
                          transition={{ duration: 0.25 }}
                        />
                      </motion.div>

                      <motion.p
                        className="font-semibold mt-1 text-[11px] lg:text-sm transition-colors duration-300"
                        style={{ color: level.levelColor }}
                        animate={{
                          textShadow: active
                            ? `0 0 10px ${level.levelColor}80`
                            : 'none',
                        }}
                      >
                        {level.levelName}
                      </motion.p>

                      <motion.p
                        className="text-[11px] lg:text-sm font-semibold transition-colors duration-300"
                        style={{ color: active ? '#ffffff' : '#999' }}
                        animate={{ scale: active ? 1.1 : 1 }}
                      >
                        {level.multiplier}x
                      </motion.p>

                      <motion.div
                        className="absolute inset-0 rounded-lg border-2 pointer-events-none"
                        style={{ borderColor: level.levelColor }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{
                          opacity: active ? 0.6 : 0,
                          scale: active ? 1 : 0.9,
                        }}
                        transition={{ duration: 0.25 }}
                      />

                      <AnimatePresence>
                        {active && (
                          <motion.div
                            className="absolute inset-0 rounded-full pointer-events-none"
                            style={{
                              background: `radial-gradient(circle, ${level.levelColor}30 0%, transparent 70%)`,
                            }}
                            initial={{ scale: 0, opacity: 0.8 }}
                            animate={{ scale: 2, opacity: 0 }}
                            exit={{ scale: 2, opacity: 0 }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                          />
                        )}
                      </AnimatePresence>
                    </motion.button>
                  );
                })}
              </div>

              <motion.div
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none"
                animate={{ x: [-100, 400], opacity: [0, 1, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between items-start p-3 lg:p-4 w-full">
          <p className="font-bold text-white text-[13px] lg:text-base flex items-center gap-1 md:gap-2">
            Points
            <Tooltip
              text="Points are distributed every Monday. Earn points by trading, bridging and providing liquidity."
              placement="top"
              link="https://docs.funnel.markets/about-funnel/rewards/fun-points"
            >
              <Info
                size={12}
                className="cursor-pointer hover:opacity-80 transition-all duration-200"
              />
            </Tooltip>
          </p>
        </div>

        <div className="items-center flex justify-between p-4 w-full">
          {/* <Tooltip
            placement="bottom"
            text={
              <div className="grid grid-cols-[5.8rem_auto] gap-x-2 text-left font-semibold p-1">
                <span className="flex items-center gap-1.5 mb-[1px]">
                  <Crown className="w-2.5 h-2.5" fill="#ffffff" />
                  All Time Rank
                </span>
                <span className="text-right -ml-1">
                  {currentGlobalRank ?? '-'}
                </span>

                <span className="flex items-center gap-1.5">
                  <Crown className="w-2.5 h-2.5" fill="#ffffff" />
                  Weekly Rank
                </span>
                <span className="text-right -ml-1">
                  {currentWeeklyRank ?? '-'}
                </span>
              </div>
            }
          > */}
          <button
            className="bg-[#005E14] px-2 py-1 flex items-center gap-1.5 rounded-default outline-none"
            onClick={() =>
              isMobile ? (open ? closePanel() : openPanel()) : undefined
            }
          >
            <Crown className="w-2 lg:w-4 h-2 lg:h-4" fill="#ffffff" />
            <p className="font-semibold text-[10px] lg:text-[16px] text-md text-white cursor-pointer">
              {/* Rank {currentGlobalRank ? `${currentGlobalRank}` : '-'} */}
              Rank -
            </p>
          </button>

          <button
            className="bg-[rgba(179,94,73,0.28)] text-[10px] lg:text-sm font-semibold px-1.5 py-0.5 rounded-default"
            onClick={() =>
              isMobile ? (open ? closePanel() : openPanel()) : undefined
            }
          >
            Cadet
          </button>
        </div>
      </div>
    </div>
  );
};
