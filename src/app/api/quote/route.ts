import { NextResponse } from 'next/server';

const UPSTREAM = process.env.QUOTE_API_URL ?? 'http://18.223.254.125:8010/quote';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const upstreamRes = await fetch(UPSTREAM, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const text = await upstreamRes.text();
    return new NextResponse(text, {
      status: upstreamRes.status,
      headers: {
        'content-type':
          upstreamRes.headers.get('content-type') ?? 'application/json',
        'cache-control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (e: any) {
    const msg = e?.message ?? 'Upstream quote proxy failed';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
