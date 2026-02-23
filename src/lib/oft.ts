// src/lib/oft.ts
import {
  Connection,
  ComputeBudgetProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
  PublicKey as Web3PublicKey,
  AddressLookupTableAccount,
} from '@solana/web3.js';
import { publicKey as umiPublicKey, Umi } from '@metaplex-foundation/umi';
import { oft as lzOft } from '@layerzerolabs/oft-v2-solana-sdk';

const DBG = true;
const log  = (...a: any[]) => DBG && console.log('[OFT]', ...a);
const warn = (...a: any[]) => DBG && console.warn('[OFT]', ...a);

/** ---------- utils ---------- */
function asWeb3Pk(x: any, where = 'unknown'): Web3PublicKey {
  try {
    if (x instanceof Web3PublicKey) return x;
    if (typeof x === 'string') return new Web3PublicKey(x);
    if (x?.publicKey) return asWeb3Pk(x.publicKey, `${where}.publicKey`);
    if (x?.address)   return asWeb3Pk(x.address,   `${where}.address`);
    if (typeof x?.toBase58 === 'function') return new Web3PublicKey(x.toBase58());
    if (typeof x?.toString === 'function') {
      const s = x.toString();
      if (s && s !== '[object Object]') return new Web3PublicKey(s);
    }
    if (x?.bytes)                 return new Web3PublicKey(new Uint8Array(x.bytes));
    if (Array.isArray(x))         return new Web3PublicKey(new Uint8Array(x));
    if (x instanceof Uint8Array)  return new Web3PublicKey(x);
    if (typeof Buffer !== 'undefined' && (Buffer as any).isBuffer?.(x))
      return new Web3PublicKey(new Uint8Array(x as any));
    throw new Error(`Unsupported pubkey input at ${where}`);
  } catch (e) {
    warn('asWeb3Pk failed @', where, 'value =', x);
    throw e;
  }
}

/** unwrap any of: raw ix | builder item | builder | array */
function flattenUmiIxs(thing: any): any[] {
  if (!thing) return [];
  if (thing.programId || thing.programAddress || thing.program) return [thing];
  if (thing.instruction) return flattenUmiIxs(thing.instruction);
  if (Array.isArray(thing.items)) return thing.items.flatMap(flattenUmiIxs);
  if (Array.isArray(thing)) return thing.flatMap(flattenUmiIxs);
  console.warn('[OFT] flatten: unknown shape', Object.keys(thing || {}));
  return [];
}

/** accept umi-style (accounts) or web3-style (keys) + any program field */
function toWeb3Ix(ix: any, idx: number): TransactionInstruction {
  const programAny = ix.programAddress ?? ix.program ?? ix.programId;
  if (!programAny) {
    console.warn('[OFT] Bad instruction shape @', idx, ix);
    throw new Error(`OFT send: instruction.programAddress missing @ ix[${idx}]`);
  }
  const programId = asWeb3Pk(programAny, `ix[${idx}].program`);
  const rawKeys = ix.accounts ?? ix.keys ?? [];
  const keys = rawKeys.map((a: any, i: number) => {
    const raw = a?.publicKey ?? a?.pubkey ?? a?.address ?? a; // allow base58
    const pubkey = asWeb3Pk(raw, `ix[${idx}].keys[${i}]`);
    return { pubkey, isSigner: !!a?.isSigner, isWritable: !!a?.isWritable };
  });
  const bytes = ix.data instanceof Uint8Array ? ix.data : Buffer.from(ix.data ?? []);
  const data = Buffer.from(bytes);
  return new TransactionInstruction({ programId, keys, data });
}

/** pick LZ public ALT by cluster (mainnet-beta / devnet) */
async function loadLayerZeroALT(umi: Umi, conn: Connection): Promise<AddressLookupTableAccount | null> {
  // LZ published ALTs
  const ALT_MAINNET = 'AokBxha6VMLLgf97B5VYHEtqztamWmYERBmmFvjuTzJB';
  const ALT_DEVNET  = '9thqPdbR27A1yLWw2spwJLySemiGMXxPnEvfmXVk4KuK';

  let cluster = (umi as any)?.rpc?.getCluster?.();
  if (!cluster) {
    try {
      // quick probe: mainnet-beta genesis hash starts with 5eykt… (avoid hardcoding)
      const gh = await conn.getGenesisHash();
      cluster = gh ? 'mainnet-beta' : 'devnet';
    } catch { cluster = 'mainnet-beta'; }
  }
  const altAddr = cluster === 'devnet' ? ALT_DEVNET : ALT_MAINNET;
  try {
    const { value } = await conn.getAddressLookupTable(new Web3PublicKey(altAddr));
    if (!value) {
      warn('LZ ALT not found on this cluster:', altAddr, 'cluster=', cluster);
      return null;
    }
    if (DBG) log('Loaded LZ ALT', altAddr, 'cluster=', cluster);
    return value;
  } catch (e) {
    warn('Failed to load LZ ALT', altAddr, e);
    return null;
  }
}

