'use client';

import { useState } from 'react';
import { Check, Copy, Hash } from 'lucide-react';

export function HashInspector({ sha256 }: { sha256: string | null | undefined }) {
  const [copied, setCopied] = useState(false);

  if (!sha256) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted test environment
    }
  };

  return (
    <section aria-label="SHA-256 file fingerprint" className="cs-card p-3.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Hash className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">Local SHA-256 Fingerprint</h3>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-1 text-[10.5px] text-[#37E5DB] hover:border-[#19C0BA]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy Hash</span>
            </>
          )}
        </button>
      </div>

      <p className="cs-mono-meta break-all rounded border border-[#162527] bg-[#070E10] px-2.5 py-2 text-[11px] text-[#37E5DB]">
        {sha256}
      </p>

      <p className="mt-1.5 text-[10.5px] leading-snug text-[#8A9496]">
        A SHA-256 digest uniquely identifies exact file contents computed locally via Web Crypto. It
        is not encryption or malware scanning, and a hash alone does not prove whether an app is
        safe.
      </p>
    </section>
  );
}
