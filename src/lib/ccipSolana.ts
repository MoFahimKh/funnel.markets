//@ts-nocheck
import * as anchor from '@coral-xyz/anchor';
import { BN, Idl, Program } from '@coral-xyz/anchor';
import { createApproveInstruction, getAccount, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import {
  AccountMeta,
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import { Buffer } from 'buffer';

export const CCIP_ROUTER_PROGRAM_ID = new PublicKey('Ccip842gzYHhvdDkSyi2YVCoAWPbYJoApMFzSxQroE9C');
export const USDUC_MINT_SOL = new PublicKey('CB9dDufT3ZuQXqqSfa1c5kY935TEreyBw9XJXxHKpump');
export const WSOL_MINT = new PublicKey('So11111111111111111111111111111111111111112');
export const CCIP_SELECTOR_HYPERLIQUID = new BN('2442541497099098535');

const DEFAULT_EXTRA_ARGS_B64 = 'GB3PEAAAAAAAAAAAAAAAAAAAAAAB';
const DEFAULT_EXTRA_ARGS = Buffer.from(DEFAULT_EXTRA_ARGS_B64, 'base64');

export type Env = {
  connection: Connection;
  wallet: import('@solana/wallet-adapter-react').WalletContextState;
};

export class EphemeralWallet implements AnchorWallet {
  constructor(private readonly kp: Keypair) {}
  get publicKey() {
    return this.kp.publicKey;
  }
  async signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T> {
    if (tx instanceof VersionedTransaction) {
      tx.sign([this.kp]);
      return tx;
    }
    tx.partialSign(this.kp);
    return tx;
  }
  async signAllTransactions<T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]> {
    for (const tx of txs) await this.signTransaction(tx);
    return txs;
  }
}

const findProgramAddress = (seeds: (Buffer | Uint8Array)[], programId: PublicKey) =>
  PublicKey.findProgramAddressSync(seeds, programId)[0];

const toLe8 = (n: BN) => n.toArrayLike(Buffer, 'le', 8);

function evmToBytes32(input: string): Buffer {
  const hex = input.replace(/^0x/i, '');
  if (hex.length === 40) {
    const b20 = Buffer.from(hex, 'hex');
    const out = Buffer.alloc(32);
    b20.copy(out, 12);
    return out;
  }
  if (hex.length === 64) return Buffer.from(hex, 'hex');
  throw new Error('Invalid receiver');
}

function getAnchor(env: Env) {
  const provider = new anchor.AnchorProvider(env.connection, env.wallet as any, { commitment: 'confirmed' });
  const router = new Program(ROUTER_IDL as Idl, CCIP_ROUTER_PROGRAM_ID, provider);
  return { provider, router };
}

async function rpcSimulateTx(
  connection: Connection,
  rawTxBytes: Uint8Array,
  commitment: 'processed' | 'confirmed' | 'finalized' = 'confirmed',
) {
  const b64 = Buffer.from(rawTxBytes).toString('base64');
  const rpcRequest =
    (connection as any)._rpcRequest || (connection as any)._rpcRequestRaw || (connection as any)._rpcRequest_internal;

  const { error, result } = await rpcRequest.call(connection, 'simulateTransaction', [
    b64,
    {
      encoding: 'base64',
      sigVerify: false,
      commitment,
    },
  ]);

  if (error) throw new Error(error.message);
  return result?.value ?? result;
}

function decodeReturnByName<T>(router: Program, typeName: string, data: Buffer): T {
  // @ts-ignore
  return router.coder.types.decode(typeName, data) as T;
}

async function simulateIxAndDecodeReturn<T = any>({
  connection,
  router,
  feePayer,
  ix,
  returnTypeName,
}: {
  connection: Connection;
  router: Program;
  feePayer: PublicKey;
  ix: TransactionInstruction;
  returnTypeName: string;
}) {
  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer,
    recentBlockhash: blockhash,
  }).add(ix);

  const raw = tx.serialize({
    requireAllSignatures: false,
    verifySignatures: false,
  });

  const sim = await rpcSimulateTx(connection, raw, 'confirmed');

  if (sim?.err) {
    const e: any = new Error('SimulateError');
    e.logs = sim.logs ?? [];
    throw e;
  }

  const rd = sim?.returnData;
  if (!rd?.data?.[0]) throw new Error('No returnData');

  const buf = Buffer.from(rd.data[0], rd.data[1]);
  return decodeReturnByName<T>(router, returnTypeName, buf);
}

