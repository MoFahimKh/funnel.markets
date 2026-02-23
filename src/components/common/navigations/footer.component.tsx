'use client';
import { useRegionStore } from '@/app/stores/rpcStore';
import { rightItems } from '@/constants/sampledata';
import { useHyperevmRpcHealth } from '@/hooks/useHyperevmRpcHealth';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';
import { useSwitchToHyperEvm } from '@/hooks/useSwitchToHyperEvm';
import { usePrivy } from '@privy-io/react-auth';
import { AnimatePresence } from 'framer-motion';
import { Dot } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Divider } from '../divider.component';
import { WarningModal } from './warningModal.component';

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

const regions = [
  { id: 'global', label: 'Global' },
  { id: 'us', label: 'US' },
  { id: 'eu', label: 'EU' },
  { id: 'asia', label: 'Asia' },
];

const COOLDOWN_MS = 60_000;
const WAKE_GRACE_MS = 30_000;
const REQUIRE_DOWN_STRIKES = 2;

const AccelerateFooter = () => {
  const [activeSection, setActiveSection] = useState('snipe');
  const [inputValue, setInputValue] = useState('');
  const [rpcWarningModal, setRpcWarningModal] = useState(false);

  const { authenticated } = usePrivy();
  const { region, setRegion } = useRegionStore();
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useOnClickOutside(dropdownRef, () => {
    setIsRegionDropdownOpen(false);
  });

  const rpcHealth = useHyperevmRpcHealth(12_000, '0x3e7');
  const prevStatus = useRef<'initial' | 'healthy' | 'degraded' | 'down'>('initial');
  const lastOpenedRef = useRef<number>(0);
  const wakeGraceUntilRef = useRef<number>(0);
  const lastPollAtRef = useRef<number>(0);
  const downStrikesRef = useRef<number>(0);

  const { currentChainId } = useSwitchToHyperEvm();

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

  const handleRegionSelect = (selectedRegion: { id: string; label: string }) => {
    setRegion(selectedRegion.label as 'Global' | 'US' | 'EU' | 'Asia');
    setIsRegionDropdownOpen(false);
  };

  return (
    <>
      <div className="card-bg border-default z-20 flex h-8 items-center justify-between border-t px-4 py-1">
        <div className="flex items-center space-x-5"></div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-3">
            {rightItems.map((item) => (
              <Link
                key={item.id}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-main-bg border-default rounded-default relative flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden border p-1.5 transition-all duration-200 hover:scale-[1.1]"
                aria-label={item.id}>
                <div
                  className="rounded-default absolute inset-0 shadow-inner"
                  style={{ boxShadow: 'inset 0 0 3px 1px #ffffff14' }}
                />
                <img
                  src={item.icon}
                  alt={item.id}
                  className="h-full w-full object-contain"
                />
              </Link>
            ))}
          </div>
          {authenticated && currentChainId !== 56 && (
            <>
              <Divider />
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
                  size={15}
                  className={`${style.dotClass} ${rpcHealth.status !== 'healthy' ? 'animate-pulse' : ''}`}
                />
                <p className={`${style.text} text-xxs font-medium`}>{style.label} RPC</p>
              </button>
            </>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <WarningModal
          rpcWarningModal={rpcWarningModal}
          setRpcWarningModal={setRpcWarningModal}
        />
      </AnimatePresence>
    </>
  );
};

export default AccelerateFooter;
