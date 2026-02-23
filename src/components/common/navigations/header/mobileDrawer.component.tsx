'use client';

import { GET_TOKEN_STATS } from '@/app/graphql/queries';
import { useFeatureUpdateStore } from '@/app/stores/featureUpdateStore';
import { useBalance } from '@/hooks/useBalance';
import { useHyperevmRpcHealth } from '@/hooks/useHyperevmRpcHealth';
import { useUserIdentity } from '@/hooks/useUserIdentity';
import { hyperSwapV3ClientNew } from '@/lib/apolloClient';
import { formatTokenValue, formatUSD } from '@/utils/formatNumbers';
import { useQuery } from '@apollo/client';
import { useLogout, usePrivy } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { Bell, Dot, LogOut, Trophy, UserCog, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ClientPortal } from '../../ClientPortal';
import CopyWithFeedback from '../copyWithFeedback.component';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositClick: () => void;
  onWithdrawClick: () => void;
  onWrapClick: () => void;
}

const statusStyles: Record<
  'healthy' | 'degraded' | 'down',
  { chipBg: string; text: string; dotClass: string; label: string }
> = {
  healthy: {
    chipBg: 'bg-[#003122]',
    text: 'text-green-500',
    dotClass: 'text-green-500',
    label: 'STABLE',
  },
  degraded: {
    chipBg: 'bg-[#3a2a00]',
    text: 'text-yellow-400',
    dotClass: 'text-yellow-400',
    label: 'SLOW',
  },
  down: {
    chipBg: 'bg-[#3a0000]',
    text: 'text-red-500',
    dotClass: 'text-red-500',
    label: 'UNSTABLE',
  },
};

const COOLDOWN_MS = 60_000;
const WAKE_GRACE_MS = 30_000;
const REQUIRE_DOWN_STRIKES = 2;

