import Link from 'next/link';
import type { Metadata } from 'next';
import { MoveLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Page Not Found - Funnel',
  description: 'The page you are looking for does not exist.',
};

export default function NotFound() {
  return (
    <main className="fixed z-[1000] inset-0 flex min-h-full flex-col items-center justify-center bg-black p-6 text-center">
      <div className="flex flex-col items-center">
        <h1 className="text-6xl font-extrabold green tracking-tight sm:text-8xl">
          404
        </h1>
        <p className="mt-4 text-2xl font-semibold text-gray-700 dark:text-gray-200">
          Oops! Page Not Found.
        </p>
        <p className="mt-2 text-base text-gray-500 dark:text-gray-400">
          Sorry, we could not find the page you’re looking for.
        </p>
        <Link
          href="/discover/hip"
          className="mt-8 inline-flex gap-2 items-center justify-center rounded-md border border-transparent  px-6 py-3 text-base font-medium text-white shadow-sm focus:outline-none"
        >
          <MoveLeft />
          Go back
        </Link>
      </div>
    </main>
  );
}
