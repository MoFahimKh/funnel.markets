import { useEffect, useCallback } from 'react';
import {
  GET_USER_REFERRAL_CODE_BY_PRIVY_ID,
  GET_USER_REFERRAL_CODE_BY_USER_ID,
} from '@/app/graphql/queries';
import { useUserAccountStore } from '@/app/stores/useUserAccountStore';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';

export const useUserAccount = (privyId: string | undefined) => {
  const {
    data,
    loading,
    error,
    refetchTrigger,
    setLoading,
    setError,
    setUserData,
    updateReferredByCode,
    reset,
  } = useUserAccountStore();

  const createDone = usePrivyTelegramStore((s) => s.createDone);

  const fetchUserData = useCallback(async () => {
    if (!privyId || privyId === '') {
      reset();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/hasura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: GET_USER_REFERRAL_CODE_BY_PRIVY_ID,
          variables: { privyId },
        }),
      });

      const json = await res.json();

      const userProfiles = json.data?.user_profiles || [];

      if (userProfiles.length > 0) {
        const profile = userProfiles[0];

        const userData = {
          userPrivyId: profile.user_privy_id || privyId,
          userId: profile.user_id || null,
          referralCode: profile.referral_code || null,
          referredById: profile.referred_by || null,
          telegramId: profile.user_telegram_id || null,
          email: profile.user_email || null,
          joinedAt: profile.joined_at || null,
          userClaimedFee: profile.user_claimed_fee_rebate || null,
          userFeeRebate: profile.user_fee_rebate || null,
        };

        setUserData(userData);

        if (profile.referred_by) {
          try {
            const referrerRes = await fetch('/api/hasura', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: GET_USER_REFERRAL_CODE_BY_USER_ID,
                variables: { userId: profile.referred_by },
              }),
            });

            const referrerJson = await referrerRes.json();

            const referrerProfiles = referrerJson.data?.user_profiles || [];
            if (referrerProfiles.length > 0) {
              const referrerCode = referrerProfiles[0].referral_code || null;
              updateReferredByCode(referrerCode);
            } else {
              updateReferredByCode(null);
            }
          } catch (referrerError) {
            console.error(
              '[useUserAccount] Error fetching referrer data:',
              referrerError,
            );
            updateReferredByCode(null);
          }
        } else {
          updateReferredByCode(null);
        }
      } else {
        setError('User profile not found.');
      }
    } catch (e) {
      setError('Failed to load user data. Please try again later.');
    }

    setLoading(false);
  }, [privyId, setLoading, setError, setUserData, updateReferredByCode, reset]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData, refetchTrigger, createDone]);

  return {
    data,
    loading,
    error,
    refetch: fetchUserData,
  };
};
