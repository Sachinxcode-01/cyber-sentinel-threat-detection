'use client';

import { useState } from 'react';
import { ExternalLink, Loader2, ShieldCheck } from 'lucide-react';

interface ReputationConsentProps {
  sha256: string;
  isChecking: boolean;
  onApproveAndCheck: (consent: boolean) => void;
  onSkip: () => void;
}

export function ReputationConsent({
  sha256,
  isChecking,
  onApproveAndCheck,
  onSkip,
}: ReputationConsentProps) {
  const [consentChecked, setConsentChecked] = useState(false);

  return (
    <section
      aria-label="External file hash reputation consent"
      className="cs-card border-[#1E3B3E] p-3.5"
    >
      <div className="mb-2 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#37E5DB]" aria-hidden="true" />
        <h3 className="text-[12.5px] font-medium text-[#FBFBFB]">
          Optional External Hash Reputation Check
        </h3>
      </div>

      <ul className="space-y-1 text-[11px] leading-relaxed text-[#9A9E9F]">
        <li>
          <strong className="text-[#DDE4E4]">Provider:</strong> VirusTotal API v3 (hash-only{' '}
          <span className="cs-mono-meta">/files/{'{sha256}'}</span> lookup).
        </li>
        <li>
          <strong className="text-[#DDE4E4]">Data sent:</strong> Only the 64-character SHA-256
          digest (<span className="cs-mono-meta">{sha256.slice(0, 12)}…</span>). Your APK file,
          filename, and user identity are never uploaded.
        </li>
        <li>
          <strong className="text-[#DDE4E4]">Privacy note:</strong> Even a hash alone may already be
          associated with known file metadata on the provider&apos;s servers. This check is strictly
          optional.
        </li>
      </ul>

      <label className="mt-2.5 flex cursor-pointer items-start gap-2 rounded-lg border border-[#17282A] bg-[#070E10] p-2.5 text-[11.5px] text-[#D2DADB]">
        <input
          type="checkbox"
          checked={consentChecked}
          onChange={(e) => setConsentChecked(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#19C0BA]"
        />
        <span>
          I consent to sending this SHA-256 fingerprint to VirusTotal to look up existing report
          metadata.
        </span>
      </label>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!consentChecked || isChecking}
          onClick={() => onApproveAndCheck(consentChecked)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 py-1.5 text-[11.5px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isChecking ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Checking Hash…</span>
            </>
          ) : (
            <>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Check SHA-256 Reputation</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={isChecking}
          onClick={onSkip}
          className="inline-flex min-h-9 items-center rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] font-medium text-[#9A9E9F] hover:border-[#2A4246] hover:text-[#E6EBEB]"
        >
          Skip Reputation Check
        </button>
      </div>
    </section>
  );
}
