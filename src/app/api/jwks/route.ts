import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    keys: [
      {
        kty: 'oct',
        alg: 'HS256',
        k: 'o7jgs_LRqcj35tXEs6Lh0PnIt6bl1MOyoeDp2Me3ph5A',
        kid: 'telegram-hs256',
      },
    ],
  });
}
