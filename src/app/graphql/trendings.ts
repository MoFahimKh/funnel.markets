import { gql } from '@apollo/client';

export const GET_BUBBLEMAPS_TOKEN_AUDIT_INFO = gql`
  query GetBubbleMapsTokenAuditInfo($tokenId: ID!) {
    erc20Contract(id: $tokenId) {
      id
      deployer {
        id
      }
      totalSupply {
        valueExact
      }
      totalMintedExact
      totalBurnedExact
      balances(
        first: 11
        orderBy: value
        orderDirection: desc
        where: {
          value_gt: "0"
          account_not: null
          account_: { id_not_contains: "0x20" }
        }
      ) {
        id
        account {
          id
        }
        value
        valueExact
      }
    }
  }
`;

export const GET_DEPLOYER_BALANCE = gql`
  query GetDeployerBalance($deployerAddress: ID!) {
    erc20Balances(where: { account_: { id: $deployerAddress } }) {
      valueExact
      contract {
        id
      }
    }
  }
`;
