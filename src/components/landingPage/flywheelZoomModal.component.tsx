'use client';

import { LOGIN_INTENT_KEY } from '@/constants/constants';
import { useBalance } from '@/hooks/useBalance';
import useIsMobile from '@/hooks/useIsMobile';
import { FlywheelType } from '@/types/flywheel';
import { formatPriceWithSubscript, formatTokenValue } from '@/utils/formatNumbers';
import { useLogin, usePrivy } from '@privy-io/react-auth';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';
import FlywheelChart from './FlywheelChart.component';

interface FlywheelZoomModalProps {
  type: FlywheelType;
  open: boolean;
  onClose: () => void;
  targetUSD: number;
  targetHype: number;
  poolId?: string | null;
  tokenAddress?: string | null;
  tokenSymbol?: string | null;
}

const MOCK_CHART_DATA = [
  { time: '2026-01-21', value: 45000, fees: 1200 },
  { time: '2026-01-22', value: 68000, fees: 1800 },
  { time: '2026-01-23', value: 82000, fees: 2200 },
  { time: '2026-01-24', value: 110000, fees: 3000 },
  { time: '2026-01-25', value: 135000, fees: 4500 },
  { time: '2026-01-26', value: 148000, fees: 5500 },
  { time: '2026-01-27', value: 150000, fees: 6000 },
];

const MOCK_RECENT_ENTRIES = [
  {
    amountUSD: '2500.00',
    amount: '1000',
    token: { symbol: 'HYPE', id: '0x1' },
    timestamp: 1738018800,
    transaction: { id: '0x1' },
  },
  {
    amountUSD: '1250.50',
    amount: '500.2',
    token: { symbol: 'HYPE', id: '0x1' },
    timestamp: 1737932400,
    transaction: { id: '0x2' },
  },
  {
    amountUSD: '800.00',
    amount: '320',
    token: { symbol: 'HYPE', id: '0x1' },
    timestamp: 1737846000,
    transaction: { id: '0x3' },
  },
  {
    amountUSD: '2100.00',
    amount: '840',
    token: { symbol: 'HYPE', id: '0x1' },
    timestamp: 1737759600,
    transaction: { id: '0x4' },
  },
  {
    amountUSD: '500.00',
    amount: '200',
    token: { symbol: 'HYPE', id: '0x1' },
    timestamp: 1737673200,
    transaction: { id: '0x5' },
  },
];

