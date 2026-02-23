import { NextResponse } from 'next/server';

export async function GET(req:Request) {
    try {
        const { searchParams } = new URL(req.url);
        const walletAddress = searchParams.get('waletAddress');
    
        const res = await fetch(`https://api.liqd.ag/tokens/balances?wallet=${walletAddress}`, {
          method: 'GET',
          headers: { 'content-type': 'application/json' },
          cache: 'no-store',
        });
    
        const data = await res.json();
        return new NextResponse(data, {
          status: res.status,
          headers: {
            'content-type':
              res.headers.get('content-type') ?? 'application/json',
            'cache-control': 'no-store',
            'Access-Control-Allow-Origin': '*',
          },
        });
      } catch (e: any) {
        const msg = e?.message ?? 'Failed to fetch token balances';
        return NextResponse.json({ error: msg }, { status: 502 });
      }
}
