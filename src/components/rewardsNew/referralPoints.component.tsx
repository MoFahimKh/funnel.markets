'use client';

import { ArrowDown, ArrowUp, CircleCheck, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import EditReferralModal from '../rewards/EditReferralModal';
import { useEditReferralCode } from '@/hooks/useEditReferralCode';
import { useUserAccount } from '@/hooks/useUserAccounts';
import { usePrivy } from '@privy-io/react-auth';
import { toast } from 'sonner';
import { ShareReferralModal } from '../rewards/shareReferralModal.component';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';
import { useMyReferrals } from '@/hooks/useMyReferrals';
import { Tooltip } from '../common/tooltip';
import { useReferralModalStore } from '@/app/stores/referralModalStore';

export const Referral = () => {
  const [shareReferralModal, setShareReferralModal] = useState(false);
  const [editReferralModal, setEditReferralModal] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const { user, authenticated } = usePrivy();
  const privyId = user?.id;
  const {
    data: userAccountData,
    loading,
    error,
    refetch,
  } = useUserAccount(privyId);
  const { editReferralCode, loading: editLoading } = useEditReferralCode();
  const { data, loading: referralsLoading } = useMyReferrals(privyId);
  const totalReferrals = data?.length || 0;
  const createDone = usePrivyTelegramStore((s) => s.createDone);
  const { setPendingReferralCode } = useReferralModalStore();

  const referralCode = userAccountData?.referralCode;
  const referrerReferralCode = userAccountData?.referredByCode;

  const typeBadgeClass = (type: 'Direct' | 'Indirect') =>
    type === 'Direct'
      ? 'border-[#2854FF] bg-[#0F1E4F] text-[#6FB3FF]'
      : 'border-[#19945F] bg-[#0B2F1E] text-[#66E0A8]';

  const typeBadgeIcon = (type: 'Direct' | 'Indirect') =>
    type === 'Direct'
      ? '/assets/icons/reward/directReferral.svg'
      : '/assets/icons/reward/indirectReferral.svg';

  const [mobileSortDirection, setMobileSortDirection] =
    useState<'asc' | 'desc'>('desc');

  const sortedReferrals = useMemo(() => {
    if (!data || data.length === 0) return [];
    const cloned = [...data];
    return cloned.sort((a, b) => {
      const dateA = new Date(a.joinedAt ?? 0).getTime();
      const dateB = new Date(b.joinedAt ?? 0).getTime();
      if (Number.isNaN(dateA) || Number.isNaN(dateB)) {
        return 0;
      }
      return mobileSortDirection === 'asc' ? dateA - dateB : dateB - dateA;
    });
  }, [data, mobileSortDirection]);

  const handleToggleMobileSort = () => {
    setMobileSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const handleApplyReferralCode = async () => {
    if (!referralCodeInput.trim() || !authenticated) {
      return;
    }

    setIsApplying(true);
    try {
      let cleanedCode = referralCodeInput.trim();
      if (cleanedCode.startsWith('c')) {
        cleanedCode = cleanedCode.slice(1);
      }
      cleanedCode = cleanedCode.replace(/[^0-9a-z]/gi, '');

      if (!cleanedCode) {
        toast.error('Invalid referral code format');
        return;
      }

      setPendingReferralCode(cleanedCode);
      setReferralCodeInput('');
      toast.success('Referral code applied successfully!');

      await refetch();
    } catch (error) {
      toast.error('Failed to apply referral code. Please try again.');
    } finally {
      setIsApplying(false);
    }
  };

  const handleEditReferralConfirm = async (newCode: string) => {
    try {
      await editReferralCode(newCode);
      await refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update referral code');
    }
  };

  useEffect(() => {
    if (createDone) {
      refetch();
    }
  }, [createDone, refetch]);

  return (
    <div className="w-full px-4 pt-5 pb-0 lg:py-5 lg:border-b border-[#454545B2]">
      <div className="relative h-[189px] lg:h-[14.7rem] w-full rounded-md bg-gradient-to-b from-[#022D92] to-[#010E2C] flex flex-col items-center justify-between">
        <div className="absolute inset-0 w-full h-full z-0">
          <img
            src="/assets/icons/reward/grid.svg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-col items-center justify-center absolute top-[45%] left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <img
            src="/assets/icons/reward/user.svg"
            alt="User"
            className="w-[56px] lg:w-16 h-[56px] lg:h-14"
          />
          <span className="text-white text-5xl lg:text-6xl font-bold lg:mt-3 leading-10">
            {authenticated ? totalReferrals : '-'}
          </span>
          <span className="text-muted text-[15px] lg:text-xl font-bold mt-1">Users</span>
        </div>
        <div className="flex justify-between items-end p-3 lg:p-4 w-full z-10">
          <p className="font-bold text-white text-base flex items-center gap-1 lg:gap-2">
            Referral
            <Tooltip
              text="Earn 10% of the interface fee from anyone who joins with your code."
              placement="top"
              link="https://docs.funnel.markets/about-funnel/rewards/referral-program"
            >
              <Info
                size={12}
                className="cursor-pointer hover:opacity-80 transition-all duration-200"
              />
            </Tooltip>
          </p>
          {/* <p className="font-bold text-white text-base">10% Point Boost</p> */}
        </div>

        {authenticated && (
          <div className="flex items-center justify-between z-10 p-3 lg:p-4 w-full">
            {authenticated && referrerReferralCode ? (
              <div className="flex items-center justify-between px-2 py-1 rounded-default card-bg gap-1">
                <CircleCheck fill="#00D395" color="#17181B" size={22} />
                <p className="text-sm font-semibold text-white">
                  {referrerReferralCode}
                </p>
              </div>
            ) : (
              <div className="border border-default lg:p-1 rounded-default flex justify-between items-center gap-1 card-bg">
                <input
                  type="text"
                  placeholder="Enter Code"
                  aria-label="Enter referral code"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleApplyReferralCode();
                    }
                  }}
                  className="text-white placeholder:text-white/50 text-[10px] lg:text-xs font-semibold px-1 h-full border-none outline-none placeholder:uppercase w-full max-w-[7rem]"
                />
                <button
                  disabled={
                    !authenticated || !referralCodeInput.trim() || isApplying
                  }
                  onClick={handleApplyReferralCode}
                  className="px-1.5 py-0.5 lg:border border-default text-xs font-semibold rounded-default bg-[#4545457f] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isApplying ? 'Applying...' : 'Apply'}
                </button>
              </div>
            )}
            <div className="flex items-center justify-center gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setEditReferralModal(true)}
                disabled={!!loading || !!error || !referralCode}
                className="px-2 py-1 lg:border border-default text-[10px] lg:text-[14px] text-sm font-medium rounded-default bg-[#2b2b2b]"
              >
                Edit Referral
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShareReferralModal(true)}
                disabled={!!loading || !!error || !referralCode}
                className="bg-white p-1 lg:p-1.5 rounded-default"
              >
                <img
                  src="/assets/icons/reward/forward.svg"
                  alt=""
                  className="w-3 lg:w-4 h-3 lg:h-4"
                />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      <EditReferralModal
        isOpen={editReferralModal}
        onClose={() => setEditReferralModal(false)}
        onConfirm={handleEditReferralConfirm}
        loading={editLoading}
      />
      <ShareReferralModal
        isOpen={shareReferralModal}
        onClose={() => setShareReferralModal(false)}
        referralCode={referralCode}
      />
    </div>
  );
};
