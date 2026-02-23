import { useMemo } from 'react';

export const useReferralCodeFromUrl = () => {
  return useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    let referral_code =
      params.get('referral_code') || params.get('start') || undefined;
    if (referral_code) {
      if (referral_code.startsWith('c')) referral_code = referral_code.slice(1);
      referral_code = referral_code.replace(/[^0-9a-z]/gi, '');
    }
    return referral_code;
  }, []);
} 