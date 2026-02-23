'use client';

import { GET_ERC20_TOKEN_DEPLOYER, GET_V3_POOL_DETAILS } from '@/app/graphql/queries';
import { TableEmptyState } from '@/components/common/tableEmptyState.component';
import { envoiClient, erc20Client } from '@/lib/apolloClient';
import { ApolloClient, DocumentNode, NormalizedCacheObject, useLazyQuery } from '@apollo/client';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { ActivityTable } from './activityTable.component';
import { BubbleMapsModal } from './BubbleMapsModal.component';
import { DevTokenTable } from './devTokensTable.component';
import { HoldersTable } from './holdersTable.component';
import { LiquidityTable } from './liquidityTable.component';
import { PositionsTable } from './positionTable.component';
import { TradersTable } from './tradersTable.component';

interface TradeInfoProps {
  poolId: string;
  poolType: 'v2' | 'v3';
  primaryTokenSymbolRef?: string;
}

interface TokenDetailSimple {
  id: string;
  symbol?: string;
}
interface V3PoolDetailForToken {
  id: string;
  token0: TokenDetailSimple;
  token1: TokenDetailSimple;
}
interface V2PairDetailForToken {
  id: string;
  token0: TokenDetailSimple;
  token1: TokenDetailSimple;
}
interface V3PoolQueryData {
  Pool: V3PoolDetailForToken[];
}
interface V2PairQueryData {
  pairs: V2PairDetailForToken[];
}
interface PoolDetailVars {
  poolId?: string;
  pairId?: string;
}

interface TokenDeployer {
  id: string;
  deployer?: { id: string };
}
interface TokenDeployerQueryData {
  erc20Contract?: TokenDeployer;
} // Adjust erc20Contract if entity name differs
interface TokenDeployerQueryVars {
  tokenId: string;
}

type DeployerStatus = 'idle' | 'loading' | 'found' | 'not_found' | 'error';

