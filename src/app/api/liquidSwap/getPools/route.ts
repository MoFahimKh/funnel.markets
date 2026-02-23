import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tokenA = searchParams.get('tokenA');
    const tokenB = searchParams.get('tokenB');

    const res = await fetch(`https://api.liqd.ag/pools?tokenA=${tokenA}&tokenB=${tokenB}`, {
      method: 'GET',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
    });

    const data = await res.json();

    return NextResponse.json(data, {
      status: res.status,
      headers: {
        'cache-control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to fetch swap route';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
