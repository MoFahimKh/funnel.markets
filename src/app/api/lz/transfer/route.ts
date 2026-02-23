// app/api/lz/transfer/route.ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs'; // allow process.env

const LZ_API_BASE = process.env.LZ_API_BASE || 'https://api.layerzero-api.com/v1';
const LZ_API_KEY  = process.env.LZ_API_KEY!;
const DST_EID     = Number(process.env.DST_EID || '0');

// Common validator + payload builder
function buildBody(input: {
  srcChainName?: string;
  dstChainName?: string;
  srcAddress?: string; // Solana OFT program id
  amount?: string;     // base units (LD)
  from?: string;       // Solana sender pubkey
  to?: string;         // EVM recipient
  validate?: string | boolean;
}) {
  const srcChainName = (input.srcChainName || '').toLowerCase();
  const dstChainName = (input.dstChainName || '').toLowerCase();
  const srcAddress   = input.srcAddress || '';
  const amount       = input.amount || '';
  const from         = input.from || '';
  const to           = input.to || '';
  const validate     = String(input.validate ?? 'true') === 'true';

  if (srcChainName !== 'solana') throw new Error('srcChainName must be solana');
  if (dstChainName !== 'hyperevm') throw new Error('dstChainName must be hyperevm');
  if (!srcAddress) throw new Error('Missing srcAddress (Solana OFT program id)');
  if (!amount) throw new Error('Missing amount (base units)');
  if (!from) throw new Error('Missing from (Solana sender pubkey)');
  if (!to) throw new Error('Missing to (EVM recipient)');
  if (!LZ_API_KEY) throw new Error('LZ_API_KEY not configured on server');
  if (!DST_EID) throw new Error('DST_EID not configured');

  return {
    srcChainName: 'solana',
    from,
    oftProgramId: srcAddress, // OFT program id on Solana
    dstChainName: 'hyperevm',
    dstEid: DST_EID,
    to,
    amount,                   // LD/base units
    validate,
  };
}

async function callLayerZero(body: any) {
  const PATH = '/oft/solana/transfer'; // adjust if your backend expects a different path
  const resp = await fetch(`${LZ_API_BASE}${PATH}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': LZ_API_KEY!,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(text || `LayerZero builder error (${resp.status})`);
  }
  const data = await resp.json();
  return data?.transactionData ?? data;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const body = buildBody({
      srcChainName: searchParams.get('srcChainName') || undefined,
      dstChainName: searchParams.get('dstChainName') || undefined,
      srcAddress:   searchParams.get('srcAddress')   || undefined,
      amount:       searchParams.get('amount')       || undefined,
      from:         searchParams.get('from')         || undefined,
      to:           searchParams.get('to')           || undefined,
      validate:     searchParams.get('validate')     ?? 'true',
    });

    const transactionData = await callLayerZero(body);
    return NextResponse.json({ transactionData }, { status: 200 });
  } catch (e: any) {
    console.error('lz/transfer GET error', e?.message);
    return NextResponse.json({ error: e?.message || 'builder failed' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const json = await req.json().catch(() => ({}));
    const body = buildBody(json || {});
    const transactionData = await callLayerZero(body);
    return NextResponse.json({ transactionData }, { status: 200 });
  } catch (e: any) {
    console.error('lz/transfer POST error', e?.message);
    return NextResponse.json({ error: e?.message || 'builder failed' }, { status: 500 });
  }
}