/** ---------- QUOTE ---------- */
export async function quote(
  umi: Umi,
  accounts: { payer: string; tokenMint: string; tokenEscrow: string },
  params: { to: Buffer; dstEid: number; amountLd: bigint; minAmountLd: bigint },
  programs: { oft: string },
) {
  log('quote() args:', {
    ...accounts,
    dstEid: params.dstEid,
    amountLd: params.amountLd.toString(),
    minAmountLd: params.minAmountLd.toString(),
  });

  const acc = await (umi as any).rpc.getAccount(umiPublicKey(accounts.tokenMint));
  if (!acc?.exists) throw new Error('Mint account not found');

  // optional: pass ALT to the SDK if supported (harmless if ignored by version)
  let lookupTableAddress: Web3PublicKey | undefined;
  try {
    const conn = (umi as any)?.rpc?.connection as Connection | undefined;
    const alt = conn ? await loadLayerZeroALT(umi, conn) : null;
    if (alt) lookupTableAddress = alt.key;
  } catch {}

  const res = await lzOft.quote(
    (umi as any).rpc,
    {
      payer:       umiPublicKey(accounts.payer),
      tokenMint:   umiPublicKey(accounts.tokenMint),
      tokenEscrow: umiPublicKey(accounts.tokenEscrow),
    },
    params,
    { oft: umiPublicKey(programs.oft) },
    [],
     //@ts-expect-error: ignore this
    lookupTableAddress, // may be undefined on older SDKs
  );

  log('quote(): nativeFee', Number(res.nativeFee));
  return res;
}

/** ---------- SEND (returns v0 tx using LZ ALT) ---------- */
export async function send(
  umi: Umi,
  accounts: {
    payer: string;
    tokenMint: string;
    tokenEscrow: string;
    tokenSource: string;
  },
  params: {
    to: Buffer;
    dstEid: number;
    amountLd: bigint;
    minAmountLd: bigint;
    nativeFee: bigint;
  },
  programs: { oft: string; token: string; endpoint?: string },
  conn: Connection,
) {
  log('send() args:', {
    ...accounts,
    dstEid: params.dstEid,
    amountLd: params.amountLd.toString(),
    minAmountLd: params.minAmountLd.toString(),
    nativeFee: params.nativeFee.toString(),
  });

  const programArgs: any = {
    oft:   umiPublicKey(programs.oft),
    token: umiPublicKey(programs.token),
  };
  if (programs.endpoint) {
    programArgs.endpoint = umiPublicKey(programs.endpoint);
  } else {
    warn('send(): NO endpoint program id provided (will likely fail)');
  }

  // Use signer-shape for payer (lets SDK mark signers correctly)
  const payerForSdk: any = { publicKey: umiPublicKey(accounts.payer) };

  // Try to load LZ ALT for both SDK and our v0 message
  const lzAltAcct = await loadLayerZeroALT(umi, conn);
  const lookupTableAddress = lzAltAcct?.key;

  // Build SDK instruction(s)
  const umiIxOrBuilder = await lzOft.send(
    (umi as any).rpc,
    {
      payer:       payerForSdk,
      tokenMint:   umiPublicKey(accounts.tokenMint),
      tokenEscrow: umiPublicKey(accounts.tokenEscrow),
      tokenSource: umiPublicKey(accounts.tokenSource),
    },
    {
      to:          params.to,
      dstEid:      params.dstEid,
      amountLd:    params.amountLd,
      minAmountLd: params.minAmountLd,
      nativeFee:   params.nativeFee,
      options:     Buffer.from(''),
      composeMsg:  undefined,
    },
    programArgs,
    [],
    //@ts-expect-error: ignore this
    lookupTableAddress, // harmless if SDK version ignores it
  );

  // Flatten & map → web3.js
  const rawUmiIxs = flattenUmiIxs(umiIxOrBuilder);
  if (rawUmiIxs.length === 0) throw new Error('OFT send: no instructions produced by SDK');

  const web3Ixs = rawUmiIxs.map((ix, i) => {
    const w = toWeb3Ix(ix, i);
    if (DBG) {
      console.log(
        '[OFT] ix',
        i,
        'program=',
        w.programId.toBase58(),
        'keys=',
        w.keys.map((k) => ({ k: k.pubkey.toBase58(), s: +!!k.isSigner, w: +!!k.isWritable })),
        'dataLen=',
        w.data?.length ?? 0,
      );
    }
    return w;
  });

  // Compute budget
  const computeIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }),
  ];

  // Build v0 with ALT (fixes "encoding overruns"/"Transaction too large")
  const payerPk = asWeb3Pk(accounts.payer, 'send.payer');
  const { blockhash } = await conn.getLatestBlockhash();
  const lookups: AddressLookupTableAccount[] = lzAltAcct ? [lzAltAcct] : [];

  const messageV0 = new TransactionMessage({
    payerKey: payerPk,
    recentBlockhash: blockhash,
    instructions: [...computeIxs, ...web3Ixs],
  }).compileToV0Message(lookups);

  const vtx = new VersionedTransaction(messageV0);
  return { vtx };
}
