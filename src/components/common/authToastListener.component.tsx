'use client';
import { usePrivy } from '@privy-io/react-auth';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { LOGIN_INTENT_KEY } from '@/constants/constants';

export default function AuthToastListener() {
  const { authenticated } = usePrivy();
  useEffect(() => {
    const loginIntent = sessionStorage.getItem(LOGIN_INTENT_KEY) === 'true';
    if (loginIntent && authenticated) {
      toast.success('Login successful!');
      sessionStorage.removeItem(LOGIN_INTENT_KEY);
    }
    if (!authenticated) {
      sessionStorage.removeItem(LOGIN_INTENT_KEY);
    }
  }, [authenticated]);
  return null;
}