async function estimateSolNeededForCcipSend(env: Env, destSelector: BN, svmMessage: any) {
  // CCIP fee (lamports) from FeeQuoter
  const ccipFeeLamports = await quoteViaRouterGetFee(env, destSelector, svmMessage);

  // In your own explorer trace, router created a 25-byte account (rent)
  const rent25 = await env.connection.getMinimumBalanceForRentExemption(25);

  // Network fee estimate for a simple v0 tx is small; add buffer for safety
  const networkFeeBuffer = 200_000; // 0.0002 SOL
  const extraBuffer = 200_000; // 0.0002 SOL, covers minor variations

  const totalLamports = Number(ccipFeeLamports) + rent25 + networkFeeBuffer + extraBuffer;

  return {
    ccipFeeLamports: Number(ccipFeeLamports),
    rentLamports: rent25,
    networkFeeLamports: networkFeeBuffer,
    totalLamports,
  };
}

async function quoteViaRouterGetFee(env: Env, destSelector: BN, svmMessage: any) {
  if (!env.wallet.publicKey) throw new Error('Wallet not connected');

  const { router } = getAnchor(env);
  const sender = env.wallet.publicKey;

  // We still use router-derived base accounts so we don't mess up the core PDAs.
  const { accounts } = await deriveAccountsCcipSend(env, destSelector, svmMessage, sender);

  const feeQuoterPid = new PublicKey('FeeQPGkKDeRV1MgoYfMH6L8o3KeuYjwUZrgn4LRKfjHi');
  const feeIdx = accounts.findIndex((a) => a.pubkey.equals(feeQuoterPid));
  if (feeIdx < 0) throw new Error('FeeQuoter program not found in derived accounts');

  const config = accounts[0]?.pubkey;
  const destChainState = accounts[1]?.pubkey;

  const feeQuoter = accounts[feeIdx]?.pubkey;
  const feeQuoterConfig = accounts[feeIdx + 1]?.pubkey;
  const feeQuoterDestChain = accounts[feeIdx + 2]?.pubkey;
  const feeQuoterBillingTokenConfig = accounts[feeIdx + 3]?.pubkey; // fee token config (native SOL)
  const feeQuoterLinkTokenConfig = accounts[feeIdx + 4]?.pubkey;

  if (
    !config ||
    !destChainState ||
    !feeQuoterConfig ||
    !feeQuoterDestChain ||
    !feeQuoterBillingTokenConfig ||
    !feeQuoterLinkTokenConfig
  ) {
    throw new Error('Derived accounts incomplete for getFee');
  }

  // ✅ getFee expects ONLY these per transferred token, in THIS order:
  // [fee_billing_token_config(mint), per_chain_per_token_config(destSelector, mint)]
  const remainingAccounts: AccountMeta[] = (svmMessage.tokenAmounts as any[]).flatMap((ta) => {
    const mintPk: PublicKey = ta.token; // this is the token being transferred (USDUC mint)

    const billingConfig = findProgramAddress(
      [Buffer.from('fee_billing_token_config'), mintPk.toBuffer()],
      feeQuoterPid,
    );

    const perChainPerToken = findProgramAddress(
      [Buffer.from('per_chain_per_token_config'), toLe8(destSelector), mintPk.toBuffer()],
      feeQuoterPid,
    );

    return [
      { pubkey: billingConfig, isWritable: false, isSigner: false },
      { pubkey: perChainPerToken, isWritable: false, isSigner: false },
    ];
  });

  const ix = await router.methods
    .getFee(destSelector, svmMessage)
    .accounts({
      config,
      destChainState,
      feeQuoter,
      feeQuoterConfig,
      feeQuoterDestChain,
      feeQuoterBillingTokenConfig,
      feeQuoterLinkTokenConfig,
    })
    .remainingAccounts(remainingAccounts)
    .instruction();

  const res = await simulateIxAndDecodeReturn<any>({
    connection: env.connection,
    router,
    feePayer: sender,
    ix,
    returnTypeName: 'GetFeeResult',
  });

  return BigInt(res.amount.toString());
}

