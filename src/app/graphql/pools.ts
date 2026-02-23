import { gql } from '@apollo/client';

export const GET_USER_POSITIONS = gql`
  query UserPositions($owner: String!, $limit: Int! = 50) {
    Bundle_by_pk(id: "999") {
      ethPriceUSD
    }
    Position(
      where: { owner: { _eq: $owner }, factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" } }
      limit: $limit
      order_by: { id: desc }
    ) {
      id
      owner
      liquidity
      amountCollectedUSD
      depositedToken0
      depositedToken1
      withdrawnToken0
      withdrawnToken1
      tickLower
      tickUpper
      pool {
        id
        feeTier
        tick
        totalValueLockedUSD
        token0 {
          id
          symbol
          decimals
          derivedETH
        }
        token1 {
          id
          symbol
          decimals
          derivedETH
        }
        # Nested relationship set to lowercase
        poolDayData(limit: 1, order_by: { date: desc }) {
          date
          feesUSD
        }
      }
    }
  }
`;

export const GET_POOLS_WITH_VOLUME = gql`
  query PoolsWithVolume($limit: Int! = 5) {
    Pool(
      limit: $limit
      order_by: { volumeUSD: desc }
      where: { factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" } }
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      poolDayData(limit: 2, order_by: { date: desc }) {
        date
        volumeUSD
        feesUSD
      }
    }
  }
`;

export const GET_TOP_POOLS_BY_TVL = gql`
  query TopPoolsByTVL($limit: Int! = 5) {
    Pool(
      limit: $limit
      order_by: { totalValueLockedUSD: desc }
      where: { factoryAddress: { _eq: "0x881a87925d80fbed9618873d7e2dd34cb9006595" } }
    ) {
      id
      feeTier
      totalValueLockedUSD
      token0 {
        id
        symbol
      }
      token1 {
        id
        symbol
      }
      poolDayData(limit: 2, order_by: { date: desc }) {
        date
        volumeUSD
        feesUSD
      }
    }
  }
`;
