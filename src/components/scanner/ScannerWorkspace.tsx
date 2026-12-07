import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import type { ScannerMode } from '@/types/scanner';

const MODE_META: Record<
  ScannerMode,
  { title: string; subtitle: string; guidance: string[] }
> = {
  unified: {
    title: 'Unified Threat Scanner',
    subtitle: 'Validate suspicious SMS/emails, deceptive links, digital arrest claims, or app metadata.',
    guidance: [
      'Never open or click suspicious links before validation.',
      'Submitted text is sanitized locally and never stored in Phase 01.',
      'Automated classification and risk scoring will activate in Phase 02.',
    ],
  },
  phishing: {
    title: 'Phishing Detection Workspace',
    subtitle: 'Inspect suspicious emails, SMS alerts, OTP lures, and fake bank or utility warnings.',
    guidance: [
      'Watch for artificial urgency ("account blocked in 2 hours") and mismatched sender domains.',
      'Do not enter credentials or OTPs after clicking unsolicited links.',
    ],
  },
  url: {
    title: 'Deceptive URL Scanner',
    subtitle: 'Submit suspicious web links or shortened URLs for safe local defanging and inspection.',
    guidance: [
      'Submitted URLs are automatically defanged (hxxps://) and never fetched by CyberSentinel.',
      'Check for typosquatted brand spellings and unfamiliar top-level domains.',
    ],
  },
  'digital-arrest': {
    title: 'Digital Arrest Scam Checker',
    subtitle: 'Check coercive calls or notices claiming police, cyber-cell, customs, or court arrest.',
    guidance: [
      'Real law enforcement agencies never conduct "digital arrests" or demand money over video calls.',
      'Hang up immediately and verify using official government helpline numbers.',
    ],
  },
  application: {
    title: 'Application Risk Checker',
    subtitle: 'Review suspicious APK names, package IDs, or requested mobile permissions.',
    guidance: [
      'Be cautious of apps requesting Accessibility Service, SMS reading, or screen-sharing alongside banking apps.',
      'Avoid sideloading APK files shared through messaging apps.',
    ],
  },
};

export function ScannerWorkspace({ mode }: { mode: ScannerMode }) {
  const meta = MODE_META[mode];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-5">
        <h1 className="cs-title-page">{meta.title}</h1>
        <p className="cs-subtitle-page mt-1">{meta.subtitle}</p>
      </div>

      <ThreatScannerBar mode={mode} compact={false} className="mb-6" />

      <section className="cs-card p-4">
        <div className="mb-2.5 flex items-center gap-2 text-[12.5px] font-medium text-[#E6EBEB]">
          <ShieldAlert className="h-4 w-4 text-[#19C0BA]" />
          <span>Safety & Phase 01 Scope Notes</span>
        </div>
        <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
          {meta.guidance.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