async function deriveAccountsCcipSend(env: Env, destChainSelector: BN, svmMessage: any, sender: PublicKey) {
  const { router } = getAnchor(env);

  const derivedAccounts: AccountMeta[] = [];
  const addressLookupTableAccounts: AddressLookupTableAccount[] = [];
  const tokenIndices: number[] = [];

  let askWith: AccountMeta[] = [];
  let stage = 'Start';
  let tokenIndex = 0;

  const configPda = findProgramAddress([Buffer.from('config')], router.programId);

  do {
    const ix = await router.methods
      .deriveAccountsCcipSend({ destChainSelector, ccipSendCaller: sender, message: svmMessage }, stage)
      .accounts({
        config: configPda,
      })
      .remainingAccounts(askWith)
      .instruction();

    const resp: any = await simulateIxAndDecodeReturn({
      connection: env.connection,
      router,
      feePayer: env.wallet.publicKey!,
      ix,
      returnTypeName: 'DeriveAccountsResponse',
    });

    const startOfToken = /^TokenTransferStaticAccounts\/\d+\/0$/.test(resp.currentStage);
    if (startOfToken) {
      const NUM_STATIC = 18;
      tokenIndices.push(tokenIndex - NUM_STATIC);
    }

    tokenIndex += resp.accountsToSave.length;

    for (const meta of resp.accountsToSave) {
      derivedAccounts.push({
        pubkey: meta.pubkey,
        isWritable: meta.isWritable,
        isSigner: meta.isSigner,
      });
    }

    askWith = resp.askAgainWith.map((m: any) => ({
      pubkey: m.pubkey,
      isWritable: m.isWritable,
      isSigner: m.isSigner,
    }));

    if (resp.lookUpTablesToSave?.length) {
      const luts = await Promise.all(
        resp.lookUpTablesToSave.map(async (table: PublicKey) => {
          const r = await env.connection.getAddressLookupTable(table);
          if (!r.value) throw new Error(`Lookup not found ${table.toBase58()}`);
          return r.value;
        }),
      );
      addressLookupTableAccounts.push(...luts);
    }

    stage = resp.nextStage;
  } while (stage?.length);

  return {
    accounts: derivedAccounts,
    addressLookupTableAccounts,
    tokenIndexes: Buffer.from(tokenIndices),
  };
}

const MAX_U64 = BigInt('18446744073709551615');

async function approveRouterSpenderIx(
  connection: Connection,
  owner: PublicKey,
  tokenMint: PublicKey,
  routerProgramId: PublicKey,
  amount?: bigint,
) {
  const mintInfo = await connection.getAccountInfo(tokenMint);
  if (!mintInfo) throw new Error('Mint not found');

  const tokenProgramId = mintInfo.owner;

  const ata = getAssociatedTokenAddressSync(tokenMint, owner, false, tokenProgramId);
  const acct = await getAccount(connection, ata, 'confirmed', tokenProgramId as any);

  const spender = findProgramAddress([Buffer.from('fee_billing_signer')], routerProgramId);

  const needsApproval =
    !acct.delegate ||
    !acct.delegate.equals(spender) ||
    (amount != null && BigInt(acct.delegatedAmount.toString()) < amount);

  if (!needsApproval) return null;

  return createApproveInstruction(acct.address, spender, owner, amount ?? MAX_U64, [], tokenProgramId as any);
}

async function getRouterDestChainStatePda(connection: Connection, routerProgramId: PublicKey, destSelector: BN) {
  const candidates = ['dest_chain_state', 'dest_chain']; // try both; pick the initialized one

  for (const seed of candidates) {
    const pda = findProgramAddress([Buffer.from(seed), toLe8(destSelector)], routerProgramId);
    const info = await connection.getAccountInfo(pda).catch(() => null);
    if (info) return pda;
  }

  throw new Error(
    `Router destChainState PDA not found/initialized for selector=${destSelector.toString()} (wrong cluster or selector?)`,
  );
}

export async function ccipQuote(
  env: Env,
  params: { destSelector: BN; amount: BN; receiver: string; tokenMint: PublicKey },
) {
  try {
    if (!env.wallet.publicKey) throw new Error('Wallet not connected');

    const svmMessage = {
      receiver: evmToBytes32(params.receiver),
      data: Buffer.alloc(0),
      tokenAmounts: [{ token: params.tokenMint, amount: params.amount }],
      feeToken: PublicKey.default, // pay native SOL
      extraArgs: DEFAULT_EXTRA_ARGS,
    };

    return await quoteViaRouterGetFee(env, params.destSelector, svmMessage);
  } catch (e) {
    console.error('[ccipQuote] failed', e);
    return 0n;
  }
}

