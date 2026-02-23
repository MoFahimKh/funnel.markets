'use client';

import { useBadgeConfigStore } from '@/app/stores/badgeConfigStore';
import RequirePrivyLogin from '@/components/common/RequirePrivyLogin';
import EditReferralModal from '@/components/rewards/EditReferralModal';
import { ShareReferralModal } from '@/components/rewards/shareReferralModal.component';
import HypeRewards from '@/components/rewardsNew/hypeReward.component';
import { Referral } from '@/components/rewardsNew/referralPoints.component';
import { RewardLevel } from '@/components/rewardsNew/rewardLevel.component';
import { Multiplier } from '@/components/rewardsNew/rewardMultiplier.component';
import { Points } from '@/components/rewardsNew/rewardPoints.component';
import { QuestsNew } from '@/components/rewardsNew/rewardQuests.component';
import { useEditReferralCode } from '@/hooks/useEditReferralCode';
import { useMyReferrals } from '@/hooks/useMyReferrals';
import { useReferralCode } from '@/hooks/useReferralCode';
import { useUserAccount } from '@/hooks/useUserAccounts';
import { formatTokenValue } from '@/utils/formatNumbers';
import { usePrivy } from '@privy-io/react-auth';
import { Users } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import 'react-circular-progressbar/dist/styles.css';
import { formatUnits } from 'viem';

const mobileTabs = [
  { id: 'rewards', label: 'Rewards' },
  { id: 'referral', label: 'Your Referral' },
];

const FEE_DECIMALS = 18;

const parseFeeAmount = (value?: string | null) => {
  if (!value) return null;
  try {
    return Number(formatUnits(BigInt(value), FEE_DECIMALS));
  } catch {
    return null;
  }
};

