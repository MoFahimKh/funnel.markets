import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');

  if (!symbol) {
    return NextResponse.json({ error: 'Missing symbol' }, { status: 400 });
  }

  const cgRes = await fetch(
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&symbols=${symbol.toLowerCase()}`,
  );

  if (!cgRes.ok) {
    return NextResponse.json(
      { error: `Coingecko error: ${cgRes.status}` },
      { status: 500 },
    );
  }

  const data = await cgRes.json();
  return NextResponse.json(data[0] ?? {});
}