export const TradeInfo: React.FC<TradeInfoProps> = ({ poolId, poolType, primaryTokenSymbolRef }) => {
  const [selectedFilter, setSelectedFilter] = useState('Activity');
  const [isBubbleMapsOpen, setIsBubbleMapsOpen] = useState(false);
  const params = useParams();

  const [deployerAddress, setDeployerAddress] = useState<string | null>(null);
  const [deployerStatus, setDeployerStatus] = useState<DeployerStatus>('loading');

  const targetTokenId = (params.tokenId as string) || (params.tokenAddress as string) || null;

  const TABLE_COMPONENTS: Record<string, React.FC<any>> = {
    Activity: ActivityTable,
    Positions: PositionsTable,
    Liquidity: LiquidityTable,
    'Top Traders': TradersTable,
    Holders: HoldersTable,
    // Following: FollowingTable,
    // 'Dev Token': DevTokenTable,
  };

  const TableComponent =
    TABLE_COMPONENTS[selectedFilter] || (() => <div className="text-muted p-4 text-center">Component not found</div>);

  const poolDetailQueryDoc: DocumentNode = GET_V3_POOL_DETAILS;
  const poolDetailClient: ApolloClient<NormalizedCacheObject> = envoiClient;

  const [fetchPoolDetails] = useLazyQuery<V3PoolQueryData | V2PairQueryData, PoolDetailVars>(poolDetailQueryDoc, {
    client: poolDetailClient,
  });

  const [fetchTokenDeployer] = useLazyQuery<TokenDeployerQueryData, TokenDeployerQueryVars>(GET_ERC20_TOKEN_DEPLOYER, {
    client: erc20Client,
  });

  useEffect(() => {
    if (selectedFilter !== 'Dev Token') return;

    const getDeployerAddress = async () => {
      setDeployerStatus('loading');
      setDeployerAddress(null);

      try {
        // Prefer the route token id if present
        const routeTokenId = (params.tokenId as string) || (params.tokenAddress as string) || null;

        let tokenIdToLookup: string | null = routeTokenId ?? null;

        // Fallback: derive token from pool (only if route token is unknown)
        if (!tokenIdToLookup && poolId) {
          const poolVars = poolType === 'v3' ? { poolId } : { pairId: poolId };
          const { data: poolData } = await fetchPoolDetails({
            variables: poolVars,
          });

          let token0: TokenDetailSimple | undefined;
          let token1: TokenDetailSimple | undefined;

          if (
            poolType === 'v3' &&
            'pools' in (poolData || {}) &&
            //@ts-expect-error : no check
            poolData?.pools?.length
          ) {
            //@ts-expect-error : no check
            token0 = poolData!.pools[0].token0;
            //@ts-expect-error : no check
            token1 = poolData!.pools[0].token1;
          } else if (
            poolType === 'v2' &&
            'pairs' in (poolData || {}) &&
            //@ts-expect-error : no check
            poolData?.pairs?.length
          ) {
            //@ts-expect-error : no check
            token0 = poolData!.pairs[0].token0;
            //@ts-expect-error : no check
            token1 = poolData!.pairs[0].token1;
          }

          // If a primary symbol is specified, use that side; else default to token0
          if (primaryTokenSymbolRef && token0?.symbol === primaryTokenSymbolRef) {
            tokenIdToLookup = token0.id;
          } else if (primaryTokenSymbolRef && token1?.symbol === primaryTokenSymbolRef) {
            tokenIdToLookup = token1.id;
          } else {
            tokenIdToLookup = token0?.id ?? token1?.id ?? null;
          }
        }

        if (!tokenIdToLookup) {
          setDeployerStatus('not_found');
          return;
        }

        // Normalize token id (subgraphs are case-insensitive but we keep lower for consistency)
        const normalizedTokenId = tokenIdToLookup.toLowerCase();
        const erc20TokenId = normalizedTokenId.includes('-') ? normalizedTokenId.split('-').pop()! : normalizedTokenId;

        const { data: deployerData } = await fetchTokenDeployer({
          variables: { tokenId: erc20TokenId },
          fetchPolicy: 'network-only',
        });

        const found = deployerData?.erc20Contract?.deployer?.id;
        if (found) {
          setDeployerAddress(found.toLowerCase());
          setDeployerStatus('found');
        } else {
          setDeployerStatus('not_found');
        }
      } catch (e) {
        console.error('Error fetching deployer:', e);
        setDeployerStatus('error');
      }
    };

    getDeployerAddress();
  }, [
    selectedFilter,
    params.tokenId,
    params.tokenAddress,
    poolId,
    poolType,
    primaryTokenSymbolRef,
    fetchPoolDetails,
    fetchTokenDeployer,
  ]);

  const renderTableContent = () => {
    if (selectedFilter === 'Dev Token') {
      if (deployerStatus === 'loading') {
        return <TableEmptyState message="Loading deployer data..." />;
      }

      if (deployerStatus === 'error') {
        return <TableEmptyState message="Failed to load deployer info. Please retry." />;
      }

      if (deployerStatus === 'not_found' || !deployerAddress) {
        return <TableEmptyState message="No deployer found for this token." />;
      }

      return <DevTokenTable deployerAddress={deployerAddress} />;
    }

    if (selectedFilter === 'Holders') {
      if (!targetTokenId) {
        return <TableEmptyState message="No token selected for holders table." />;
      }
      return (
        <HoldersTable
          tokenId={targetTokenId}
          poolType={poolType}
        />
      );
    }

    return (
      <TableComponent
        poolId={poolId}
        poolType={poolType}
        primaryTokenSymbolRef={primaryTokenSymbolRef}
      />
    );
  };

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="border-default invisible-scroll flex shrink-0 items-center justify-between overflow-x-auto border-b px-4 py-1">
          <div className="flex flex-shrink-0 items-center gap-2">
            {Object.keys(TABLE_COMPONENTS).map((item) => (
              <button
                key={item}
                onClick={() => setSelectedFilter(item)}
                className={twMerge(
                  'rounded-default flex-shrink-0 border-none px-3 py-2 text-xs font-semibold uppercase transition-all duration-200 outline-none',
                  selectedFilter === item ? 'bg-[#022D9299] text-white' : 'text-muted',
                )}>
                {item}
              </button>
            ))}
          </div>
          {/* <button
            onClick={() => setIsBubbleMapsOpen(true)}
            className="flex items-center justify-center gap-2 ml-4 flex-shrink-0 hover:opacity-80 transition-opacity"
          >
            <img
              src="/assets/icons/tokenDetails/bubble_chart.svg"
              alt="bubble"
              className="w-3 h-3 object-contain"
            />
            <p className="uppercase text-xs font-medium text-muted">
              Bubble map
            </p>
          </button> */}
        </div>

        <div className="min-h-0 flex-1">{renderTableContent()}</div>
      </div>

      <BubbleMapsModal
        isOpen={isBubbleMapsOpen}
        onClose={() => setIsBubbleMapsOpen(false)}
        tokenId={targetTokenId}
      />
    </>
  );
};
