import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const txHash = searchParams.get('txHash');

  if (!txHash) {
    return NextResponse.json({ error: 'Missing txHash' }, { status: 400 });
  }

  const url = `https://layerzeroscan.com/api/trpc/transactions.getByTxHash?batch=1&input=${encodeURIComponent(
    JSON.stringify({ 0: { txHash } }),
  )}`;

  try {
    const r = await fetch(url, { cache: 'no-store' });
    const json = await r.json();
    return NextResponse.json(json);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
