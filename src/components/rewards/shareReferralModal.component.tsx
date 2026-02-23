'use client';
import useIsMobile from '@/hooks/useIsMobile';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CircleCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';
import { ClientPortal } from '../common/ClientPortal';

export const ShareReferralModal = ({
  referralCode,
  isOpen,
  onClose,
}: {
  referralCode: string | null;
  isOpen: boolean;
  onClose: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (copied) {
      timeoutId = setTimeout(() => setCopied(false), 2000);
    }
    return () => clearTimeout(timeoutId);
  }, [copied]);

  const link = `https://funnel.markets/r/${referralCode}`;
  const isReferralCodeValid = !!referralCode && referralCode.trim() !== '';

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Referral link copied to clipboard!');
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = link;
      textArea.style.position = 'absolute';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const drawerVariants = {
    hidden: { y: '100%' },
    visible: { y: 0 },
    exit: { y: '100%' },
  };

  const modalVariants = {
    hidden: { scale: 0.9, opacity: 0 },
    visible: { scale: 1, opacity: 1 },
    exit: { scale: 0.9, opacity: 0 },
  };

  return (
    <ClientPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center`}>
            <motion.div
              initial={isMobile ? drawerVariants.hidden : modalVariants.hidden}
              animate={isMobile ? drawerVariants.visible : modalVariants.visible}
              exit={isMobile ? drawerVariants.exit : modalVariants.exit}
              transition={{
                duration: 0.3,
                ease: [0.32, 0.72, 0, 1],
              }}
              className={twMerge(
                `border-default relative overflow-hidden border bg-[#0D0D0F] shadow-2xl`,
                isMobile ? 'w-full rounded-t-lg px-6 pt-4 pb-8' : 'mx-4 w-full max-w-3xl rounded-lg px-6 pt-4 pb-6',
              )}
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between transition-all duration-300">
                <p className="share-text relative font-normal tracking-normal uppercase transition-all duration-300">
                  Share & Earn
                </p>
                <button
                  onClick={onClose}
                  className="close-icon relative flex h-6 w-6 cursor-pointer items-center justify-center transition-all duration-300 hover:scale-110 active:scale-90">
                  <X className="icon text-[#F5F5F5] transition-colors duration-300" />
                </button>
              </div>

              <div className="m-4 mx-auto h-10 w-40">
                <img
                  src="/assets/images/funnelNew.svg"
                  alt="funnel"
                  className="h-full w-full object-contain"
                />
              </div>

              <p className="relative mb-2 text-center font-medium tracking-wide text-white capitalize transition-all duration-300">
                Funnel pays you on three levels every time your network trades:
              </p>

              <div className={twMerge('h-[24rem] w-auto', isMobile ? 'h-[15rem]' : 'h-[24rem]')}>
                <img
                  src="/assets/images/rewardImg5.png"
                  alt="Rewards level"
                  className={twMerge(
                    'relative h-full w-full object-contain',
                    isMobile ? 'top-5 scale-[1.1]' : 'top-10 scale-[1.3]',
                  )}
                />
              </div>

              <div className="flex flex-col items-center justify-center">
                <p className="z-20 font-medium text-[#00D395]">Copy the referral link</p>
                <div className="mt-2 flex h-[2.3rem] w-full items-center justify-center gap-2">
                  <div className="border-default flex h-full w-[20rem] items-center justify-center gap-2 rounded-sm border px-3">
                    <input
                      type="text"
                      readOnly
                      value={isReferralCodeValid ? link : 'Referral code unavailable'}
                      className="w-full bg-transparent py-2 text-xs text-white outline-none"
                      disabled={!isReferralCodeValid}
                    />
                    {copied && <CircleCheck className="ml-2 h-4 w-4 animate-pulse text-green-400" />}
                  </div>
                  <button
                    onClick={copyToClipboard}
                    disabled={copied || !isReferralCodeValid}
                    className={`z-50 flex min-w-fit items-center gap-2 rounded-md px-4 py-2 text-xs font-bold uppercase transition-all duration-200 ${
                      copied ? 'bg-green-500 text-white' : 'bg-white text-black hover:bg-gray-200 active:scale-95'
                    }`}>
                    {isReferralCodeValid ? (
                      copied ? (
                        <>
                          <Check className="h-4 w-4" />
                          Copied!
                        </>
                      ) : (
                        <>Copy the Link</>
                      )
                    ) : (
                      <>Unavailable</>
                    )}
                  </button>
                </div>
                {!isReferralCodeValid && (
                  <div className="mt-2 text-xs text-red-400">Referral code is unavailable. Please try again later.</div>
                )}
                <div className="text mt-7 text-center font-medium">
                  <p>No caps, no limits. </p>
                  <p>Commissions are calculated on the full headline fee before any rebates.</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClientPortal>
  );
};
