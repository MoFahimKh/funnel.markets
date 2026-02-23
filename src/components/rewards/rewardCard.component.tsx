import { Users } from 'lucide-react';
import Button from '../common/button.component';
import ComingSoon from '../common/comingSoon.component';

const RewardCard = ({
  totalReferrals,
  handleEditReferral,
  loading,
  setShareReferralModal,
  error,
  referralCode,
}: {
  totalReferrals: number;
  handleEditReferral: () => void;
  loading: boolean;
  setShareReferralModal: (value: boolean) => void;
  error: string | null | undefined;
  referralCode: string | null | undefined;
}) => {
  return (
    <div className="p-6 flex flex-col items-center justify-center h-[300px]">
      <div className="bg-[#B35F493B] p-3 rounded-lg w-full">
        <div className="grid grid-cols-2 min-h-[200px] relative pt-2 pb-6">
          <div className=" flex flex-col items-start justify-between">
            <button className="text-sm font-semibold bg-[#B35F4942] rounded-default py-1 px-1.5">
              Cadet
            </button>
            {/* <div className="text-left space-y-1 mt-6">
              <p className="text-xs font-light text-white">Your volume </p>
              <p className="text-base font-medium text-white">$100</p>
            </div> */}
            <div className="text-left space-y-1">
              <p className="text-xs font-light text-white">Multiplier</p>
              <p className="text-base font-medium text-white">1X Rewards</p>
            </div>
          </div>
          <img
            src="/assets/icons/reward/lvl1.png"
            alt="Lvl1"
            className="absolute w-28 h-28 object-contain top-[40%] left-1/2 -translate-y-1/2 -translate-x-1/2"
          />
          <div className=" flex flex-col items-end justify-between">
            <button className="text-sm font-semibold bg-[#B35F4942] rounded-default py-1 px-2 gap-1 flex items-center justify-center">
              <Users className="w-4 h-4 inline-block mr-1" fill="white" />
              {totalReferrals}
            </button>
            {/* <div className="text-right space-y-1 mt-6">
              <p className="text-xs font-light text-white">Referral volume </p>
              <p className="text-base font-medium text-white">$100</p>
            </div> */}
            <div className="text-right space-y-1">
              <p className="text-xs font-light text-white">Referral %</p>
              <p className="text-base font-medium text-white">
                10% Referral Rate
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between w-full mt-2">
          <div className="flex items-center gap-1 relative text-muted">
            <img
              src="/assets/icons/tokens/hype.svg"
              alt="Hype"
              className="w-4 h-4 object-contain"
            />
            <p className="text-sm font-medium">0 Earned</p>
            <ComingSoon top="-15px" left="3px" />
          </div>
          <div className="flex items-center gap-1 text-muted relative">
            <img
              src="/assets/icons/reward/star.svg"
              alt="Points"
              className="w-4 h-4 object-contain"
            />
            <p className="text-sm font-medium">0 Points</p>
            <ComingSoon top="-15px" left="3px" />
          </div>
          <div className="flex items-center gap-2">
            <Button
              className="w-fit !px-2 !py-1 !bg-[#B35F49] text-white text-xxs font-medium rounded-[10px] uppercase hover:bg-white/10"
              motionProps={{
                whileHover: { scale: 1.02 },
                whileTap: { scale: 0.98 },
              }}
              onClick={handleEditReferral}
              disabled={!!loading || !!error || !referralCode}
            >
              Edit Referral
            </Button>
            <Button
              className="w-fit !px-2 !py-1 bg-offwhite text-black font-medium text-xxs rounded-[10px] uppercase hover:bg-gray-200"
              motionProps={{
                whileHover: { scale: 1.02 },
                whileTap: { scale: 0.98 },
              }}
              onClick={() => setShareReferralModal(true)}
              disabled={!!loading || !!error || !referralCode}
            >
              Share Referral
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RewardCard;
