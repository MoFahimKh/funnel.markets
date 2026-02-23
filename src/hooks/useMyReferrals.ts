import { useEffect, useState, useCallback } from 'react';
import { GET_USER_REFERRALS } from '@/app/graphql/queries';

export interface FurtherReferral {
  user_email: string;
  joined_at: string;
}

export interface IndirectReferral {
  user_email: string;
  joined_at: string;
  user_wallets?: { wallet_address: string }[];
  furtherReferrals: FurtherReferral[];
  referral_code: string;
}

export interface DirectReferral {
  user_email: string;
  joined_at: string;
  user_wallets?: { wallet_address: string }[];
  indirectReferrals: IndirectReferral[];
  referral_code: string;
}

export interface UserProfile {
  user_email: string;
  joined_at: string;
  referral_code: string;
  user_wallets?: { wallet_address: string }[];
  directReferrals: DirectReferral[];
}

export interface ReferralRow {
  id: string;
  display: string;
  date: string;
  joinedAt?: string;
  type: 'Direct' | 'Indirect';
  numReferred: number;
}

const getDisplay = (
  wallets?: { wallet_address: string }[],
  email?: string,
): string => {
  const wallet = wallets && wallets[0]?.wallet_address;
  if (wallet) {
    return `${wallet.slice(0, 4)}..${wallet.slice(-4)}`;
  }
  if (email) {
    return email;
  }
  return '-';
};

const formatJoinedDate = (value?: string | null): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: '2-digit',
    })
    .toUpperCase();
};

export const useMyReferrals = (privyId: string | undefined) =>{
  const [data, setData] = useState<ReferralRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReferrals = useCallback(async () => {
    if (!privyId) {
      setData([]);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let json;
      const res = await fetch('/api/hasura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: GET_USER_REFERRALS,
          variables: { privyId },
        }),
      });
      json = await res.json();
      const userProfiles: UserProfile[] = json.data?.user_profiles || [];
      const rows: ReferralRow[] = [];
      if (userProfiles.length > 0) {
        // Direct referrals (level 1)
        const direct = userProfiles[0].directReferrals || [];
        direct.forEach((ref: DirectReferral, index: number) => {
          const rowId =
            ref.referral_code ||
            ref.user_email ||
            ref.user_wallets?.[0]?.wallet_address ||
            `direct-${index}`;
          rows.push({
            id: rowId,
            display: getDisplay(ref.user_wallets, ref.user_email),
            date: formatJoinedDate(ref.joined_at),
            joinedAt: ref.joined_at,
            type: 'Direct',
            numReferred: ref.indirectReferrals?.length || 0,
          });
          // Indirect referrals (level 2)
          (ref.indirectReferrals || []).forEach(
            (indirect: IndirectReferral, indirectIndex: number) => {
              const indirectRowId =
                indirect.referral_code ||
                indirect.user_email ||
                indirect.user_wallets?.[0]?.wallet_address ||
                `indirect-${index}-${indirectIndex}`;
              rows.push({
                id: indirectRowId,
                display: getDisplay(
                  indirect.user_wallets,
                  indirect.user_email,
                ),
                date: formatJoinedDate(indirect.joined_at),
                joinedAt: indirect.joined_at,
                type: 'Indirect',
                numReferred: indirect.furtherReferrals?.length || 0,
              });
            },
          );
        });
      }
      setData(rows);
    } catch (e) {
      console.error('Failed to fetch referrals:', e);
      setData([]);
      setError('Failed to load referrals. Please try again later.');
    }
    setLoading(false);
  }, [privyId]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  return { data, loading, error, refetch: fetchReferrals };
};
