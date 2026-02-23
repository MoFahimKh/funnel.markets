// src/lib/umiChunk.ts
import { Connection, PublicKey, Commitment } from '@solana/web3.js';
import type { Umi, PublicKey as UmiPublicKey } from '@metaplex-foundation/umi';

/** Chunk Umi.rpc.getAccounts to respect QN <= 5 limit (Umi 1.2.x shape) */
export function patchUmiGetAccounts(umi: Umi, max = 5): Umi {
  const rpc = (umi as any)?.rpc;
  if (!rpc || typeof rpc.getAccounts !== 'function') return umi;

  const rawGetAccounts = rpc.getAccounts.bind(rpc);

  rpc.getAccounts = async (pubkeys: UmiPublicKey[]) => {
    const MAX = max;
    if (!Array.isArray(pubkeys) || pubkeys.length <= MAX) {
      return rawGetAccounts(pubkeys);
    }
    const out: any[] = new Array(pubkeys.length);
    for (let i = 0; i < pubkeys.length; i += MAX) {
      const chunk = pubkeys.slice(i, i + MAX);
      const part = await rawGetAccounts(chunk);
      for (let j = 0; j < part.length; j++) out[i + j] = part[j];
    }
    return out;
  };

  return umi;
}

/** Chunk web3 getMultipleAccounts* to respect QN <= 5 limit */
export function patchWeb3MultipleAccounts(connection: Connection, max = 5) {
  const rawCtx = connection.getMultipleAccountsInfoAndContext.bind(connection);
  const rawSimple = connection.getMultipleAccountsInfo.bind(connection);

  (connection as any).getMultipleAccountsInfoAndContext = async (
    publicKeys: PublicKey[],
    commitmentOrConfig?: any,
  ) => {
    const MAX = max;
    if (!Array.isArray(publicKeys) || publicKeys.length <= MAX) {
      return rawCtx(publicKeys, commitmentOrConfig);
    }
    let mergedContextSlot = 0;
    const mergedValue: any[] = new Array(publicKeys.length);
    for (let i = 0; i < publicKeys.length; i += MAX) {
      const chunk = publicKeys.slice(i, i + MAX);
      const res = await rawCtx(chunk, commitmentOrConfig);
      mergedContextSlot = Math.max(mergedContextSlot, res.context.slot);
      for (let j = 0; j < res.value.length; j++) mergedValue[i + j] = res.value[j];
    }
    return { context: { slot: mergedContextSlot }, value: mergedValue };
  };

  (connection as any).getMultipleAccountsInfo = async (
    publicKeys: PublicKey[],
    commitment?: Commitment,
  ) => {
    const MAX = max;
    if (!Array.isArray(publicKeys) || publicKeys.length <= MAX) {
      return rawSimple(publicKeys, commitment);
    }
    const merged: any[] = new Array(publicKeys.length);
    for (let i = 0; i < publicKeys.length; i += MAX) {
      const chunk = publicKeys.slice(i, i + MAX);
      const res = await rawSimple(chunk, commitment);
      for (let j = 0; j < res.length; j++) merged[i + j] = res[j];
    }
    return merged;
  };
}

/** Optional helper to attach a real web3 connection (not required by 3.0.86) */
export function attachWeb3Connection(umi: Umi, rpcUrl: string, max = 5): Umi {
  const rpc = (umi as any).rpc;
  if (!rpc.connection) {
    const conn = new Connection(rpcUrl, 'confirmed');
    (rpc as any).connection = conn;
    patchWeb3MultipleAccounts(conn, max);
  }
  return umi;
}