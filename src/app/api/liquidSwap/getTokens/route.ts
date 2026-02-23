import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') ?? '';

    const qs = new URLSearchParams({ limit: '25' });
    if (search) {
      qs.set('search', search);
    }

    const res = await fetch(`https://api.liqd.ag/tokens?${qs.toString()}`, {
      method: 'GET',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data.data.tokens, {
      status: res.status,
      headers: {
        'content-type': res.headers.get('content-type') ?? 'application/json',
        'cache-control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (e: any) {
    const msg = e?.message ?? 'Failed to fetch tokens';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
