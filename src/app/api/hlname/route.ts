import { NextResponse } from 'next/server';

export const runtime = 'edge';

const HL_BASE = 'https://api.hlnames.xyz';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const address = (searchParams.get('address') || '').toLowerCase();

    if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
      return NextResponse.json(
        { error: "Invalid or missing 'address' param" },
        { status: 400 },
      );
    }

    const reverseUrl = `${HL_BASE}/resolve/profile/${address}`;

    const response = await fetch(reverseUrl, {
      headers: {
        Accept: 'application/json',
        'X-API-Key': process.env.HL_API_KEY!,
      },
    });
    if (response.status === 404) return NextResponse.json({ name: null });
    if (!response.ok) {
      return NextResponse.json(
        { error: `HL error ${response.status}` },
        { status: response.status },
      );
    }
    const data = await response.json();
    const name: string | null =
      data?.primaryName || data?.primary?.name || null;
    const avatar = data?.avatar || null;

    return NextResponse.json({ name, avatar });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message ?? 'Unknown error' },
      { status: 500 },
    );
  }
}
