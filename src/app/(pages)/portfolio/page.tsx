'use client';

import { InfoTables } from '@/components/profile/infoTables/infoTables.component';
import { ProfileHeader } from '@/components/profile/profileHeader.component';
import { ProfileSummary } from '@/components/profile/profileSummary.component';
import { useLazyQuery } from '@apollo/client';
import { usePrivy } from '@privy-io/react-auth';
import React, { useEffect, useMemo, useState } from 'react';
import {
  GET_TRADER_ACTIVITIES_V2,
  GET_TRADER_ACTIVITIES_V3,
} from '@/app/graphql/profilePageQueries';
import { getFromTimestamp } from '@/utils/helperFunctions';
import {
  funnelClient,
  hyperSwapV3ClientNew,
  kittenSwapV3ClientNew,
  newClientV2,
} from '@/lib/apolloClient';

const page = () => {
  const [activeRange, setActiveRange] = useState('15D');
  const { user } = usePrivy();

  const [getUniswapV3Activity, { loading: uniV3Loading, data: uniV3Data }] =
    useLazyQuery(GET_TRADER_ACTIVITIES_V3, {
      client: hyperSwapV3ClientNew,
      fetchPolicy: 'network-only',
    });

  const [getKittenswapActivity, { loading: kittenLoading, data: kittenData }] =
    useLazyQuery(GET_TRADER_ACTIVITIES_V3, {
      client: kittenSwapV3ClientNew,
      fetchPolicy: 'network-only',
    });

  const [getFunActivity, { loading: funLoading, data: funData }] = useLazyQuery(
    GET_TRADER_ACTIVITIES_V3,
    {
      client: funnelClient,
      fetchPolicy: 'network-only',
    },
  );

  const [getUniswapV2Activity, { loading: uniV2Loading, data: uniV2Data }] =
    useLazyQuery(GET_TRADER_ACTIVITIES_V2, {
      client: newClientV2,
      fetchPolicy: 'network-only',
    });

  useEffect(() => {
    localStorage.removeItem('ACTIVE_POOL_SRC');
  }, []);

  useEffect(() => {
    if (user?.wallet?.address) {
      const fromTimestamp =
        activeRange === 'All' ? '0' : getFromTimestamp(activeRange);

      const variables = {
        traderAddress: user.wallet.address.toLowerCase(),
        fromTimestamp,
      };

      getUniswapV3Activity({ variables });
      getKittenswapActivity({ variables });
      getFunActivity({ variables });
      getUniswapV2Activity({
        variables: {
          trader: user.wallet.address.toLowerCase(),
          lastTxTimestamp_gte: fromTimestamp,
        },
      });
    }
  }, [
    user,
    activeRange,
    getUniswapV3Activity,
    getUniswapV2Activity,
    getKittenswapActivity,
    getFunActivity,
  ]);

  const aggregatedActivities = useMemo(() => {
    const uniswapV3Activities = uniV3Data?.tokenTraderActivities ?? [];
    const funActivities = funData?.tokenTraderActivities ?? [];
    const kittenActivities = kittenData?.tokenTraderActivities ?? [];
    const uniswapV2Activities = uniV2Data?.traderTokenStats_collection ?? [];

    const normalizedV2Activities = uniswapV2Activities.map((activity: any) => ({
      ...activity,
      holdingDurationSeconds: Number(activity.holdingDuration || '0'),
      avgPriceSold: Number(activity.avgSellPrice || '0'),
      avgPriceBought: Number(activity.avgBuyPrice || '0'),
    }));

    const ethPriceUSD =
      uniV3Data?.bundles?.[0]?.ethPriceUSD ||
      kittenData?.bundles?.[0]?.ethPriceUSD ||
      funData?.bundles?.[0]?.ethPriceUSD ||
      uniV2Data?.bundles?.[0]?.ethPrice;

    const aggregatedMap = new Map();

    const processActivities = (activities: any) => {
      activities.forEach((activity: any) => {
        const tokenId = activity.token.id;
        if (aggregatedMap.has(tokenId)) {
          const existing = aggregatedMap.get(tokenId);

          existing.boughtUSD = (
            parseFloat(existing.boughtUSD) + parseFloat(activity.boughtUSD)
          ).toString();
          existing.soldUSD = (
            parseFloat(existing.soldUSD) + parseFloat(activity.soldUSD)
          ).toString();
          existing.boughtTokenAmount = (
            parseFloat(existing.boughtTokenAmount) +
            parseFloat(activity.boughtTokenAmount)
          ).toString();
          existing.soldTokenAmount = (
            parseFloat(existing.soldTokenAmount) +
            parseFloat(activity.soldTokenAmount)
          ).toString();
          existing.firstTxTimestamp = Math.min(
            parseInt(existing.firstTxTimestamp),
            parseInt(activity.firstTxTimestamp),
          ).toString();
        } else {
          aggregatedMap.set(tokenId, { ...activity });
        }
      });
    };

    processActivities(uniswapV3Activities);
    processActivities(normalizedV2Activities);
    processActivities(kittenActivities);
    processActivities(funActivities);

    return {
      tokenTraderActivities: Array.from(aggregatedMap.values()),
      ethPriceUSD: ethPriceUSD,
    };
  }, [uniV3Data, kittenData, uniV2Data, funData]);

  const combinedActivities = aggregatedActivities.tokenTraderActivities;
  const combinedEthPriceUSD = aggregatedActivities.ethPriceUSD;
  const combinedLoading = uniV3Loading || kittenLoading || uniV2Loading || funLoading;

  return (
    <div className="overflow-y-auto invisible-scroll">
      <ProfileHeader
        user={user}
        activeRange={activeRange}
        setActiveRange={setActiveRange}
      />
      <ProfileSummary
        activities={combinedActivities}
        activityLoading={combinedLoading}
        walletAddress={user?.wallet?.address}
        ethPriceUSD={combinedEthPriceUSD}
      />
      {/* <WalletInfos /> */}
      <InfoTables user={user} />
    </div>
  );
};

export default page;
