import { NextResponse } from 'next/server';
import crypto from 'crypto';

const TELEGRAM_BOT_TOKEN =
  '7766567622:AAFpIqxfoGEBSfQGbxIgggnER3qTrE1nhdw' as string;

const WALLET_SECRET_SALT =
  'e8b9f0c7a6d5e4f3b2a1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9' as string;

export async function POST(request: Request) {
  try {
    const authData = await request.json();
    const checkHash = authData.hash;

    const dataCheckString = Object.keys(authData)
      .filter((key) => key !== 'hash')
      .sort()
      .map((key) => `${key}=${authData[key]}`)
      .join('\n');
    const secretKey = crypto
      .createHash('sha256')
      .update(TELEGRAM_BOT_TOKEN)
      .digest();
    const hmac = crypto.createHmac('sha256', secretKey).update(dataCheckString);
    const calculatedHash = hmac.digest('hex');

    if (calculatedHash !== checkHash) {
      return NextResponse.json({ error: 'Invalid hash' }, { status: 401 });
    }

    const userId = authData.id;
    const saltedIdentifier = `${userId}@${WALLET_SECRET_SALT}`;

    const privateKey =
      '0x' + crypto.createHash('sha256').update(saltedIdentifier).digest('hex');

    return NextResponse.json({ privateKey });
  } catch (error) {
    console.error('Telegram auth callback error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