const formatCurrencyValue = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) return '—';
  if (value === 0) return '$0';
  if (value < 1) return `$${value.toFixed(2)}`;
  if (value < 1000) {
    return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
  const formatted = formatTokenValue(value, null, 2, 3, true);
  return formatted ? `$${formatted}` : `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
};

const multiplierLevelMap = [
  { label: 'Legend', threshold: 5 },
  { label: 'Admiral', threshold: 4 },
  { label: 'Captain', threshold: 3.5 },
  { label: 'Commander', threshold: 3 },
  { label: 'Navigator', threshold: 2.5 },
  { label: 'Pilot', threshold: 2 },
  { label: 'Cadet', threshold: 1 },
];

type MobileRewardsCardProps = {
  levelLabel: string;
  totalReferrals: number;
  userVolume: string;
  multiplier: string;
  referralVolume: string;
  referralRate: string;
  earned: string;
  points: string;
  onEditReferral: () => void;
  onShareReferral: () => void;
  disableReferralActions: boolean;
};

const MobileRewardsSummaryCard: React.FC<MobileRewardsCardProps> = ({
  levelLabel,
  totalReferrals,
  userVolume,
  multiplier,
  referralVolume,
  referralRate,
  earned,
  points,
  onEditReferral,
  onShareReferral,
  disableReferralActions,
}) => {
  const normalizedEarned = earned === '—' ? '0' : earned;
  return (
    <div className="px-4">
      <div className="rounded-[6.4px] bg-[#B35F493B] p-4">
        <div className="flex items-center justify-between">
          <span className="flex h-[18px] items-center rounded-[6.4px] bg-[#B35F4942] p-[6.4px] text-[0.56rem] font-bold text-white">
            {levelLabel}
          </span>
          <div className="flex h-[18px] items-center gap-1.5 rounded-md bg-[#B35F4942] p-[6.4px] text-[0.56rem] font-bold text-white">
            <Users
              fill="white"
              className="h-[12px] w-[12px] text-white"
            />
            <span>{totalReferrals}</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-start gap-6 border-[#2F2F2F] pb-4">
          <div className="space-y-6 text-white">
            <div className="space-y-1">
              <p className="text-[6.4px] font-medium text-white">Your volume</p>
              <p className="font-manrope text-[11.53px] font-semibold">{userVolume}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[6.4px] text-white">Multiplier</p>
              <p className="font-manrope text-[11.53px] font-semibold">{multiplier}</p>
            </div>
          </div>

          <img
            src="/assets/icons/reward/lvl1.png"
            alt="Reward level avatar"
            className="h-24 w-24 object-contain"
          />

          <div className="space-y-6 text-right text-white">
            <div className="space-y-1">
              <p className="text-[6.4px] text-white">Referral volume</p>
              <p className="font-manrope text-[11.53px] leading-tight font-semibold">{referralVolume}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[6.4px] text-white uppercase">Referral %</p>
              <p className="font-manrope text-[11.53px] font-semibold">{referralRate}</p>
            </div>
          </div>
        </div>

        <div className="text-[10.5px] font-semibold text-white">
          <div className="flex w-full items-end justify-between">
            {/* Earned Section */}
            <div className="flex items-center gap-1 text-white">
              <img
                src="/assets/icons/tokens/hype.svg"
                alt="Hype"
                className="h-[15.37px] w-[15.37px]"
              />
              <div className="flex gap-1">
                <span className="font-manrope text-[10.5px]">{normalizedEarned}</span>
                <span className="font-manrope text-white uppercase">Earned</span>
              </div>
            </div>

            {/* Points with Coming Soon Above */}
            <div className="flex shrink-0 flex-col items-center justify-center">
              <span className="font-jetbrains mb-[2px] flex items-center rounded-[4.48px] bg-[#005F43] p-[2.56px] text-[6.4px] font-normal text-[#F5F5F5] uppercase">
                Coming soon!
              </span>
              <div className="mb-[-3px] flex h-[20px] items-center gap-0.5 text-[#949494]">
                <img
                  src="/assets/icons/reward/star.svg"
                  alt="Points"
                  className="h-4 w-4"
                />
                <span className="font-manrope text-[10.5px]">{points} Points</span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onEditReferral}
                disabled={disableReferralActions}
                className="font-manrope rounded-sm bg-[#B35F49] px-2 py-[3.4px] text-[10.25px] font-normal text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40">
                Edit Referral
              </button>
              <button
                type="button"
                onClick={onShareReferral}
                disabled={disableReferralActions}
                className="font-manrope rounded-sm bg-[#F5F5F5] px-2 py-[3.4px] text-[10.25px] font-normal text-[#0D0D0F] shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-opacity disabled:cursor-not-allowed disabled:opacity-40">
                Share Referral
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Page = () => {
  const { user, authenticated } = usePrivy();
  const privyId = user?.id;
  const walletAddress = user?.wallet?.address;

  const [activeMobileTab, setActiveMobileTab] = useState(mobileTabs[0]?.id);
  const [isShareReferralOpen, setShareReferralOpen] = useState(false);
  const [isEditReferralOpen, setEditReferralOpen] = useState(false);

  const { data: userAccountData, loading: accountLoading, refetch: refetchUserAccount } = useUserAccount(privyId);
  const { data: referralsData } = useMyReferrals(privyId);
  const { editReferralCode, loading: editReferralLoading } = useEditReferralCode();
  const { userPoints } = useReferralCode(privyId);

  const totalMultiplier = useBadgeConfigStore((state) => state.totalMultiplier);
  const fetchAndReconcileBadges = useBadgeConfigStore((state) => state.fetchAndReconcileBadges);

  useEffect(() => {
    localStorage.removeItem('ACTIVE_POOL_SRC');
  }, []);

  useEffect(() => {
    if (authenticated && walletAddress) {
      fetchAndReconcileBadges(walletAddress);
    }
  }, [authenticated, walletAddress, fetchAndReconcileBadges]);

  const totalReferrals = useMemo(
    () => (authenticated ? (referralsData?.length ?? 0) : 0),
    [authenticated, referralsData],
  );

  const referralCode = userAccountData?.referralCode ?? null;

  const totalRebateAmount = useMemo(
    () => parseFeeAmount(userAccountData?.userFeeRebate),
    [userAccountData?.userFeeRebate],
  );

  const claimedRebateAmount = useMemo(
    () => parseFeeAmount(userAccountData?.userClaimedFee),
    [userAccountData?.userClaimedFee],
  );

  const unclaimedRebateAmount = useMemo(() => {
    if (totalRebateAmount == null) return null;
    if (claimedRebateAmount == null) return totalRebateAmount;
    return Math.max(totalRebateAmount - claimedRebateAmount, 0);
  }, [totalRebateAmount, claimedRebateAmount]);

  const multiplierDisplay = useMemo(() => {
    if (!authenticated) return '—';
    if (!totalMultiplier || Number.isNaN(totalMultiplier)) return '—';
    const formatted = Number(totalMultiplier).toFixed(2).replace(/\.00$/, '');
    return `${formatted}X Rewards`;
  }, [authenticated, totalMultiplier]);

  const levelLabel = useMemo(() => {
    if (!authenticated || !totalMultiplier) return 'Cadet';
    const match = multiplierLevelMap.find((level) => totalMultiplier >= level.threshold);
    return match?.label ?? 'Cadet';
  }, [authenticated, totalMultiplier]);

  const pointsDisplay = useMemo(() => {
    if (!authenticated || userPoints == null) return '0';
    return Number(userPoints).toLocaleString();
  }, [authenticated, userPoints]);

  const earnedDisplay = useMemo(
    () => (authenticated ? formatCurrencyValue(claimedRebateAmount) : '—'),
    [authenticated, claimedRebateAmount],
  );

  const savingsHeadline = useMemo(() => {
    if (!authenticated) {
      return 'Connect to view how much you are saving on fees';
    }
    if (totalRebateAmount && totalRebateAmount > 0) {
      return `You’ve saved ${formatCurrencyValue(totalRebateAmount)} on fees so far`;
    }
    return 'Start trading to unlock fee rebates and rewards';
  }, [authenticated, totalRebateAmount]);

  const userVolumeDisplay = '—';

  const referralVolumeDisplay = authenticated ? formatCurrencyValue(unclaimedRebateAmount) : '—';

  const referralRateDisplay = authenticated ? '10% Referral Rate' : '—';

  const disableReferralActions = !authenticated || !referralCode || editReferralLoading || accountLoading;

  const handleEditReferral = () => {
    if (disableReferralActions) return;
    setEditReferralOpen(true);
  };

  const handleShareReferral = () => {
    if (disableReferralActions) return;
    setShareReferralOpen(true);
  };

  const handleEditReferralConfirm = async (newCode: string) => {
    await editReferralCode(newCode);
    await refetchUserAccount();
  };

  return (
    <RequirePrivyLogin>
      <div className="flex h-full flex-col">
        <div className="flex flex-1 grid-cols-1 flex-col justify-center lg:grid lg:grid-cols-12">
          <div className="md:col-span-12 xl:col-span-4">
            <Multiplier />
          </div>
          <div className="md:col-span-12 xl:col-span-4">
            <Points />
          </div>
          <div className="md:col-span-12 xl:col-span-4">
            <Referral />
          </div>
          <div className="col-span-12">
            <RewardLevel />
          </div>
        </div>

        <div className="flex grid-cols-1 flex-col justify-center lg:grid lg:flex-1 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <HypeRewards privyId={privyId ?? ''} />
          </div>
          <div className="xl:col-span-6">
            <QuestsNew />
          </div>
        </div>
      </div>
      <EditReferralModal
        isOpen={isEditReferralOpen}
        onClose={() => setEditReferralOpen(false)}
        onConfirm={handleEditReferralConfirm}
        loading={editReferralLoading}
      />
      <ShareReferralModal
        isOpen={isShareReferralOpen}
        onClose={() => setShareReferralOpen(false)}
        referralCode={referralCode}
      />
    </RequirePrivyLogin>
  );
};

export default Page;