export default function FlywheelZoomModal({ type, open, onClose, targetHype, tokenSymbol }: FlywheelZoomModalProps) {
  const isMobile = useIsMobile();
  const [amount, setAmount] = useState<string>('');
  const [sponsorSuccessModal, setSponsorSuccessModal] = useState<boolean>(false);
  const [lastSponsoredAmount, setLastSponsoredAmount] = useState<number>(0);
  const [txLoading, setTxLoading] = useState(false);

  const activeType: FlywheelType = type || 'hip1';
  const isBurn = activeType === 'burn';
  const isHip1 = activeType === 'hip1';

  const currentWarChestUSD = 150000;
  const currentAuctionHype = targetHype || 250000;
  const userOwnershipPct = 12.45;
  const { balance: hypeBalance, refetchBalance: refetchHypeBalance } = useBalance();
  const walletHypeBalance = hypeBalance;

  const numericAmount = useMemo(() => Number(amount || 0), [amount]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (open) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, handleKeyDown]);

  const { authenticated } = usePrivy();
  const { login } = useLogin();

  const handleSubmit = useCallback(async () => {
    if (numericAmount < 100) {
      toast.error(`Minimum sponsorship amount is 100 HYPE`);
      return;
    }
    setTxLoading(true);
    setTimeout(() => {
      setLastSponsoredAmount(numericAmount);
      setTxLoading(false);
      setSponsorSuccessModal(true);
      setAmount('');
      toast.success('Sponsored successfully');
    }, 1200);
  }, [numericAmount]);

  const handleLogin = async () => {
    sessionStorage.setItem(LOGIN_INTENT_KEY, 'true');
    try {
      await login();
    } catch (e) {
      sessionStorage.removeItem(LOGIN_INTENT_KEY);
    }
  };

  const drawerVariants = { hidden: { y: '100%' }, visible: { y: 0 }, exit: { y: '100%' } };
  const modalVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur md:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}>
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={isMobile ? drawerVariants.visible : modalVariants.visible}
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={twMerge(
                'border-default invisible-scroll relative h-[90%] w-full max-w-lg overflow-auto border bg-black text-white shadow-2xl',
                isMobile ? 'rounded-t-lg' : 'md:rounded-md',
              )}>
              <div className="border-default sticky top-0 z-20 flex items-center justify-between border-b bg-black px-3 py-2 md:px-6">
                <h2
                  className="flex gap-2 text-lg font-semibold"
                  style={{
                    background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                  {isBurn ? `${tokenSymbol} Burn Flywheel` : `${tokenSymbol} War Chest`}
                </h2>
                <button
                  onClick={onClose}
                  className="text-white hover:text-gray-500">
                  <X size={20} />
                </button>
              </div>

              <div className="flex flex-col gap-4 px-3 py-4 md:px-6">
                <div className="w-full">
                  <div className="relative mb-2 w-full">
                    <div className="relative h-[28px] w-full overflow-hidden bg-[#242424]">
                      <div
                        className="relative flex h-full items-center"
                        style={{ background: '#0250D7', width: '100%' }}>
                        <span className="px-3 text-xs font-bold text-white">100.00%</span>
                        <img
                          src="/assets/icons/tokens/hype.svg"
                          className="absolute right-2 h-4 w-4"
                          alt="HYPE"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div className="text-left">
                      <p className="text-[11px] text-neutral-400 uppercase">Current Value (USD)</p>
                      <p className="text-2xl font-bold">
                        ${formatTokenValue(currentWarChestUSD, '0', 2, 3, false, true)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] text-neutral-400 uppercase">Current Auction</p>
                      <div className="flex items-center justify-center gap-1">
                        <img
                          src="/assets/icons/tokens/hype.svg"
                          className="h-5 w-5"
                          alt="HYPE"
                        />
                        <p className="text-2xl font-bold">
                          {formatTokenValue(currentAuctionHype, '0.00', 2, 3, false, true)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-neutral-400 uppercase">Ownership</p>
                      <p
                        className="text-2xl font-bold"
                        style={{
                          background: 'linear-gradient(92.87deg, #97FCE4 15.05%, #05A5FF 54.37%, #00DDFF 96.02%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}>
                        {userOwnershipPct}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-default overflow-hidden rounded-xl border bg-black">
                  <div
                    className="flex items-center justify-between px-4 py-3"
                    style={{ backgroundImage: 'url(/assets/images/sponsorBg.png)', backgroundSize: 'cover' }}>
                    <div className="flex flex-col">
                      <p className="text-sm font-bold tracking-wide">SPONSOR</p>
                      <p className="text-[11px] text-white/90">Contribute HYPE to sponsor this token's listing!</p>
                    </div>
                  </div>
                  <div className="border-t border-neutral-800 p-3">
                    <div className="border-default mb-2 rounded border px-4 py-2">
                      <div className="mb-1 flex justify-between text-xs text-neutral-400">
                        <span>AMOUNT</span>
                        <span>Balance: {formatPriceWithSubscript(walletHypeBalance, '0.00')} HYPE</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <input
                          type="number"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full bg-transparent text-xl font-medium outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <img
                            src="/assets/icons/tokens/hype.svg"
                            className="h-6 w-6"
                            alt="HYPE"
                          />
                          <span className="font-medium">HYPE</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={authenticated ? handleSubmit : handleLogin}
                      disabled={
                        //@ts-expect-error : ignore
                        txLoading || (authenticated && (numericAmount < 100 || numericAmount > walletHypeBalance))
                      }
                      className="w-full rounded-md bg-white py-2 font-bold text-black hover:bg-neutral-200 disabled:opacity-50">
                      {txLoading ? 'Submitting...' : authenticated ? 'Submit Sponsorship' : 'Connect Wallet'}
                    </button>
                  </div>
                </div>

                <div className="relative flex h-[250px] w-full items-center justify-center">
                  <FlywheelChart
                    width={486}
                    height={250}
                    data={MOCK_CHART_DATA}
                    tooltipLabel="WAR CHEST"
                  />
                </div>

                <h3 className="text-sm font-semibold">Recent Activity</h3>
                <div className="border-default max-h-64 overflow-auto rounded border">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-neutral-900 text-neutral-400">
                      <tr>
                        <th className="p-2 text-left">AMOUNT (USD)</th>
                        <th className="p-2 text-center">TOKEN</th>
                        <th className="p-2 text-right">DATE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MOCK_RECENT_ENTRIES.map((row, i) => (
                        <tr
                          key={i}
                          className="cursor-pointer border-t border-neutral-800 hover:bg-white/5">
                          <td className="p-2 font-semibold">${row.amountUSD}</td>
                          <td className="p-2 text-center">{row.token.symbol}</td>
                          <td className="p-2 text-right text-neutral-400">
                            {new Date(row.timestamp * 1000).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sponsorSuccessModal && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur"
            onClick={() => setSponsorSuccessModal(false)}>
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-80 rounded-xl border border-neutral-800 bg-black p-6 text-center">
              <h2 className="mb-2 text-xl font-bold text-white">SUCCESS!</h2>
              <p className="mb-4 text-sm text-neutral-400">You sponsored {lastSponsoredAmount} HYPE</p>
              <button
                onClick={() => setSponsorSuccessModal(false)}
                className="w-full rounded bg-white py-2 font-bold text-black">
                Awesome
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
}
