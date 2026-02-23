'use client';

import { useEffect, useMemo, useRef } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useIdentityStore } from '@/app/stores/identityStore';

import { reverseResolveHLName } from '@/lib/hlNamesClient';
import { getHypeNameForAddress } from '@/lib/hypeNameClient';

function short(addr?: string | null) {
  if (!addr) return null;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export interface UseUserIdentityReturn {
  displayName: string | null;
  address: string | null;
  shortAddress: string | null;
  hlName: string | null;
  hypeName: string | null;
  avatarUrl?: string | null;
  loading: boolean;
  error: string | null;
}

export function useUserIdentity(): UseUserIdentityReturn {
  const { ready, user } = usePrivy();
  const { wallets } = useWallets();

  const {
    address,
    setAddress,
    hlName,
    setHLName,
    needsHLRefresh,
    hypeName,
    setHypeName,
    needsHypeRefresh,
    avatarUrl,
    setAvatarUrl,
    setLoading,
    setError,
    loading,
    clearIdentity,
    error,
  } = useIdentityStore();

  const activeAddress = useMemo<string | null>(() => {
    const direct = (user as any)?.wallet?.address as string | undefined;
    if (direct) return direct;
    const w = wallets?.[0]?.address as string | undefined;
    if (w) return w;
    const linked = (user as any)?.linkedAccounts?.find(
      (a: any) => a?.type === 'wallet' && a?.address,
    )?.address as string | undefined;
    return linked ? linked : null;
  }, [user, wallets]);

  const inFlight = useRef<boolean>(false);

  useEffect(() => {
    if (!ready || inFlight.current) return;
    setAddress(activeAddress);

    if (!activeAddress) {
      clearIdentity();
      return;
    }

    const shouldFetchHL = needsHLRefresh();
    const shouldFetchHype = needsHypeRefresh();

    if (!shouldFetchHL && !shouldFetchHype) {
      return;
    }

    const run = async () => {
      inFlight.current = true;
      setLoading(true);
      setError(null);

      const promises = [
        shouldFetchHL
          ? reverseResolveHLName(activeAddress)
          : Promise.resolve(null),
        shouldFetchHype
          ? getHypeNameForAddress(activeAddress)
          : Promise.resolve(null),
      ];

      try {
        const [hlResult, hypeResult] = await Promise.allSettled(promises);
        if (hlResult.status === 'fulfilled' && hlResult.value) {
          if (typeof hlResult.value === 'string') {
            setHLName(hlResult.value);
            setAvatarUrl(null);
          } else {
            setHLName(hlResult.value.name ?? null);
            setAvatarUrl(hlResult.value.avatar ?? null);
          }
        } else if (hlResult.status === 'rejected') {
          console.error('Failed to resolve .hl:', hlResult.reason);
        }

        if (hypeResult.status === 'fulfilled') {
          if (typeof hypeResult.value === 'string') {
            setHypeName(hypeResult.value);
          } else if (hypeResult.value && typeof hypeResult.value === 'object') {
            setHypeName(hypeResult.value.name ?? null);
          } else {
            setHypeName(null);
          }
        } else if (hypeResult.status === 'rejected') {
          console.error('Failed to resolve .hype:', hypeResult.reason);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to resolve names');
      } finally {
        setLoading(false);
        inFlight.current = false;
      }
    };

    run();
  }, [
    ready,
    activeAddress,
    needsHLRefresh,
    needsHypeRefresh,
    setAddress,
    setHLName,
    setHypeName,
    setAvatarUrl,
    setLoading,
    setError,
    clearIdentity,
  ]);

  const displayName = useMemo(() => {
    if (hlName) return hlName;
    if (hypeName) return hypeName;
    return short(address);
  }, [hypeName, hlName, address]);

  return {
    displayName,
    address,
    shortAddress: short(address),
    hlName,
    hypeName,
    avatarUrl,
    loading,
    error,
  };
}
