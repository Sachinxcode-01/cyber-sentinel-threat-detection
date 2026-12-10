'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function QrScanError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:px-6">
      <section className="cs-card border-[#4A1C20] p-6">
        <div className="flex items-center gap-2 text-[#FCA5A5]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <h1 className="text-[16px] font-medium">QR Security Inspector Error</h1>
        </div>
        <p className="mt-2 text-[12.5px] text-[#B8C0C1]">
          An unexpected interface error occurred while rendering the QR workspace. Decoded payloads
          were handled as inert local data and nothing was opened or transmitted.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[12px] font-medium text-[#37E5DB] hover:bg-[#132728]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry Workspace</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[12px] text-[#C5CDCE] hover:text-[#FBFBFB]"
          >
            Return to Operations Center
          </Link>
        </div>
      </section>
    </div>
  );
}
