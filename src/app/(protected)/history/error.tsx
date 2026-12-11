'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export default function HistoryError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
      <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#FCA5A5]" aria-hidden="true" />
      <p className="text-[13.5px] font-medium text-[#E6EBEB]">Unable to load assessment history</p>
      <p className="mt-1 text-[12px] text-[#5A6468]">
        {error.message ?? 'An unexpected error occurred.'}
      </p>
      <div className="mt-4 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          Try Again
        </button>
        <Link
          href="/dashboard"
          className="rounded-lg border border-[#1C292B] bg-[#070E10] px-3.5 py-2 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
