'use client';
import {
  PresetHeader,
  PanelSettings,
  TokenCard,
  TokenCardProps,
} from '@/components/home';
import { Settings2 } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { useQuery, useLazyQuery } from '@apollo/client';
import {
  GET_HOMEPAGE_TOP_TOKENS_V3,
  GET_TOKEN_HOLDER_COUNT_FOR_CARD,
} from '@/app/graphql/queries';
import { uniswapV3Client, erc20Client } from '@/lib/apolloClient';
import { TokenCardSkeletonList } from '@/components/common/loadingSkeletons/tokenCardSkeleton.component';

const formatAddressShort = (address: string | undefined, chars = 4): string => {
  if (!address) return 'N/A';
  if (address.length <= chars * 2 + 3) return address;
  return `${address.substring(0, chars)}...${address.substring(
    address.length - chars,
  )}`;
};

// Helper for formatting numbers with K, M, B (can be moved to utils)
const formatDisplayValue = (
  num: number | undefined,
  precision: number = 2,
  isCurrency: boolean = true,
  abbreviate: boolean = true, // Default to abbreviate for homepage
  defaultIfNaN: string = isCurrency ? '$0' : '0',
): string => {
  if (num === undefined || num === null || isNaN(num)) {
    return defaultIfNaN;
  }
  let value = num;
  let suffix = '';
  if (abbreviate) {
    if (Math.abs(num) >= 1_000_000_000) {
      value = num / 1_000_000_000;
      suffix = 'B';
    } else if (Math.abs(num) >= 1_000_000) {
      value = num / 1_000_000;
      suffix = 'M';
    } else if (Math.abs(num) >= 1_000) {
      value = num / 1_000;
      suffix = 'K';
    }
  }
  const displayPrecision =
    abbreviate && suffix ? (value < 10 ? 1 : 0) : precision;
  const numString = value.toLocaleString(undefined, {
    minimumFractionDigits: displayPrecision,
    maximumFractionDigits: displayPrecision,
  });
  return (isCurrency ? '$' : '') + numString + suffix;
};

const formatBigIntStrToNumber = (
  valueStr: string | undefined,
  decimals: number | undefined,
): number => {
  if (!valueStr || decimals === undefined || valueStr === '0') return 0;
  try {
    const val = BigInt(valueStr);
    if (val === BigInt(0)) return 0;
    const divisor = BigInt(10) ** BigInt(decimals);
    if (divisor === BigInt(0)) return 0;
    const scaleFactorLog = 18;
    const scaleFactor = BigInt(10) ** BigInt(scaleFactorLog);
    return Number((val * scaleFactor) / divisor) / Number(scaleFactor);
  } catch {
    return 0;
  }
};

interface HomepageTokenData {
  // Structure from GET_HOMEPAGE_TOP_TOKENS_V3
  id: string;
  name?: string;
  symbol?: string;
  decimals?: string;
  totalSupply?: string;
  imageUrl?: string;
  derivedETH?: string;
  volumeUSD?: string; // Overall token volume
  holderCount?: string; // If available on Token entity
  tokenHourData: Array<{
    id: string;
    close?: string;
    open?: string;
    volumeUSD?: string;
    txCount?: string;
    buyCount?: string;
    sellCount?: string;
  }>;
}
interface HomepageBundleData {
  ethPriceUSD?: string;
}
interface HomepageQueryData {
  tokens: HomepageTokenData[];
  bundles: HomepageBundleData[];
}
interface HomepageQueryVars {
  count: number;
}

interface HolderCountData {
  erc20Contract?: { id: string; holderCount?: string };
}
interface HolderCountVars {
  tokenId: string;
}

