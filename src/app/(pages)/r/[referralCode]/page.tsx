import { redirect } from 'next/navigation';

export default async function ReferralPage({
  params,
}: {
  params: Promise<{ referralCode: string }>;
}) {
  const { referralCode } = await params;
  const referralBaseUrl = process.env.NEXT_PUBLIC_REFERRAL_BASE_URL || '';
  const redirectUrl = `${referralBaseUrl}?referral_code=${referralCode}`;

  redirect(redirectUrl);
}
