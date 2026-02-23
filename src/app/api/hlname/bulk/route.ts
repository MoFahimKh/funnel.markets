import { NextResponse } from 'next/server';
import axios from 'axios';

export const runtime = 'nodejs';
const HL_BASE = 'https://api.hlnames.xyz';

type HLItem = {
  address: string;
  primaryName?: string | null;
};

export async function POST(req: Request) {
  try {
    const { addresses } = (await req.json().catch(() => ({}))) as {
      addresses: string[];
    };
    if (!Array.isArray(addresses) || addresses.length === 0) {
      return NextResponse.json(
        { error: 'Provide { addresses: string[] }' },
        { status: 400 },
      );
    }

    const unique = Array.from(new Set(addresses.map((a) => String(a || ''))));

    if (unique.length === 0) {
      return NextResponse.json(
        { error: 'No valid EVM addresses provided' },
        { status: 400 },
      );
    }

    const response = await axios.get(`${HL_BASE}/utils/all_primary_names`, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-API-Key': process.env.HL_API_KEY!,
      },
      data: { addresses: unique },
    });

    const data = response.data as HLItem[];

    if (response.status !== 200) {
      return NextResponse.json(
        { error: `HL API error ${response.status}` },
        { status: response.status },
      );
    }

    const results = data.map((item) => ({
      address: item.address,
      primaryName: item.primaryName ?? null,
    }));

    const res = NextResponse.json({ results });
    res.headers.set(
      'Cache-Control',
      'public, max-age=300, stale-while-revalidate=600',
    );
    return res;
  } catch (e: any) {
    console.error('HL API proxy error:', e.response?.data || e.message);
    return NextResponse.json(
      { error: e.response?.data?.error || e?.message || 'Unknown error' },
      { status: e.response?.status || 500 },
    );
  }
}
