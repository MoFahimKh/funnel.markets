import { useEffect, useState, useCallback } from 'react';
import { GET_ALL_USER_REFERRALS } from '@/app/graphql/queries';

export interface LeaderboardRow {
  user: string;
  totalReferred: number;
  rank: number;
  referral_code: string
}

export const useLeaderboardReferrals = () => {
  const [data, setData] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/hasura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: GET_ALL_USER_REFERRALS, variables: {} }),
      });
      const json = await res.json();
      const users = json.data?.user_profiles || [];
      const rows: LeaderboardRow[] = users
        .map((user: any) => {
          const direct = user.directReferrals || [];
          const indirect = direct.flatMap(
            (d: any) => d.indirectReferrals || [],
          );
          const wallet = user.user_wallets?.[0]?.wallet_address;
          let userDisplay;
          if (wallet) {
            userDisplay = `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
          } else if (user.user_email) {
            userDisplay = user.user_email;
          } else {
            userDisplay = '-';
          }
          return {
            user: userDisplay,
            referral_code: user.referral_code || '',
            totalReferred: direct.length + indirect.length,
            rank: 0,
          };
        })
        .filter(
          (row: LeaderboardRow) =>
            row.totalReferred > 0 && row.referral_code !== 'accelerate',
        );
      rows.sort((a, b) => b.totalReferred - a.totalReferred);
      rows.forEach((row, idx) => (row.rank = idx + 1));
      setData(rows);
    } catch (e) {
      console.error('Failed to fetch leaderboard:', e);
      setData([]);
      setError('Failed to load leaderboard. Please try again later.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return { data, loading, error, refetch: fetchLeaderboard };
};
