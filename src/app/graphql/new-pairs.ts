import { gql } from '@apollo/client';

export const GET_NEW_PAIRS_V3 = gql`
  query GetNewPairsV3 {
    pools(orderBy: createdAtTimestamp, orderDirection: desc, first: 50) {
      createdAtTimestamp
      token0 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
        derivedETH
      }
      token1 {
        id
        name
        symbol
        decimals
        totalSupply
        totalValueLockedUSD
        derivedETH
      }
      id
      buyCount
      sellCount
      liquidity
      totalValueLockedUSD
      totalValueLockedToken0
      totalValueLockedToken1
    }
    bundles(first: 1) {
      ethPriceUSD
    }
  }
`;

export const GET_TOKEN_HOLDER_COUNT_FOR_CARD = gql`
  query GetTokenHolderCountForCard($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      id
      holderCount
    }
  }
`;

export const GET_POOL_ONE_HOUR_DATA_V3 = gql`
  query GetPoolHourData($id: Bytes) {
    poolHourDatas(
      orderBy: periodStartUnix
      orderDirection: desc
      first: 1
      where: { pool_: { id: $id } }
    ) {
      id
      low
      open
      close
      volumeUSD
      token0Price
      token1Price
      sellCount
      buyCount
    }
  }
`;

export const GET_POOL_ONE_MINUTE_DATA_V3 = gql`
  query MyQuery($id: Bytes) {
    poolOneMinuteDatas(
      orderBy: periodStartUnix
      orderDirection: desc
      first: 1
      where: { pool_: { id: $id } }
    ) {
      id
      low
      open
      close
      volumeUSD
      token0Price
      token1Price
    }
  }
`;

export const GET_POOL_FIVE_MINUTE_DATA_V3 = gql`
  query MyQuery($id: Bytes) {
    poolFiveMinuteDatas(
      orderBy: periodStartUnix
      orderDirection: desc
      first: 1
      where: { pool_: { id: $id } }
    ) {
      id
      low
      open
      close
      volumeUSD
      token0Price
      token1Price
    }
  }
`;
