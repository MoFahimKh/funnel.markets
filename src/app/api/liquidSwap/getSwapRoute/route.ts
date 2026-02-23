import { NextResponse } from 'next/server';

const WHYPE_ADDRESS = '0x5555555555555555555555555555555555555555';
const NATIVE_HYPE_DEAD_ADDRESS = '0x000000000000000000000000000000000000dEaD';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tokenIn = searchParams.get('inputToken');
    const tokenOut = searchParams.get('outputToken');
    const amountIn = searchParams.get('amount');

    const isNativeIn = tokenIn?.toLowerCase() === 'native';
    const isNativeOut = tokenOut?.toLowerCase() === 'native';

    const qs = new URLSearchParams();

    qs.set('inputToken', isNativeIn ? WHYPE_ADDRESS : tokenIn!);

    qs.set('outputToken', isNativeOut ? NATIVE_HYPE_DEAD_ADDRESS : tokenOut!);

    qs.set('multiHop', 'true');

    qs.set('slippage', '1');

    if (amountIn) qs.set('amountIn', amountIn);

    if (isNativeOut) {
      qs.set('unwrapWHYPE', 'true');
    }

    const res = await fetch(`https://liqd.ag/api/swap/quote?${qs.toString()}`, {
      method: 'GET',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, {
      status: res.status,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
