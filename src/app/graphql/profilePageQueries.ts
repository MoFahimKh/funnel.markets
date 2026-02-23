import { gql } from '@apollo/client';

export const GET_TRADER_ACTIVITIES_V3 = gql`
  query GetTraderActivitiesV3(
    $traderAddress: String!
    $fromTimestamp: String!
  ) {
    bundles(first: 1) {
      ethPriceUSD
    }
    tokenTraderActivities(
      where: {
        trader: $traderAddress
        lastTxTimestamp_gte: $fromTimestamp
        token_: { id_not: "0x5555555555555555555555555555555555555555" }
      }
      orderBy: firstTxTimestamp
      orderDirection: asc
    ) {
      id
      holdingDurationSeconds
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgPriceSold
      avgPriceBought
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      buyCount
      token {
        id
        decimals
        name
        derivedETH
      }
    }
  }
`;

export const GET_TRADER_ACTIVITIES_V2 = gql`
  query GetTraderActivitiesV2(
    $trader: Bytes = ""
    $lastTxTimestamp_gte: BigInt = ""
  ) {
    bundles(first: 1) {
      ethPrice
    }
    traderTokenStats_collection(
      where: {
        trader: $trader
        token_: { id_not: "0x5555555555555555555555555555555555555555" }
        lastTxTimestamp_gte: $lastTxTimestamp_gte
      }
      orderBy: firstTxTimestamp
      orderDirection: desc
    ) {
      id
      holdingDuration
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgSellPrice
      avgBuyPrice
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      buyCount
      token {
        id
        decimals
        name
        symbol
        derivedETH
      }
    }
  }
`;

export const GET_RECENT_PNL_V3 = gql`
  query GetRecentPnlV3($traderAddress: Bytes!) {
    bundles(first: 1) {
      ethPriceUSD
    }
    tokenTraderActivities(
      where: {
        trader: $traderAddress
        token_: { id_not: "0x5555555555555555555555555555555555555555" }
      }
      orderBy: lastTxTimestamp
      orderDirection: desc
      first: 100
    ) {
      id
      holdingDurationSeconds
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgPriceSold
      avgPriceBought
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      token {
        id
        decimals
        name
        symbol
        derivedETH
      }
    }
  }
`;

export const GET_RECENT_PNL_V2 = gql`
  query GetRecentPnlV2($trader: Bytes = "") {
    bundles(first: 1) {
      ethPrice
    }
    traderTokenStats_collection(
      where: {
        trader: $trader
        token_: { id_not: "0x5555555555555555555555555555555555555555" }
      }
      orderBy: lastTxTimestamp
      orderDirection: desc
      first: 100
    ) {
      id
      holdingDuration
      boughtUSD
      soldUSD
      boughtTokenAmount
      soldTokenAmount
      avgSellPrice
      avgBuyPrice
      pnlUSD
      pnlPercent
      firstTxTimestamp
      lastTxTimestamp
      token {
        id
        decimals
        name
        symbol
        derivedETH
      }
    }
  }
`;

export const GET_ERC20_BALANCES = gql`
  query GetErc20Balances($account: String!) {
    erc20Balances(where: { account: $account }) {
      value
      valueExact
      contract {
        id
        decimals
        symbol
        name
      }
    }
  }
`;
