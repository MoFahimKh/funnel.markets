'use client';

import { GET_BEST_V3_POOL_FOR_TOKEN_ENVIO, GET_BEST_V3_POOL_FOR_TOKEN_NEW } from '@/app/graphql/queries';
import { envioClient, envoiClient, newClientV3 } from '@/lib/apolloClient';
import { useLazyQuery } from '@apollo/client';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

interface TokenInfo {
  id: string;
  symbol?: string;
  name?: string;
}

interface V3PoolResult {
  id: string;
  feeTier: string;
  totalValueLockedUSD?: string;
  token0: TokenInfo;
  token1: TokenInfo;
}

interface PoolContext {
  isLoading: boolean;
  error: string | null;
  activePoolId: string | null;
  primaryTokenSymbol: string | undefined;
}

export const usePoolContext = (): PoolContext => {
  const [activePoolId, setActivePoolId] = useState<string | null>(null);
  const [primaryTokenSymbol, setPrimaryTokenSymbol] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const params = useParams();
  const searchParams = useSearchParams();
  const spKey = searchParams.toString();

  const id = (params.tokenId as string) || (params.tokenAddress as string) || null;
  const targetTokenId = id ? `999-${id}` : null;
  const [fetchPool] = useLazyQuery<{ Pool: V3PoolResult[] }, { tokenId: string }>(GET_BEST_V3_POOL_FOR_TOKEN_ENVIO, {
    client: envoiClient,
    fetchPolicy: 'network-only',
  });

  useEffect(() => {
    const poolIdFromQuery = searchParams.get('poolId');

    if (!targetTokenId) {
      setIsLoading(false);
      setError('No target token ID provided for the dashboard.');
      return;
    }

    if (poolIdFromQuery) {
      setActivePoolId(poolIdFromQuery);
      setIsLoading(false);
      return;
    }

    const findBestV3Pool = async () => {
      setIsLoading(true);
      setError(null);
      setActivePoolId(null);
      setPrimaryTokenSymbol(undefined);

      try {
        const { data } = await fetchPool({ variables: { tokenId: targetTokenId } });
        const bestPool = data?.Pool[0];

        if (bestPool) {
          setActivePoolId(bestPool.id);

          const primaryToken =
            bestPool.token0.id.toLowerCase() === targetTokenId.toLowerCase() ? bestPool.token0 : bestPool.token1;
          setPrimaryTokenSymbol(primaryToken.symbol);

          if (typeof window !== 'undefined') {
            localStorage.setItem('poolId', bestPool.id);
          }
        } else {
          setError(`No V3 liquidity pool found for token ${targetTokenId}.`);
        }
      } catch (err) {
        console.error('Failed to fetch V3 pool:', err);
        setError('Failed to load pool data. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    findBestV3Pool();
  }, [targetTokenId, spKey, fetchPool]);

  return { isLoading, error, activePoolId, primaryTokenSymbol };
};
