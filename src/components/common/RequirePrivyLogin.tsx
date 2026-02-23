'use client';

import { useEffect, useRef } from 'react';
import { usePrivy } from '@privy-io/react-auth';

const RequirePrivyLogin: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { ready, authenticated, login } = usePrivy();
  const prompted = useRef(false);

  useEffect(() => {
    if (!ready || authenticated || prompted.current) return;

    const params = new URLSearchParams(window.location.search);
    let refCode =
      params.get('referral_code') || params.get('start') || undefined;
    if (refCode) {
      if (refCode.startsWith('c')) {
        refCode = refCode.slice(1);
      }
      refCode = refCode.replace(/[^0-9a-z]/gi, '');
      if (refCode) {
        login();
        prompted.current = true;
      }
    }
  }, [ready, authenticated, login]);

  return <>{children}</>;
};

export default RequirePrivyLogin;
