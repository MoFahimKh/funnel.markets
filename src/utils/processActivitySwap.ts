import { formatAddress } from '@/helper/tokenHelper';
import { formatPriceWithSubscript, formatTokenValue } from './formatNumbers';
import { formatDistanceToNowStrict } from 'date-fns';
import { ActivityRow } from '@/components/tokenDetails/tokenCharting/activityTable.component';

export const processSwap = (
  swap: any,
  isUniV2: boolean,
  targetTokenId: string | null,
  primaryIsToken0: boolean,
  token0?: { symbol?: string },
  token1?: { symbol?: string },
): ActivityRow | null => {
  const ts = parseInt(swap.timestamp, 10);
  if (isNaN(ts)) return null;
  const txId = swap.transaction?.id ?? '';

  if (!isUniV2) {
    const isT0 = primaryIsToken0;
    const tokenSym = isT0 ? token0?.symbol ?? '' : token1?.symbol ?? '';

    const amount = isT0 ? swap.amount0 : swap.amount1;
    const amtNum = parseFloat(amount);
    if (isNaN(amtNum)) return null;

    const type = amtNum < 0 ? 'BUY' : 'SELL';
    const absAmt = Math.abs(amtNum);
    const formatted = formatTokenValue(absAmt);
    const tokenAmt = `${formatted ?? '-'} ${tokenSym}`;

    let price = '-';
    if (swap.amountUSD) {
      if (absAmt > 0)
        price =
          formatPriceWithSubscript(
            Math.abs(parseFloat(swap.amountUSD)) / absAmt,
          ) ?? '';
    }

    return {
      id: swap.id,
      fullAddress: swap.origin,
      userAddress: formatAddress(swap.origin, 4),
      tooltipName: '',
      displayName: null,
      txHash: formatAddress(txId, 4),
      txHashRaw: txId.toLowerCase(),
      time: formatDistanceToNowStrict(new Date(ts * 1000), {
        addSuffix: true,
      }),
      originalTimestamp: ts,
      type,
      usdValueRaw: swap.amountUSD ? parseFloat(swap.amountUSD) : 0,
      usdValue: swap.amountUSD
        ? `$${parseFloat(swap.amountUSD).toFixed(2)}`
        : '-',
      tokenAmount: tokenAmt,
      price,
    };
  }

  const isT0 =
    targetTokenId?.toLowerCase() === swap.pair.token0.id.toLowerCase();
  const rawAmount = isT0
    ? Number(swap.amount0In) - Number(swap.amount0Out)
    : Number(swap.amount1In) - Number(swap.amount1Out);
  const tokenSym = isT0 ? swap.pair.token0.symbol : swap.pair.token1.symbol;
  const absAmount = Math.abs(rawAmount);
  const tokenAmt = `${formatTokenValue(absAmount) ?? '-'} ${tokenSym}`;
  let price = '-';
  if (swap.amountUSD && rawAmount !== 0) {
    price =
      formatPriceWithSubscript(
        Math.abs(parseFloat(swap.amountUSD) / rawAmount),
      ) ?? '';
  }
  const userRaw = swap.from || swap.sender || swap.to || '0x0';
  return {
    id: swap.id,
    fullAddress: userRaw,
    userAddress: formatAddress(userRaw, 4),
    tooltipName: '',
    displayName: null,
    txHash: formatAddress(txId, 4),
    txHashRaw: txId.toLowerCase(),
    time: formatDistanceToNowStrict(new Date(ts * 1000), {
      addSuffix: true,
    }),
    originalTimestamp: ts,
    type: rawAmount < 0 ? 'BUY' : 'SELL',
    usdValueRaw: swap.amountUSD ? parseFloat(swap.amountUSD) : 0,
    usdValue: swap.amountUSD
      ? `$${parseFloat(swap.amountUSD).toFixed(2)}`
      : '-',
    tokenAmount: tokenAmt,
    price,
  };
};
