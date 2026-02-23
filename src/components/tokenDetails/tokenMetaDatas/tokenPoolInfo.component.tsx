'use client';

import { GET_ENVIO_TOKEN_HOLDER_LEADERBOARD } from '@/app/graphql/queries';
import { useTokenDetailsStore } from '@/app/stores/tokenDetailsStore';
import CopyWithFeedback from '@/components/common/navigations/copyWithFeedback.component';
import { formatAddressShort, formatDate } from '@/helper/tokenHelper';
import { envoiClient } from '@/lib/apolloClient';
import { formatTokenValue } from '@/utils/formatNumbers';
import parseEnvioAddress from '@/utils/parseEnvioAddress';
import { useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export const TokenPoolInfo = () => {
  const [isTokenInfoOpen, setIsTokenInfoOpen] = useState(true);
  const toggleTokenInfo = () => setIsTokenInfoOpen(!isTokenInfoOpen);

  const details: any = useTokenDetailsStore((state) => state.details[0]);

  const safeNumber = (value: string | number | null | undefined, fallback = 0): number => {
    if (value === null || value === undefined) return fallback;
    const parsed = typeof value === 'string' ? parseFloat(value) : Number(value ?? fallback);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const { data: holderLeaderboardData } = useQuery(GET_ENVIO_TOKEN_HOLDER_LEADERBOARD, {
    client: envoiClient,
    variables: { tokenId: details?.primaryToken?.id, limit: 1000 },
    skip: !details?.primaryToken?.id,
    fetchPolicy: 'network-only',
  });

  if (!details) {
    return (
      <div className="border-default animate-pulse space-y-2 border-b px-4 py-2">
        <div className="mb-3 flex items-center justify-between text-xs font-medium">
          <div className="h-4 w-1/2 rounded bg-[#2a2a2a]"></div>
        </div>
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-xs font-medium">
            <div className="h-3 w-1/3 rounded bg-[#2a2a2a]"></div>
            <div className="h-3 w-1/4 rounded bg-[#2a2a2a]"></div>
          </div>
        ))}
      </div>
    );
  }

  const {
    primaryToken,
    poolLabel,
    poolLiquidityUSD,
    poolId,
    deployerAddress,
    createdAtTimestamp,
    token0,
    token1,
    token0Decimals,
    token1Decimals,
    hypeValueToken0,
    hypeValueToken1,
    currentLiqToken0Raw,
    valueInPoolToken0USD,
    valueInPoolToken1USD,
    ethPrice,
  } = details;

  const leaderboardActivities = holderLeaderboardData?.TokenTraderActivity ?? [];
  const leaderboardHoldings = leaderboardActivities
    .map((activity: any) => safeNumber(activity.boughtTokenAmount) - safeNumber(activity.soldTokenAmount))
    .filter((net: any) => net > 0);
  const holderCountFromLeaderboard = leaderboardHoldings.length;

  const totalLiqNative = parseFloat(poolLiquidityUSD || '0') / ethPrice;

  return (
    <div className="border-default w-full space-y-2 border-b py-2 pr-3 pl-2">
      <div
        onClick={toggleTokenInfo}
        className="mb-1 flex cursor-pointer items-center justify-between text-xs font-medium">
        <div className="flex w-full items-center justify-between gap-1 pr-1">
          <div className="flex items-center gap-2">
            <p className="text-sm text-white">{`${primaryToken?.symbol || 'Token'} Pool Info`}</p>
            {poolLabel && (
              <span className="rounded-full bg-[#022D9299] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-white uppercase">
                {poolLabel}
              </span>
            )}
          </div>
          {isTokenInfoOpen ? (
            <ChevronDown
              size={15}
              color="white"
              className="rotate-180"
            />
          ) : (
            <ChevronDown
              size={15}
              color="white"
            />
          )}
        </div>
      </div>
      <AnimatePresence>
        {isTokenInfoOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              duration: 0.3,
              ease: 'easeInOut',
              opacity: { duration: 0.2 },
            }}
            className="mt-3 space-y-1.5 overflow-hidden pb-2">
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Total Liquidity</p>
              <p className="flex items-center gap-2">
                {formatTokenValue(poolLiquidityUSD)}
                {totalLiqNative > 0 && (
                  <span className="text-muted text-xs">({formatTokenValue(totalLiqNative, 'N/A')} HYPE)</span>
                )}
              </p>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">{token0.symbol} Liquidity</p>
              <div className="flex items-center gap-2">
                <p className="text-white">{valueInPoolToken0USD}</p>
                <span className="text-muted text-xs">({hypeValueToken0} HYPE)</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">{token1.symbol} Liquidity</p>
              <div className="flex items-center gap-2">
                <p className="text-white">{valueInPoolToken1USD}</p>
                <span className="text-muted text-xs">({hypeValueToken1} HYPE)</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Holders</p>
              <p className="flex items-center gap-2">{holderCountFromLeaderboard}</p>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Pair</p>
              <div className="flex items-center gap-2">
                {formatAddressShort(parseEnvioAddress(poolId))}
                <CopyWithFeedback
                  textToCopy={poolId || ''}
                  showMessage={false}
                  className="icon text-muted transition-colors duration-200 hover:text-white"
                  size={13}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Token</p>
              <div className="flex items-center gap-2">
                {details.primaryToken ? formatAddressShort(parseEnvioAddress(primaryToken.id)) : 'N/A'}
                <CopyWithFeedback
                  textToCopy={primaryToken.id || ''}
                  showMessage={false}
                  className="icon text-muted transition-colors duration-200 hover:text-white"
                  size={13}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Token Creator</p>
              <div className="flex items-center gap-2">
                {deployerAddress ? formatAddressShort(parseEnvioAddress(deployerAddress)) : 'N/A'}
                {deployerAddress && (
                  <CopyWithFeedback
                    textToCopy={deployerAddress || ''}
                    showMessage={false}
                    className="icon text-muted transition-colors duration-200 hover:text-white"
                    size={13}
                  />
                )}
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-medium">
              <p className="text-muted">Pool Created</p>
              <p className="flex items-center gap-2">{formatDate(createdAtTimestamp) || 'N/A'}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
