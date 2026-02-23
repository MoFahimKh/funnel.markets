import { gql } from '@apollo/client';

export const GET_OFT_TRANSACTIONS = gql`
  query GetOFTTransactions(
    $first: Int = 15
    $skip: Int = 0
    $where: OFTEvent_filter
    $orderBy: OFTEvent_orderBy = timestamp
    $orderDirection: OrderDirection = desc
  ) {
    oftevents(
      first: $first
      skip: $skip
      orderBy: $orderBy
      orderDirection: $orderDirection
      where: $where
    ) {
      id
      srcEid
      dstEid
      fromAddress
      toAddress
      amountSentUSD
      amountSentLD
      amountReceivedUSD
      amountReceivedLD
      timestamp
      token {
        symbol
        name
        id
      }
      transaction {
        id
      }
    }
  }
`;
