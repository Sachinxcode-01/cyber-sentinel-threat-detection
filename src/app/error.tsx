'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#020607] p-6 text-[#FBFBFB]">
      <div className="w-full max-w-md rounded-[12px] border border-[#2C1C1E] bg-[#0B1113] p-6">
        <div className="mb-3 flex items-center gap-2 text-[#EF4444]">
          <ShieldAlert className="h-5 w-5" />
          <h1 className="text-[16px] font-medium">Unexpected Interface Error</h1>
        </div>
        <p className="mb-5 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          A local rendering error occurred. No submitted content was logged or transmitted.
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="rounded-[8px] border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#2FE3DA] hover:bg-[#183335]"
          >
            Retry View
          </button>
          <Link
            href="/dashboard"
            className="rounded-[8px] border border-[#1C292B] bg-[#0E1618] px-3.5 py-2 text-[12px] text-[#9A9E9F] hover:text-[#FBFBFB]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
