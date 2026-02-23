// app/api/lz/list/route.ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs'; // ensures process.env access

type Deployments = {
  [symbol: string]: Array<{
    symbol: string;
    deployments: {
      [chain: string]: { address: string; extra?: Record<string, string> };
    };
  }>;
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const symbolsArr = (searchParams.get('symbols') ?? 'TOKABU')
      .split(',')
      .map((s) => s.trim().toUpperCase());
    const chainFilter = (searchParams.get('chainNames') ?? 'solana,hyperevm')
      .split(',')
      .map((s) => s.trim().toLowerCase());

    const SOL_OFT_PROGRAM = process.env.OFT_PROGRAM_ID || '';
    const SOL_OFT_STORE   = process.env.OFT_STORE_ADDRESS || '';
    const SOL_OFT_MINT    = process.env.SOLANA_OFT_MINT || '';
    const HYPEREVM_OFT    = process.env.HYPEREVM_OFT_TOKEN || '';

    const out: Deployments = {};

    const addToken = (symbol: string) => {
      const base = {
        symbol,
        deployments: {
          solana: {
            address: SOL_OFT_PROGRAM,
            extra: {
              oftStore: SOL_OFT_STORE,
              mint: SOL_OFT_MINT,
            },
          },
          hyperevm: {
            address: HYPEREVM_OFT,
          },
        },
      };

      const filtered: any = { symbol, deployments: {} as any };
      for (const [chain, data] of Object.entries(base.deployments)) {
        if (chainFilter.includes(chain)) filtered.deployments[chain] = data;
      }
      out[symbol] = [filtered];
    };

    if (symbolsArr.includes('TOKABU')) addToken('TOKABU');
    if (symbolsArr.includes('HYPE'))   addToken('HYPE');

    return NextResponse.json(out, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'failed' }, { status: 500 });
  }
}