const socialLinks = [
  {
    icon: '/assets/icons/footer/docs.svg',
    label: 'Documentation',
    href: 'https://docs.funnel.markets/',
  },
  {
    icon: '/assets/icons/footer/x.svg',
    label: 'Twitter',
    href: 'https://x.com/funnel_markets',
  },
  {
    icon: '/assets/icons/footer/telegram.svg',
    label: 'Telegram',
    href: 'https://t.me/funnelmarkets',
  },
];

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  onDepositClick,
  onWithdrawClick,
  onWrapClick,
}) => {
  const { user, authenticated } = usePrivy();
  const { logout } = useLogout();
  const router = useRouter();
  const { openTour } = useFeatureUpdateStore();
  const { balance: hypeBalance } = useBalance();
  const { shortAddress } = useUserIdentity();
  const [dragY, setDragY] = useState(0);

  const drawerVariants = {
    hidden: {
      y: '100%',
      opacity: 0,
    },
    visible: {
      y: 0,
      opacity: 1,
    },
    exit: {
      y: '100%',
      opacity: 0,
    },
  };

  const handleDragEnd = (event: any, info: PanInfo) => {
    const shouldClose = info.offset.y > 150 || info.velocity.y > 500;

    if (shouldClose) {
      onClose();
    }
    setDragY(0);
  };

  const { data: hypePriceData, error: hypePriceError } = useQuery(GET_TOKEN_STATS, { client: hyperSwapV3ClientNew });

  const hypeClosePrice = useMemo(() => parseFloat(hypePriceData?.bundles[0]?.ethPriceUSD || '0'), [hypePriceData]);

  const hypeUsdValue = useMemo(() => {
    try {
      if (!hypeBalance || !hypeClosePrice || hypeClosePrice <= 0) return 0;
      const balanceBN = ethers.parseUnits(hypeBalance, 18);
      const priceBN = ethers.parseUnits(hypeClosePrice.toString(), 18);
      const usdValueBN = (balanceBN * priceBN) / ethers.parseUnits('1', 18);
      return Number(ethers.formatUnits(usdValueBN, 18));
    } catch {
      return 0;
    }
  }, [hypeBalance, hypeClosePrice]);

  const [rpcWarningModal, setRpcWarningModal] = useState(false);
  const rpcHealth = useHyperevmRpcHealth(12_000, '0x3e7');
  const prevStatus = useRef<'initial' | 'healthy' | 'degraded' | 'down'>('initial');

  const lastOpenedRef = useRef<number>(0);
  const wakeGraceUntilRef = useRef<number>(0);
  const lastPollAtRef = useRef<number>(0);
  const downStrikesRef = useRef<number>(0);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        wakeGraceUntilRef.current = Date.now() + WAKE_GRACE_MS;
        downStrikesRef.current = 0;
      }
    };
    document.addEventListener('visibilitychange', onVis);
    onVis();
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const now = Date.now();
    const longGap = now - lastPollAtRef.current > 4 * 12_000;
    lastPollAtRef.current = now;
    const withinWakeGrace = now < wakeGraceUntilRef.current;

    if (!withinWakeGrace && !longGap) {
      if (rpcHealth.status === 'down') {
        downStrikesRef.current += 1;
      } else {
        downStrikesRef.current = 0;
      }
    }

    const passedStrikeRule = downStrikesRef.current >= REQUIRE_DOWN_STRIKES;
    const isBadOnFirstCheck = prevStatus.current === 'initial' && rpcHealth.status === 'down';
    const hasWorsenedToDown = prevStatus.current !== 'down' && rpcHealth.status === 'down';
    const cooldownOk = now - lastOpenedRef.current > COOLDOWN_MS;
    const tabHidden = typeof document !== 'undefined' && document.hidden;
    const offline = typeof navigator !== 'undefined' && navigator && !navigator.onLine;

    const shouldOpen =
      authenticated &&
      !tabHidden &&
      !offline &&
      cooldownOk &&
      !withinWakeGrace &&
      !longGap &&
      ((isBadOnFirstCheck && passedStrikeRule) || (hasWorsenedToDown && passedStrikeRule));

    if (shouldOpen) {
      setRpcWarningModal(true);
      lastOpenedRef.current = now;
    }

    prevStatus.current = rpcHealth.status;
  }, [rpcHealth.status, authenticated]);

  const style = statusStyles[rpcHealth.status];

  const handleDisconnect = () => {
    logout();
    onClose();
    localStorage.removeItem('buyAmount');
    toast.error('Disconnected Wallet!');
  };

  const menuItems = [
    {
      icon: Trophy,
      label: 'POINTS',
      onClick: () => {
        router.push('/points');
        onClose();
      },
    },
    {
      icon: Wallet,
      label: 'PORTFOLIO',
      onClick: () => {
        router.push('/portfolio');
        onClose();
      },
    },
    {
      icon: Bell,
      label: 'FEATURE UPDATES',
      onClick: () => {
        openTour('feature-updates');
        onClose();
      },
    },
    {
      icon: LogOut,
      label: 'DISCONNECT',
      onClick: handleDisconnect,
      isDisconnect: true,
    },
  ];

  if (!authenticated) return null;

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-50 bg-black/50"
            />

            <motion.div
              initial={drawerVariants.hidden}
              animate={drawerVariants.visible}
              exit={drawerVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDrag={(e, info) => {
                if (info.offset.y > 0) {
                  setDragY(info.offset.y);
                }
              }}
              onDragEnd={handleDragEnd}
              style={{
                y: dragY,
              }}
              className="card-bg border-default fixed right-0 bottom-0 left-0 z-50 h-[80vh] overflow-hidden rounded-t-xl border-t">
              <div className="sticky top-0 z-10 bg-transparent px-6 pt-3 pb-2">
                <div className="mx-auto h-1 w-12 cursor-grab rounded-full bg-zinc-600 opacity-80 hover:opacity-100 active:cursor-grabbing" />
              </div>

              <div className="max-h-[calc(80vh-20px)] overflow-y-auto px-6">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="border-default main-bg transform cursor-pointer rounded-full border p-3 transition-all duration-200 hover:scale-[1.01] hover:text-white hover:shadow-lg active:scale-95">
                      <UserCog
                        className="h-9 w-9"
                        fill="#00D395"
                        color="#00D395"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/icons/tokens/hype.svg"
                        alt="balance"
                        className="h-9 w-9"
                      />
                      <span className="text-3xl font-semibold text-white">
                        {formatTokenValue(parseFloat(hypeBalance || '0'), '0.00', 3, 2) || '0.00'}
                      </span>
                    </div>
                  </div>

                  <div className="main-bg border-default mb-4 flex items-center justify-between rounded-lg border p-2">
                    <label className="text-muted block text-xs tracking-wide uppercase">ADDRESS</label>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{shortAddress}</span>
                      <CopyWithFeedback textToCopy={user?.wallet?.address || ''} />
                    </div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="main-bg border-default overflow-hidden rounded-lg border">
                    <div className="space-y-1 px-3 py-2">
                      <p className="text-muted text-sm font-medium">Total Value</p>
                      <p className="text-lg font-medium text-white">
                        {hypePriceError ? '$0' : formatUSD(hypeUsdValue)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 17,
                          duration: 0.2,
                        }}
                        onClick={onDepositClick}
                        className="rounded-default w-full bg-[#F5F5F5] px-1 py-1.5 text-sm font-semibold text-black transition-colors duration-200 hover:bg-[#e0e0e0]">
                        Deposit
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 17,
                          duration: 0.2,
                        }}
                        onClick={onWithdrawClick}
                        className="rounded-default border-default w-full border bg-[var(--color-card-secondary)] px-1 py-1.5 text-sm font-semibold text-white opacity-80 transition-opacity duration-200 hover:opacity-100">
                        Withdraw
                      </motion.button>
                    </div>
                    <div className="-mt-2 w-full px-3 py-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 17,
                          duration: 0.2,
                        }}
                        onClick={onWrapClick}
                        className="rounded-default border-default w-full border bg-[var(--color-card-secondary)] px-1 py-1.5 text-sm font-semibold text-white opacity-80 transition-opacity duration-200 hover:opacity-100">
                        Wrap/Unwrap
                      </motion.button>
                    </div>
                  </motion.div>
                </div>

                <div className="border-default space-y-2 border-b py-4">
                  {menuItems.map((item, index) => (
                    <button
                      key={item.label}
                      onClick={item.onClick}
                      className={`main-bg relative flex w-full items-center gap-3 rounded-lg px-3 py-3 transition-colors ${
                        item.isDisconnect ? 'text-red-400 hover:bg-red-400/10' : 'text-white hover:bg-white/10'
                      }`}>
                      <item.icon className="h-5 w-5" />
                      <span className="text-sm font-semibold">{item.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-6">
                  <div className="flex gap-3">
                    {socialLinks.map((link, index) => (
                      <button
                        key={index}
                        className="main-bg flex h-7 w-7 items-center justify-center rounded-lg"
                        onClick={() => window.open(link.href, '_blank')}>
                        <img
                          src={link.icon}
                          alt={link.label}
                          className="h-4 w-4"
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className={`rounded-default flex items-center justify-between gap-0.5 border border-white/10 px-1.5 py-1 transition-all duration-200 ${style.chipBg}`}
                    onClick={() =>
                      (rpcHealth.status === 'down' || rpcHealth.status === 'degraded') && setRpcWarningModal(true)
                    }
                    aria-live="assertive"
                    title={
                      rpcHealth.status === 'healthy'
                        ? `RPC healthy${rpcHealth.latencyMs ? ` • ${rpcHealth.latencyMs}ms` : ''}`
                        : rpcHealth.status === 'degraded'
                          ? `RPC degraded${rpcHealth.lastError ? ` • ${rpcHealth.lastError}` : ''}`
                          : `RPC down${rpcHealth.lastError ? ` • ${rpcHealth.lastError}` : ''}`
                    }>
                    <Dot
                      strokeWidth={8}
                      size={17}
                      className={`${style.dotClass} ${rpcHealth.status !== 'healthy' ? 'animate-pulse' : ''}`}
                    />
                    <p className={`${style.text} text-xs font-semibold`}>{style.label} RPC</p>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
