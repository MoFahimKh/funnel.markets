import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useEditReferralCode } from '@/hooks/useEditReferralCode';
import { useState, useEffect } from 'react';
import { ShareReferralModal } from './shareReferralModal.component';
import { toast } from 'sonner';
import EditReferralModal from './EditReferralModal';
import { useMyReferrals } from '@/hooks/useMyReferrals';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';
import RewardCard from './rewardCard.component';
import { Check, Download } from 'lucide-react';
import { useUserAccount } from '@/hooks/useUserAccounts';

const RewardInfo = () => {
  const [shareReferralModal, setShareReferralModal] = useState(false);
  const [editReferralModal, setEditReferralModal] = useState(false);
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);

  const { user, authenticated } = usePrivy();

  const privyId = user?.id;
  const {
    data: userAccountData,
    loading,
    error,
    refetch,
  } = useUserAccount(privyId);

  const { editReferralCode, loading: editLoading } = useEditReferralCode();
  const { data } = useMyReferrals(privyId);
  const totalReferrals = data?.length || 0;
  const createDone = usePrivyTelegramStore((s) => s.createDone);

  const referralCode = userAccountData?.referralCode;
  const referrerReferralCode = userAccountData?.referredByCode;

  const handleEditReferral = () => {
    setEditReferralModal(true);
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
    <div className="main-bg border-r border-b border-solid border-[#454545B2] flex flex-col h-full">
      <div className="h-10  border-b border-default flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <img
            src="/assets/icons/reward/trophy.svg"
            alt="Reward Icon"
            className="w-4 h-4"
          />
          <span className="text-white uppercase text-sm font-medium">
            Reward
          </span>
        </div>
        <div
          onMouseEnter={() => setIsTooltipVisible(true)}
          onMouseLeave={() => setIsTooltipVisible(false)}
          className="relative inline-block group"
        >
          {authenticated && (
            <div className="bg-[#00263C] px-2 py-1 rounded-default flex items-center gap-2 cursor-pointer">
              <img
                src="/assets/icons/reward/exchange.svg"
                alt="Exchange Icon"
                className="w-3.5 h-3.5"
              />
              <span className="text-white text-xs font-medium">
                You're saving 10% on fees on every trade!
              </span>
            </div>
          )}
          {isTooltipVisible && authenticated && referrerReferralCode && (
            <div className="pointer-events-none absolute top-full mt-2 left-1/2 transform -translate-x-1/2 w-max bg-gray-900 text-white text-xs rounded-lg py-2 px-3 shadow-lg z-50">
              <div className="flex items-center mb-1">
                <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center mr-2">
                  <Check className="w-3 h-3 text-white" />
                </div>
                <span className="font-medium mr-1">Referred by</span>
                <span className="font-medium">{referrerReferralCode}</span>
              </div>
              {/* <div className="text-gray-400">{formattedAddress}</div> */}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col flex-grow relative">
        {!authenticated && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center backdrop-blur-sm bg-[#1F1F1F]/40 gap-2 uppercase">
            <Download size={40} className="text-[#727272]" />
            <span className="text-xl font-semibold text-[#727272]">
              Login to Access
            </span>
          </div>
        )}
        <RewardCard
          totalReferrals={totalReferrals}
          handleEditReferral={handleEditReferral}
          loading={loading}
          setShareReferralModal={setShareReferralModal}
          error={error}
          referralCode={referralCode}
        />
        <div className="mt-auto space-y-2 border-t border-default p-4 h-[60px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xxs">
              <img
                src="/assets/icons/double_arrow.svg"
                alt="ARROW"
                className="w-3 h-3"
              />
              <p>
                Next Level:{' '}
                <span className="text-[#00D395]">2X Rewards rate for HYPE</span>
              </p>
            </div>
            <div className="flex items-center gap-1 text-xxs">
              <img
                src="/assets/icons/diamond.svg"
                alt="DIAMOND"
                className="w-4 h-4"
              />
              <p className="text-xxs text-muted">
                Reward tiers coming soon! Watch this space
              </p>
            </div>
          </div>

          <div className="w-full bg-[#2B2B2B] rounded-full h-1.5 bg-gradient-to-r from-[#00D395]  to-[#00402D]"></div>
        </div>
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

export default RewardInfo;
