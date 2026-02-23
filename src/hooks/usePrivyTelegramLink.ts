'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { usePrivyTelegramStore } from '@/app/stores/privyTelegramStore';
import { toast } from 'sonner';
import { GET_USER_REFERRAL_CODE_BY_PRIVY_ID } from '@/app/graphql/queries';
import { useReferralModalStore } from '@/app/stores/referralModalStore';
import { useUserAccountStore } from '@/app/stores/useUserAccountStore';
import { AUTH_ERROR_MESSAGES } from '@/helper/authHelper';

function showAuthErrorToast(code?: string, fallbackMsg?: string): Error {
  const msg =
    (code && AUTH_ERROR_MESSAGES[code]) || fallbackMsg || 'Unexpected error.';
  toast.error(msg);
  return new Error(msg);
}

interface TelegramAuth {
  id: number;
  first_name: string;
  username: string;
  auth_date: number;
  hash: string;
  photo_url?: string;
}

export const usePrivyTelegramLink = () => {
  const { authenticated, user, getAccessToken, ready } = usePrivy();
  const { refetch, setUserData } = useUserAccountStore();
  const setCreateDone = usePrivyTelegramStore((s) => s.setCreateDone);

  const wasAuthenticated = useRef(false);

  const [showSignupSuccess, setShowSignupSuccess] = useState(false);
  const [showLinkSuccess, setShowLinkSuccess] = useState(false);
  const [pendingSignupSuccess, setPendingSignupSuccess] = useState(false);

  const handleCreateUser = useCallback(
    async (referral_code?: string) => {
      const privy_token = await getAccessToken();
      if (!privy_token) {
        throw showAuthErrorToast(
          'privy_authentication_required',
          'Privy authentication required.',
        );
      }

      const rawTg = sessionStorage.getItem('tgLogin');
      let telegram_auth: TelegramAuth | undefined;

      if (rawTg) {
        const tg = new URLSearchParams(
          rawTg.startsWith('?') ? rawTg.slice(1) : rawTg,
        );

        const tgRef = tg.get('referral_code');
        if (tgRef) referral_code = tgRef.replace(/[^0-9a-z]/gi, '');

        const id = Number(tg.get('id'));
        const hash = tg.get('hash');
        if (id && hash) {
          telegram_auth = {
            id,
            first_name: tg.get('first_name') ?? '',
            username: tg.get('username') ?? '',
            photo_url: tg.get('photo_url') ?? '',
            auth_date: Number(tg.get('auth_date')),
            hash,
          };
        }
      }

      try {
        const body: Record<string, unknown> = { privy_token };
        if (user?.wallet?.address) {
          body.wallet_address = user.wallet.address.toLowerCase();
        }
        if (telegram_auth) body.telegram_auth = telegram_auth;
        if (referral_code) body.referral_code = referral_code;

        const res = await fetch(
          'https://auth-service.acc8.dev/api/user/create',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
        );

        if (!res.ok) {
          const errData = (await res.json()) as {
            error: {
              code?: string;
              message?: string;
            };
          };
          console.error('[CREATE] failed:', errData);
          throw showAuthErrorToast(errData.error.code, errData.error.message);
        }

        console.info('[CREATE] success ✅', body);
        const newUserData = await res.json();

        setUserData({
          userId: newUserData.user_id,
          userPrivyId: newUserData.user_privy_id,
          referralCode: newUserData.referral_code,
          referredById: newUserData.referred_by,
          telegramId: newUserData.user_telegram_id,
          email: newUserData.user_email,
          joinedAt: newUserData.joined_at,
          userFeeRebate: newUserData.user_fee_rebate || '0',
          userClaimedFee: newUserData.user_claimed_fee_rebate || '0',
        });
        setCreateDone(true);
        refetch();

        if (referral_code) {
          const modalSubmission =
            sessionStorage.getItem('modal_referral_submission') === '1';
          const toastKey = `referral_toast_${referral_code}`;
          const alreadyShown = localStorage.getItem(toastKey);

          if (modalSubmission || !alreadyShown) {
            setPendingSignupSuccess(true);
            refetch();

            if (!modalSubmission) {
              localStorage.setItem(toastKey, '1');
            }
          }
        }
      } catch (e) {
        sessionStorage.removeItem('tgLogin');
        sessionStorage.removeItem('modal_referral_submission');

        throw e;
      }

      if (telegram_auth && user?.wallet?.address) {
        try {
          const res = await fetch(
            'https://auth-service.acc8.dev/api/user/link-wallet',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                privy_token,
                wallet_address: user.wallet.address.toLowerCase(),
                telegram_auth,
              }),
            },
          );

          if (!res.ok) {
            const errData = (await res.json()) as {
              error: {
                code?: string;
                message?: string;
              };
            };
            throw showAuthErrorToast(errData.error.code, errData.error.message);
          }

          refetch();
          setShowLinkSuccess(true);
          console.info('[LINK-WALLET] linked via Telegram ✅');
        } catch (e) {
          console.error('[LINK-WALLET] failed:', e);
        } finally {
          sessionStorage.removeItem('tgLogin');
          sessionStorage.removeItem('modal_referral_submission');
        }
      } else {
        sessionStorage.removeItem('tgLogin');
        sessionStorage.removeItem('modal_referral_submission');
      }
    },
    [getAccessToken, user, setCreateDone, refetch],
  );

  useEffect(() => {
    if (!ready || !authenticated || wasAuthenticated.current) {
      wasAuthenticated.current = authenticated;
      return;
    }

    setCreateDone(false);

    const timer = setTimeout(async () => {
      const params = new URLSearchParams(window.location.search);

      let referral_code: string | undefined =
        params.get('referral_code') || params.get('start') || undefined;

      if (referral_code) {
        if (referral_code.startsWith('c'))
          referral_code = referral_code.slice(1);
        referral_code = referral_code.replace(/[^0-9a-z]/gi, '');
      }

      let isNewUser = false;
      try {
        const res = await fetch('/api/hasura', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: GET_USER_REFERRAL_CODE_BY_PRIVY_ID,
            variables: { privyId: user?.id },
          }),
        });
        const userData = await res.json();
        isNewUser = (userData?.data?.user_profiles || []).length === 0;
      } catch (err) {
        console.error('[PRIVY-LINK] checkUser failed:', err);
        isNewUser = true;
      }

      try {
        await handleCreateUser(referral_code);
      } catch (e) {}
    }, 100);

    wasAuthenticated.current = true;
    return () => clearTimeout(timer);
  }, [authenticated, handleCreateUser]);

  return {
    showSignupSuccess,
    setShowSignupSuccess,
    showLinkSuccess,
    setShowLinkSuccess,
    pendingSignupSuccess,
    setPendingSignupSuccess,
  };
};
