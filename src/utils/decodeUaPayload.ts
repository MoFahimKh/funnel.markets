import { formatUnits } from 'ethers';
import { Hex, decodeAbiParameters } from 'viem';

export function decodeUaPayload(
  uaPayload: Hex,
  decimals?: number,
): { tag: Hex; amount: bigint; amountFormatted?: string } {
  // strip 0x
  const raw = (uaPayload || '0x').slice(2);
  if (raw.length === 0) {
    throw new Error('Empty uaPayload');
  }

  // first 32 bytes (64 hex chars)
  const word1 = raw.slice(0, 64);
  const rest = raw.slice(64);

  // Left-pad the remainder to a full 32-byte word.
  const word2 = rest.padStart(64, '0');

  // Recompose into canonical 0x + 2 words
  const packed = `0x${word1}${word2}` as Hex;

  const [tag, amount] = decodeAbiParameters(
    [
      { type: 'bytes32', name: 'tag' },
      { type: 'uint256', name: 'amount' },
    ],
    packed,
  );

  return {
    tag: tag as Hex,
    amount,
    ...(typeof decimals === 'number'
      ? { amountFormatted: formatUnits(amount, decimals) }
      : {}),
  };
}
