import { decodeUaPayload } from './decodeUaPayload';
import { Hex } from 'viem';

export interface TransactionDetails {
  hash: string;
  srcChain: string;
  dstChain: string;
  timestamp: number;
  token: {
    symbol: string;
    name: string;
  };
  amount: bigint;
  amountFormatted?: string;
  srcEid: string;
  dstEid: string;
}

// In-memory cache to store token prices
const tokenPriceCache = new Map();

async function fetchTokenPriceUSD(symbol: string) {
  if (tokenPriceCache.has(symbol)) {
    return tokenPriceCache.get(symbol);
  }

  const res = await fetch(`/api/tokenUsdPrice?symbol=${symbol}`);
  if (!res.ok) {
    tokenPriceCache.set(symbol, null);
    return null;
  }
  const data = await res.json();
  const price = data.current_price ?? null;
  tokenPriceCache.set(symbol, price);
  return price;
}

export async function fetchInflightTransactions(
  txHash: string,
  decimals = 6,
  tokenMeta = { symbol: 'Tokabu', name: 'The Spirit Of Gambling' },
) {
  try {
    const res = await fetch(`/api/bridge?txHash=${txHash}`);
    if (!res.ok) {
      if (res.status === 404) {
        return [];
      }
      throw new Error(`Failed to fetch: ${res.status}`);
    }

    const json = await res.json();
    const data = json?.[0]?.result?.data;
    if (!data || !data.messages || data.messages.length === 0) {
      return [];
    }

    const message = data.messages[0];
    const { amount } = decodeUaPayload(message.uaPayload as Hex, decimals);
    const symbol = tokenMeta?.symbol;

    const priceUsd = await fetchTokenPriceUSD(symbol);
    let usdValue = null;
    if (priceUsd !== null) {
      usdValue = (Number(amount) / Math.pow(10, decimals)) * priceUsd;
    }
    return [
      {
        hash: data.txHash,
        srcChain: message.srcChainKey,
        dstChain: message.dstChainKey,
        srcEid: String(message.srcChainId),
        dstEid: String(message.dstChainId),
        timestamp: data.timestamp,
        sendTimestamp: data.timestamp * 1000,
        token: tokenMeta,
        amount: Number(amount) / Math.pow(10, decimals),
        usdValue,
      },
    ];
  } catch (err) {
    console.error('Error in fetchInflightTransactions:', err);
    return [];
  }
}
