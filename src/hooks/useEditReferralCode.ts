import { useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';

export const useEditReferralCode = () => {
  const { getAccessToken } = usePrivy();
  const [loading, setLoading] = useState(false);

  const editReferralCode = async (newCode: string) => {
    setLoading(true);
    try {
      const privy_token = await getAccessToken();
      if (!privy_token) throw new Error('No Privy token');
      const res = await fetch('https://auth-service.acc8.dev/api/user/edit-referral-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privy_token, new_referral_code: newCode }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        const errorMessage = errorData?.message || 'Failed to update referral code';
        console.error(errorMessage);
        throw new Error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return { editReferralCode, loading };
}; 