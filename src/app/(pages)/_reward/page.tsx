'use client';

import RequirePrivyLogin from '@/components/common/RequirePrivyLogin';
import HypeRewards from '@/components/rewards/hypeRewards';
import LeaderboardTable from '@/components/rewards/leaderboardTable';
import Quests from '@/components/rewards/quests';
import ReferralsTable from '@/components/rewards/referralsTable';
import RewardInfo from '@/components/rewards/rewardInfo';
import { usePrivy } from '@privy-io/react-auth';
import { useEffect } from 'react';

const RewardsPage = () => {
  const { user } = usePrivy();
  const privyId = user?.id;
  useEffect(() => {
    localStorage.removeItem('ACTIVE_POOL_SRC');
  }, []);
  return (
    <RequirePrivyLogin>
      <div>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-12 xl:col-span-4">
            <RewardInfo />
          </div>
          <div className="lg:col-span-12 xl:col-span-8">
            <div className="grid h-full grid-cols-1 gap-0 md:grid-cols-2">
              <HypeRewards privyId={privyId ?? ''} />
              <Quests />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-0 xl:grid-cols-12">
          <div className="xl:col-span-5">
            <ReferralsTable privyId={privyId} />
          </div>
          <div className="xl:col-span-7">
            <LeaderboardTable />
          </div>
        </div>
      </div>
    </RequirePrivyLogin>
  );
};

export default RewardsPage;