const Page = () => {
  const [openSettings, setOpenSettings] = useState<string | null>(null);
  const [topTokensData, setTopTokensData] = useState<TokenCardProps[]>([]);
  const unwantedTokenId = '0x5555555555555555555555555555555555555555';

  const { data, loading, error } = useQuery<
    HomepageQueryData,
    HomepageQueryVars
  >(
    GET_HOMEPAGE_TOP_TOKENS_V3, // Using V3 for "Top Tokens"
    {
      client: uniswapV3Client,
      variables: { count: 15 },
    },
  );

  const [getHolderCount, { loading: holderCountLoading }] = useLazyQuery<
    HolderCountData,
    HolderCountVars
  >(GET_TOKEN_HOLDER_COUNT_FOR_CARD, { client: erc20Client });

  useEffect(() => {
    if (data?.tokens && data.bundles?.[0]) {
      const ethPrice = parseFloat(data.bundles[0].ethPriceUSD || '0');

      const processTokens = async () => {
        const filteredApiTokens = data.tokens.filter(
          (token) => token.id.toLowerCase() !== unwantedTokenId.toLowerCase(),
        );
        const transformed: TokenCardProps[] = await Promise.all(
          filteredApiTokens.map(async (token) => {
            const decimals = parseInt(token.decimals || '18');
            const totalSupplyNum = formatBigIntStrToNumber(
              token.totalSupply,
              decimals,
            );

            const latestHourData = token.tokenHourData?.[0];
            let currentPriceUSD = 0;
            if (latestHourData?.close) {
              currentPriceUSD = parseFloat(latestHourData.close);
            } else if (token.derivedETH && ethPrice > 0) {
              currentPriceUSD = parseFloat(token.derivedETH) * ethPrice;
            }

            let marketCap = 0;
            if (totalSupplyNum > 0 && currentPriceUSD > 0) {
              marketCap = totalSupplyNum * currentPriceUSD;
            }

            let holderCountStr = token.holderCount
              ? parseInt(token.holderCount).toLocaleString()
              : 'N/A';
            if (!token.holderCount && token.id) {
              // If holderCount not on token entity, fetch it
              try {
                const { data: hcData } = await getHolderCount({
                  variables: { tokenId: token.id },
                });
                if (hcData?.erc20Contract?.holderCount) {
                  holderCountStr = parseInt(
                    hcData.erc20Contract.holderCount,
                  ).toLocaleString();
                }
              } catch (e) {
                /* console.error("Error fetching holder count for", token.id, e) */
              }
            }

            const buyCount = Number(latestHourData?.buyCount || '0');
            const sellCount = Number(latestHourData?.sellCount || '0');

            return {
              id: token.id,
              name: token.name || token.symbol || 'Unknown',
              symbol: token.symbol || 'N/A',
              logoUrl: token.imageUrl ?? null,
              currentPriceUSDString: formatDisplayValue(
                currentPriceUSD,
                currentPriceUSD < 1 ? 4 : 2,
                true,
                false,
              ),
              marketCapString: formatDisplayValue(marketCap, 2, true, true),
              holderCountString: holderCountStr,
              txCountLastPeriodString: latestHourData?.txCount
                ? parseInt(latestHourData.txCount).toLocaleString()
                : 'N/A',
              buySellRatio: { buy: buyCount, sell: sellCount },
              volumeLastPeriodString: formatDisplayValue(
                parseFloat(latestHourData?.volumeUSD || '0'),
                0,
                true,
              ),
              tokenAddressFull: token.id,
              addressShort: formatAddressShort(token.id, 5),
              ageString: 'N/A',
              circularProgressValue: Math.floor(Math.random() * 30) + 30, // Random between 30-60
              customStat1: `${(Math.random() * 5).toFixed(1)}%`,
              customStat2: `${(Math.random() * 3).toFixed(1)}%`,
              customStat3: `${(Math.random() * 2).toFixed(1)}%`,
              customStat4: `${Math.floor(Math.random() * 3) + 1}`,
            };
          }),
        );
        setTopTokensData(transformed);
      };
      processTokens();
    }
  }, [data, getHolderCount]);

  const handleSettingsClick = (section: string) => {
    setOpenSettings(openSettings === section ? null : section);
  };

  // Static data for other panels for now
  const bondedTokenData = Array.from({ length: 0 }, (_, i) => ({
    id: `bonded-${i}`,
  }));
  const inProgressTokenData = Array.from({ length: 0 }, (_, i) => ({
    id: `progress-${i}`,
  }));

  return (
    <div className="text-white">
      <PresetHeader key="Liqd Launch" />
      <div className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 h-[82.5vh] ">
          {/* TOP TOKENS Panel */}
          <div className="relative flex flex-col overflow-hidden h-full">
            <div className="bg-[#17181b5e] px-5 py-3 border-b border-r border-default flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/icons/home/trending.svg"
                  alt="Top Tokens"
                  className="w-4 h-4 object-contain "
                />
                <h2 className="tracking-wider text-xs font-semibold">
                  TOP TOKENS
                </h2>
              </div>
              <Settings2
                size={18}
                className={`cursor-pointer transition-all duration-300 ${
                  openSettings === 'TOP TOKENS'
                    ? 'opacity-100 green rotate-90'
                    : 'opacity-60 hover:opacity-100'
                }`}
                onClick={() => handleSettingsClick('TOP TOKENS')}
              />
            </div>
            {openSettings === 'TOP TOKENS' && (
              <PanelSettings
                section="TOP TOKENS"
                onClose={() => setOpenSettings(null)}
              />
            )}
            <div className="overflow-y-auto flex-grow border-r border-default">
              {loading && topTokensData.length === 0 && (
                <TokenCardSkeletonList count={10} />
              )}
              {error && (
                <div className="p-4 text-center text-red-500">
                  Error loading tokens: {error.message}
                </div>
              )}

              {topTokensData.map((token) => (
                <TokenCard key={token.id} {...token} />
              ))}
            </div>
          </div>

          {/* BONDED Panel */}
          <div className="relative flex flex-col overflow-hidden h-full">
            <div className="bg-[#17181b5e] px-5 py-3 border-b border-r border-default flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/icons/home/bonded.svg"
                  alt="Bonded"
                  className="w-4 h-4 object-contain "
                />
                <h2 className="tracking-wider text-xs font-semibold">BONDED</h2>
              </div>
              <Settings2
                size={18}
                className={`cursor-pointer transition-all duration-300 ${
                  openSettings === 'BONDED'
                    ? 'opacity-100 green rotate-90'
                    : 'opacity-60 hover:opacity-100'
                }`}
                onClick={() => handleSettingsClick('BONDED')}
              />
            </div>
            {openSettings === 'BONDED' && (
              <PanelSettings
                section="BONDED"
                onClose={() => setOpenSettings(null)}
              />
            )}
            <div className="overflow-y-auto flex-grow border-r border-default">
              {bondedTokenData.map((token, i) => (
                <TokenCard
                  key={token.id}
                  id={token.id}
                  name={`BOND ${i + 1}`}
                  symbol={`BND${i + 1}`}
                  logoUrl={null}
                  currentPriceUSDString={formatDisplayValue(
                    Math.random() * 5,
                    2,
                    true,
                    false,
                  )}
                  marketCapString={formatDisplayValue(
                    Math.random() * 1000000,
                    0,
                    true,
                    true,
                  )}
                  holderCountString={(
                    Math.floor(Math.random() * 100) + 10
                  ).toString()}
                  txCountLastPeriodString={(
                    Math.floor(Math.random() * 20) + 1
                  ).toString()}
                  buySellRatio={{
                    buy: Math.floor(Math.random() * 100),
                    sell: Math.floor(Math.random() * 100),
                  }}
                  volumeLastPeriodString={formatDisplayValue(
                    Math.random() * 5000,
                    0,
                    true,
                  )}
                  addressShort={formatAddressShort(`0x bonded${i}`)}
                  tokenAddressFull={`0x bonded${i} fulladdress`}
                />
              ))}
            </div>
          </div>

          {/* IN PROGRESS Panel */}
          <div className="relative flex flex-col overflow-hidden h-full">
            <div className="bg-[#17181b5e] px-5 py-3 border-b border-default flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/icons/home/inprogress.svg"
                  alt="In Progress"
                  className="w-4 h-4 object-contain "
                />
                <h2 className="tracking-wider text-xs font-semibold">
                  IN PROGRESS
                </h2>
              </div>
              <Settings2
                size={18}
                className={`cursor-pointer transition-all duration-300 ${
                  openSettings === 'IN PROGRESS'
                    ? 'opacity-100 green rotate-90'
                    : 'opacity-60 hover:opacity-100'
                }`}
                onClick={() => handleSettingsClick('IN PROGRESS')}
              />
            </div>
            {openSettings === 'IN PROGRESS' && (
              <PanelSettings
                section="IN PROGRESS"
                onClose={() => setOpenSettings(null)}
              />
            )}
            <div className="overflow-y-auto flex-grow">
              {inProgressTokenData.map(
                (
                  token,
                  i, // Using placeholder data
                ) => (
                  <TokenCard
                    key={token.id}
                    id={token.id}
                    name={`PROG ${i + 1}`}
                    symbol={`PRG${i + 1}`}
                    logoUrl={null}
                    currentPriceUSDString={formatDisplayValue(
                      Math.random() * 2,
                      2,
                      true,
                      false,
                    )}
                    marketCapString={formatDisplayValue(
                      Math.random() * 500000,
                      0,
                      true,
                      true,
                    )}
                    holderCountString={(
                      Math.floor(Math.random() * 50) + 5
                    ).toString()}
                    txCountLastPeriodString={(
                      Math.floor(Math.random() * 10) + 1
                    ).toString()}
                    buySellRatio={{
                      buy: Math.floor(Math.random() * 100),
                      sell: Math.floor(Math.random() * 100),
                    }}
                    volumeLastPeriodString={formatDisplayValue(
                      Math.random() * 2000,
                      0,
                      true,
                    )}
                    addressShort={formatAddressShort(`0x progress${i}`)}
                    tokenAddressFull={`0x progress${i} fulladdress`}
                  />
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Page;