export async function ccipSend(
  env: Env,
  args: {
    destSelector: BN;
    receiver: string;
    amount: BN;
  },
): Promise<string> {
  const { provider, router } = getAnchor(env);
  const sender = provider.wallet.publicKey;

  const svmMessage = {
    receiver: evmToBytes32(args.receiver),
    data: Buffer.alloc(0),
    tokenAmounts: [{ token: USDUC_MINT_SOL, amount: args.amount }],
    feeToken: PublicKey.default,
    extraArgs: DEFAULT_EXTRA_ARGS,
  };

  const { accounts, addressLookupTableAccounts, tokenIndexes } = await deriveAccountsCcipSend(
    env,
    args.destSelector,
    svmMessage,
    sender,
  );

  // const { totalLamports } = await estimateSolNeededForCcipSend(env, args.destSelector, svmMessage);
  // const bal = await env.connection.getBalance(sender, 'confirmed');

  // if (bal < totalLamports) {
  //   const short = totalLamports - bal;
  //   throw new Error(`Not enough SOL. Need ${(short / 1e9).toFixed(6)} more SOL (short ${short} lamports).`);
  // }

  const approveIx = await approveRouterSpenderIx(
    env.connection,
    sender,
    USDUC_MINT_SOL,
    CCIP_ROUTER_PROGRAM_ID,
    BigInt(args.amount.toString()),
  );

  const sendIx = await router.methods
    .ccipSend(args.destSelector, svmMessage, tokenIndexes)
    .accountsStrict({
      config: accounts[0].pubkey,
      destChainState: accounts[1].pubkey,
      nonce: accounts[2].pubkey,
      authority: accounts[3].pubkey,
      systemProgram: accounts[4].pubkey,
      feeTokenProgram: accounts[5].pubkey,
      feeTokenMint: accounts[6].pubkey,
      feeTokenUserAssociatedAccount: accounts[7].pubkey,
      feeTokenReceiver: accounts[8].pubkey,
      feeBillingSigner: accounts[9].pubkey,
      feeQuoter: accounts[10].pubkey,
      feeQuoterConfig: accounts[11].pubkey,
      feeQuoterDestChain: accounts[12].pubkey,
      feeQuoterBillingTokenConfig: accounts[13].pubkey,
      feeQuoterLinkTokenConfig: accounts[14].pubkey,
      rmnRemote: accounts[15].pubkey,
      rmnRemoteCurses: accounts[16].pubkey,
      rmnRemoteConfig: accounts[17].pubkey,
    })
    .remainingAccounts(
      accounts.slice(18).map((a) => ({
        pubkey: a.pubkey,
        isSigner: a.isSigner,
        isWritable: a.isWritable,
      })),
    )
    .instruction();

  const computeIx = ComputeBudgetProgram.setComputeUnitLimit({
    units: 350_000,
  });

  const ixs = [computeIx];
  if (approveIx) ixs.push(approveIx);
  ixs.push(sendIx);

  const { blockhash } = await env.connection.getLatestBlockhash('confirmed');

  const msg = new TransactionMessage({
    payerKey: sender,
    recentBlockhash: blockhash,
    instructions: ixs,
  }).compileToV0Message(addressLookupTableAccounts);

  const tx = new VersionedTransaction(msg);

  const signed = await env.wallet.signTransaction(tx);
  return await env.connection.sendTransaction(signed, {
    maxRetries: 5,
  });
}

