import { useEffect, useState, useCallback } from 'react';
import { GET_USER_REFERRAL_CODE } from '@/app/graphql/queries';

export const useReferralCode = (privyId: string | undefined) => {
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [telegramId, setTelegramId] = useState<string | null>(null);
  const [referredBy, setReferredBy] = useState<string | null>(null);
  const [userPoints, setUserPoints] = useState<number | null>(null);
  const [currentWeeklyRank, setCurrentWeeklyRank] = useState<number | null>(
    null,
  );
  const [currentGlobalRank, setCurrentGlobalRank] = useState<number | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReferralCode = useCallback(async () => {
    if (!privyId) {
      setReferralCode(null);
      setReferredBy(null);
      setUserPoints(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/hasura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: GET_USER_REFERRAL_CODE,
          variables: { privyId },
        }),
      });
      const json = await res.json();
      const userProfiles = json.data?.user_profiles || [];
      if (userProfiles.length > 0) {
        setReferralCode(userProfiles[0].referral_code || null);
        setTelegramId(userProfiles[0].user_telegram_id || null);
        setReferredBy(userProfiles[0].referred_by || null);
        setUserPoints(userProfiles[0].user_points || null);
        setCurrentWeeklyRank(
          userProfiles[0].points_leaderboard?.current_weekly_rank || null,
        );
        setCurrentGlobalRank(
          userProfiles[0].points_leaderboard?.current_global_rank || null,
        );
        setError(null);
      } else {
        setReferralCode(null);
        setReferredBy(null);
        setUserPoints(null);
        setCurrentWeeklyRank(null);
        setCurrentGlobalRank(null);
        setError('Referral code not found.');
      }
    } catch (e) {
      setError('Failed to load referral code. Please try again later.');
      setReferralCode(null);
      setReferredBy(null);
      setUserPoints(null);
      setCurrentWeeklyRank(null);
      setCurrentGlobalRank(null);
    }
    setLoading(false);
  }, [privyId]);

  useEffect(() => {
    fetchReferralCode();
  }, [fetchReferralCode]);

  return {
    referralCode,
    referredBy,
    currentWeeklyRank,
    currentGlobalRank,
    userPoints,
    loading,
    error,
    refetch: fetchReferralCode,
    telegramId,
  };
};
