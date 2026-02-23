import { useEffect, useMemo, useRef, useState } from 'react';

import { GET_ENVIO_TOKEN_HOLDER_LEADERBOARD } from '@/app/graphql/discoverPage.queries';
import { ensureChainPrefixed } from '@/helper/tokenHelper';
import { envioClientNew } from '@/lib/apolloClient';

const HOLDER_LEADERBOARD_LIMIT = 1000;
const LEADERBOARD_BATCH_SIZE = 5;

type HolderMap = Record<string, string>;
type TotalSupplyMap = Record<string, { value: string; valueExact: string }>;

type TokenTraderActivity = {
  boughtTokenAmount?: string | null;
  soldTokenAmount?: string | null;
};

type EnvioHolderLeaderboardData = {
  Token?: Array<{ id: string }>;
  TokenTraderActivity?: TokenTraderActivity[];
};

type EnvioHolderLeaderboardVars = {
  tokenId: string;
  limit?: number;
};

const safeNumber = (value: string | number | null | undefined, fallback = 0): number => {
  if (value === null || value === undefined) return fallback;
  const parsed = typeof value === 'string' ? parseFloat(value) : Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const useHolderCounts = (tokenIds?: string[]) => {
  const [holderMap, setHolderMap] = useState<HolderMap>({});
  const [totalSupplyMap, setTotalSupplyMap] = useState<TotalSupplyMap>({});
  const fetchedIds = useRef<Set<string>>(new Set());
  const leaderboardFetchedIds = useRef<Set<string>>(new Set());

  const idsKey = tokenIds?.join(',') ?? '';

  const normalizedIds = useMemo(() => {
    if (!tokenIds?.length) return [];
    const ids = tokenIds.map((id) => id?.toLowerCase().trim()).filter((id): id is string => Boolean(id));
    return Array.from(new Set(ids));
  }, [idsKey]);

  useEffect(() => {
    fetchedIds.current.clear();
    leaderboardFetchedIds.current.clear();
    setHolderMap({});
    setTotalSupplyMap({});
  }, [idsKey]);

  useEffect(() => {
    if (!normalizedIds.length) return;

    const pendingIds = normalizedIds.filter((id) => !leaderboardFetchedIds.current.has(id));
    if (!pendingIds.length) return;

    let cancelled = false;

    const fetchLeaderboardCounts = async () => {
      for (let i = 0; i < pendingIds.length; i += LEADERBOARD_BATCH_SIZE) {
        const slice = pendingIds.slice(i, i + LEADERBOARD_BATCH_SIZE);

        await Promise.all(
          slice.map(async (tokenId) => {
            leaderboardFetchedIds.current.add(tokenId);

            try {
              const { data } = await envioClientNew.query<EnvioHolderLeaderboardData, EnvioHolderLeaderboardVars>({
                query: GET_ENVIO_TOKEN_HOLDER_LEADERBOARD,
                variables: { tokenId: ensureChainPrefixed(tokenId), limit: HOLDER_LEADERBOARD_LIMIT },
                fetchPolicy: 'network-only',
              });

              if (cancelled) return;

              const activities = data?.TokenTraderActivity ?? [];
              const holderCount = activities
                .map((activity) => safeNumber(activity.boughtTokenAmount) - safeNumber(activity.soldTokenAmount))
                .filter((net) => net > 0).length;

              if (holderCount > 0) {
                setHolderMap((prev) => ({ ...prev, [tokenId]: holderCount.toString() }));
              }
            } catch (err) {
              // Swallow errors to avoid interrupting other tokens.
            }
          }),
        );

        if (cancelled) break;
      }
    };

    fetchLeaderboardCounts();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedIds]);

  return { holderMap, totalSupplyMap };
};