const ROUTER_IDL = {
  version: '0.1.1',
  name: 'ccip_router',
  instructions: [
    {
      name: 'getFee',
      accounts: [
        { name: 'config', isMut: false, isSigner: false },
        { name: 'destChainState', isMut: false, isSigner: false },
        { name: 'feeQuoter', isMut: false, isSigner: false },
        { name: 'feeQuoterConfig', isMut: false, isSigner: false },
        { name: 'feeQuoterDestChain', isMut: false, isSigner: false },
        { name: 'feeQuoterBillingTokenConfig', isMut: false, isSigner: false },
        { name: 'feeQuoterLinkTokenConfig', isMut: false, isSigner: false },
      ],
      args: [
        { name: 'destChainSelector', type: 'u64' },
        { name: 'message', type: { defined: 'SVM2AnyMessage' } },
      ],
      returns: { defined: 'GetFeeResult' },
    },
    {
      name: 'deriveAccountsCcipSend',
      accounts: [{ name: 'config', isMut: false, isSigner: false }],
      args: [
        { name: 'params', type: { defined: 'DeriveAccountsCcipSendParams' } },
        { name: 'stage', type: 'string' },
      ],
      returns: { defined: 'DeriveAccountsResponse' },
    },
    {
      name: 'ccipSend',
      accounts: [
        { name: 'config', isMut: false, isSigner: false },

        // these MUST be writable on-chain
        { name: 'destChainState', isMut: true, isSigner: false },
        { name: 'nonce', isMut: true, isSigner: false },

        // payer funds CPIs (system transfer / create / etc) => writable + signer
        { name: 'authority', isMut: true, isSigner: true },

        { name: 'systemProgram', isMut: false, isSigner: false },

        // your tx shows Tokenkeg here
        { name: 'feeTokenProgram', isMut: false, isSigner: false },

        // WSOL mint is read-only
        { name: 'feeTokenMint', isMut: false, isSigner: false },

        // often default(111..); keep readonly
        { name: 'feeTokenUserAssociatedAccount', isMut: false, isSigner: false },

        // router creates/uses a WSOL token account as receiver => writable
        { name: 'feeTokenReceiver', isMut: true, isSigner: false },

        // PDA signer, readonly
        { name: 'feeBillingSigner', isMut: false, isSigner: false },

        { name: 'feeQuoter', isMut: false, isSigner: false },
        { name: 'feeQuoterConfig', isMut: false, isSigner: false },
        { name: 'feeQuoterDestChain', isMut: false, isSigner: false },
        { name: 'feeQuoterBillingTokenConfig', isMut: false, isSigner: false },
        { name: 'feeQuoterLinkTokenConfig', isMut: false, isSigner: false },

        // RMN accounts are read-only in practice
        { name: 'rmnRemote', isMut: false, isSigner: false },
        { name: 'rmnRemoteCurses', isMut: false, isSigner: false },
        { name: 'rmnRemoteConfig', isMut: false, isSigner: false },
      ],
      args: [
        { name: 'destChainSelector', type: 'u64' },
        { name: 'message', type: { defined: 'SVM2AnyMessage' } },
        { name: 'tokenIndexes', type: 'bytes' },
      ],
      returns: { array: ['u8', 32] },
    },
  ],
  accounts: [
    {
      name: 'config',
      type: {
        kind: 'struct',
        fields: [
          { name: 'version', type: 'u8' },
          { name: 'defaultCodeVersion', type: { defined: 'CodeVersion' } },
          { name: 'svmChainSelector', type: 'u64' },
          { name: 'owner', type: 'publicKey' },
          { name: 'proposedOwner', type: 'publicKey' },
          { name: 'feeQuoter', type: 'publicKey' },
          { name: 'rmnRemote', type: 'publicKey' },
          { name: 'linkTokenMint', type: 'publicKey' },
          { name: 'feeAggregator', type: 'publicKey' },
        ],
      },
    },
  ],
  types: [
    {
      name: 'SVM2AnyMessage',
      type: {
        kind: 'struct',
        fields: [
          { name: 'receiver', type: 'bytes' },
          { name: 'data', type: 'bytes' },
          { name: 'tokenAmounts', type: { vec: { defined: 'SVMTokenAmount' } } },
          { name: 'feeToken', type: 'publicKey' },
          { name: 'extraArgs', type: 'bytes' },
        ],
      },
    },
    {
      name: 'SVMTokenAmount',
      type: {
        kind: 'struct',
        fields: [
          { name: 'token', type: 'publicKey' },
          { name: 'amount', type: 'u64' },
        ],
      },
    },
    {
      name: 'GetFeeResult',
      type: {
        kind: 'struct',
        fields: [
          { name: 'amount', type: 'u64' },
          { name: 'juels', type: 'u128' },
          { name: 'token', type: 'publicKey' },
        ],
      },
    },
    {
      name: 'DeriveAccountsCcipSendParams',
      type: {
        kind: 'struct',
        fields: [
          { name: 'destChainSelector', type: 'u64' },
          { name: 'ccipSendCaller', type: 'publicKey' },
          { name: 'message', type: { defined: 'SVM2AnyMessage' } },
        ],
      },
    },
    {
      name: 'DeriveAccountsResponse',
      type: {
        kind: 'struct',
        fields: [
          { name: 'askAgainWith', type: { vec: { defined: 'CcipAccountMeta' } } },
          { name: 'accountsToSave', type: { vec: { defined: 'CcipAccountMeta' } } },
          { name: 'lookUpTablesToSave', type: { vec: 'publicKey' } },
          { name: 'currentStage', type: 'string' },
          { name: 'nextStage', type: 'string' },
        ],
      },
    },
    {
      name: 'CcipAccountMeta',
      type: {
        kind: 'struct',
        fields: [
          { name: 'pubkey', type: 'publicKey' },
          { name: 'isSigner', type: 'bool' },
          { name: 'isWritable', type: 'bool' },
        ],
      },
    },
    {
      name: 'CodeVersion',
      type: {
        kind: 'enum',
        variants: [{ name: 'Default' }, { name: 'V1' }],
      },
    },
  ],
} as const;

export {};
