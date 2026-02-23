import { SwapPageConstants } from '@/constants/swapPage';
import { ethers } from 'ethers';

const STALE_PENDING_MS = 5 * 60 * 1000; // 5 minutes

export async function fastGas(provider: ethers.Provider) {
  try {
    const hist = await (provider as any).send('eth_feeHistory', [5, 'latest', [5, 25, 50, 75, 95]]);
    const base = BigInt(hist.baseFeePerGas.at(-1) ?? '0x0');
    const prio = BigInt(hist.reward?.at(-1)?.at(-1) ?? '0x1');
    const maxPriorityFeePerGas = prio * BigInt(2); // 2x recent 95p
    const maxFeePerGas = (base * BigInt(13)) / BigInt(10) + maxPriorityFeePerGas; // base*1.3 + tip
    return { maxFeePerGas, maxPriorityFeePerGas };
  } catch {
    const fd = await provider.getFeeData();
    const mp = (fd.maxPriorityFeePerGas ?? BigInt(1)) * BigInt(2);
    const mf = ((fd.maxFeePerGas ?? fd.gasPrice ?? BigInt(0)) * BigInt(12)) / BigInt(10);
    return { maxFeePerGas: mf, maxPriorityFeePerGas: mp };
  }
}

export async function approveWithFallback(signer: ethers.Signer, token: string, spender: string, need: bigint) {
  if (need <= BigInt(0)) return;

  const erc = new ethers.Contract(token, SwapPageConstants.ERC20_MIN, signer);
  const owner = await signer.getAddress();
  const cur: bigint = await erc.allowance(owner, spender);
  if (cur >= need) return;

  const gas = await fastGas(signer.provider!);
  const MAX = ethers.MaxUint256;

  const tryApprove = async (amt: bigint) => {
    const tx = await erc.approve(spender, amt, { ...gas });
    await tx.wait(1);
  };

  try {
    await tryApprove(MAX);
  } catch {
    await tryApprove(BigInt(0));
    await tryApprove(MAX);
  }
}

export function formatDisplayAmountFromWei(wei: bigint, decimals: number, places?: number) {
  const full = ethers.formatUnits(wei, decimals);
  if (places === undefined) return full;
  const [i, f = ''] = full.split('.');
  if (places <= 0) return i;
  const trimmed = f.slice(0, places);
  return trimmed ? `${i}.${trimmed}` : i;
}

export function updateLocalSwaps(tx: any, status: 'PENDING' | 'FAILED' | 'FULFILLED') {
  const key = 'swap_transactions';
  const raw = localStorage.getItem(key);
  let txs: any[] = [];

  try {
    const parsed = raw ? JSON.parse(raw) : [];
    txs = Array.isArray(parsed) ? parsed : [];
  } catch {
    txs = [];
  }

  if (status === 'PENDING') {
    const tsCandidate = Number(tx?.timestamp);
    const timestamp = Number.isFinite(tsCandidate) ? tsCandidate : Date.now();
    const idx = txs.findIndex((t: any) => t.hash === tx.hash);
    if (idx === -1) {
      txs.push({ ...tx, status, timestamp });
    } else {
      txs[idx] = {
        ...txs[idx],
        ...tx,
        status,
        timestamp,
      };
    }
  } else if (status === 'FAILED') {
    txs = txs.map((t: any) => (t.hash === tx.hash ? { ...t, ...tx, status } : t));
  } else if (status === 'FULFILLED') {
    txs = txs.filter((t: any) => t.hash !== tx.hash);
  }
  const now = Date.now();
  txs = txs.filter((t: any) => {
    if (t?.status !== 'PENDING') return true;
    const ts = Number(t?.timestamp);
    if (!Number.isFinite(ts)) return false;
    return now - ts <= STALE_PENDING_MS;
  });
  localStorage.setItem(key, JSON.stringify(txs));
  window.dispatchEvent(new Event('storage'));
}

export function limbsToBigInt(a?: number[]) {
  if (!a || !a.length) return BigInt(0);
  const BASE = BigInt(1_000_000_000);
  return a.reduce((acc, v, i) => acc + BigInt(v) * BASE ** BigInt(i), BigInt(0));
}

export function currencyAmountToWei(obj: any, decimals: number): bigint {
  if (!obj) return BigInt(0);
  const n = limbsToBigInt(obj.numerator);
  const d = limbsToBigInt(obj.denominator) || BigInt(1);
  const s = limbsToBigInt(obj.decimalScale) || BigInt(1);
  return (n * BigInt(10) ** BigInt(decimals)) / (d * s);
}

export function currencyAmountToFloat(obj: any, decimals: number): number {
  const wei = currencyAmountToWei(obj, decimals);
  return Number(ethers.formatUnits(wei, decimals));
}

export const parseCurrencyAmountToWei = (obj: any) => {
  if (!obj) return null;
  const n = limbsToBigInt(obj.numerator);
  const d = limbsToBigInt(obj.denominator) || BigInt(1);
  return n / d;
};

export function isRateLimitError(e: any) {
  try {
    const msg = JSON.stringify(e);
    if (/rate limited/i.test(msg)) return true;
    if (e?.code === 'UNKNOWN_ERROR' && e?.error?.data?.code === -32005) return true;
    if (e?.code === -32603 && e?.data?.code === -32005) return true;
  } catch {}
  return false;
}

export async function safeWait(tx: ethers.TransactionResponse) {
  try {
    return await tx.wait();
  } catch (e: any) {
    if (isRateLimitError(e)) {
      console.warn('[SWAP][wait] non-fatal rate limit while waiting; leaving tx pending', e);
      return null;
    }
    throw e;
  }
}

export const parseUSDLike = (obj: any) => {
  if (!obj) return null;
  const n = limbsToBigInt(obj.numerator);
  const d = limbsToBigInt(obj.denominator) || BigInt(1);
  const scale = limbsToBigInt(obj.decimalScale) || BigInt(1);
  return Number(n) / Number(d * scale);
};

export function getLocalSwaps() {
  const key = 'swap_transactions';
  return JSON.parse(localStorage.getItem(key) || '[]');
}

export const bi = (x: unknown) => (typeof x === 'bigint' ? x.toString() : x);
