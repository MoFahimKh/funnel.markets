'use client';

import { MoveLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function ComingSoon() {
  return (
    <main className="fixed inset-0 z-[1000] flex min-h-full flex-col items-center justify-center bg-black p-6 text-center">
      <div className="flex flex-col items-center">
        <Image
          src="/assets/images/funnelNew.svg"
          alt="Funnel Logo"
          className="mb-14"
          width={120}
          height={120}
          priority
        />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
          Coming soon on mobile!
        </h1>
        <p className="mt-4 text-2xl font-semibold text-gray-300">
          Stay tuned for updates!
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex gap-2 items-center justify-center rounded-md border border-transparent  px-6 py-3 text-base font-medium text-white shadow-sm focus:outline-none"
        >
          <MoveLeft />
          Go back
        </Link>
      </div>
    </main>
  );
}
