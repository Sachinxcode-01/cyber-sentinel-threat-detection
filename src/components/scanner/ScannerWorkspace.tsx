'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import { ScanReportView } from '@/features/scan-report/components/scan-report-view';
import type { ScannerMode } from '@/core/detection/types';
import { useSessionScanStore } from '@/stores/session-scan.store';

const MODE_META: Record<
  ScannerMode,
  { title: string; subtitle: string; guidance: string[] }
> = {
  unified: {
    title: 'Unified Threat Scanner',
    subtitle:
      'Analyze suspicious SMS, WhatsApp/email messages, deceptive links, digital arrest claims, or risky app details locally.',
    guidance: [
      'Never open or click suspicious links before inspection. Extracted URLs are defanged automatically.',
      'Analysis executes deterministically in transient memory — raw submissions are never stored on disk or sent to third-party AI APIs.',
      'Scores reflect heuristic risk indicators (0–100), not a statistical probability of fraud.',
    ],
  },
  phishing: {
    title: 'Phishing Detection Workspace',
    subtitle: 'Inspect suspicious emails, SMS alerts, OTP lures, and fake bank or utility warnings.',
    guidance: [
      'Watch for artificial urgency ("account blocked in 2 hours") combined with OTP/PIN requests or lookalike links.',
      'Legitimate protective reminders ("Never share your OTP") are distinguished from credential-stealing prompts.',
    ],
  },
  email: {
    title: 'Email Security Scanner',
    subtitle: 'Inspect email bodies, subjects, headers, reported SPF/DKIM/DMARC provenance, and attachment metadata locally.',
    guidance: [
      'Submitted emails are parsed locally without rendering raw HTML, loading remote tracking pixels, or executing attachments.',
      'Reported authentication results (SPF/DKIM/DMARC) are parsed from headers and not independently verified via DNS.',
    ],
  },
  sms: {
    title: 'SMS Fraud & Smishing Detector',
    subtitle: 'Inspect suspicious SMS alerts, utility disconnection threats, KYC traps, and UPI payment lures.',
    guidance: [
      'Even alphanumeric SMS sender IDs can be abused or spoofed — evaluate the requested action and URL destination.',
      'Messages are analyzed locally in transient browser memory with zero inbox access.',
    ],
  },
  whatsapp: {
    title: 'WhatsApp & Messaging Security',
    subtitle: 'Evaluate suspicious job offers, investment groups, emergency impersonation, and remote-access scams.',
    guidance: [
      'Verify emergency money requests from new numbers via an independent voice call to the person’s known number.',
      'Never install screen-sharing tools or sideloaded APK files shared over chat.',
    ],
  },
  url: {
    title: 'Deceptive URL Scanner',
    subtitle:
      'Inspect suspicious web links or shortened URLs with public-suffix parsing and zero remote fetching.',
    guidance: [
      'Submitted URLs are automatically defanged (hxxps://) and never opened, fetched, or followed.',
      'Checks include Punycode homoglyphs, IP hosts, embedded userinfo (@), suspicious subdomains, and APK download paths.',
    ],
  },
  'digital-arrest': {
    title: 'Digital Arrest Scam Checker',
    subtitle: 'Evaluate coercive calls or notices claiming police, CBI, ED, customs, or court arrest.',
    guidance: [
      'Real law enforcement agencies never conduct "digital arrests" or demand bail/escrow transfers over video calls.',
      'If someone demands you stay on a Skype/WhatsApp video call or isolate from family, hang up and dial 1930 (India) or local police.',
    ],
  },
  application: {
    title: 'Application Risk Checker',
    subtitle: 'Review suspicious APK filenames, sideloading instructions, C2 webhooks, or high-risk mobile permissions.',
    guidance: [
      'Be cautious of apps requesting BIND_ACCESSIBILITY_SERVICE, READ_SMS, SEND_SMS, or screen overlay permissions outside official stores.',
      'Never disable Google Play Protect or install APKs sent over chat; CyberSentinel inspects static text indicators only and never downloads, installs, or executes APK binaries.',
    ],
  },
};

export function ScannerWorkspace({ mode }: { mode: ScannerMode }) {
  const meta = MODE_META[mode];
  const scans = useSessionScanStore((s) => s.scans);
  const latestScanId = useSessionScanStore((s) => s.latestScanId);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const [detailMode, setDetailMode] = useState<'simple' | 'advanced'>('advanced');

  const activeEntry = scans.find((s) => s.result.scanId === latestScanId) ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="cs-title-page cs-text-rise">{meta.title}</h1>
          <div
            aria-hidden="true"
            className="cs-rule-draw mt-2 h-px w-12 bg-linear-to-r from-[#19C0BA] to-transparent"
          />
          <p className="cs-subtitle-page cs-subtitle-rise mt-2">{meta.subtitle}</p>
        </div>

        <div
          role="group"
          aria-label="Report detail view"
          className="inline-flex items-center rounded-lg border border-[#18282A] bg-[#070E10] p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setDetailMode('simple')}
            aria-pressed={detailMode === 'simple'}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none ${
              detailMode === 'simple'
                ? 'bg-[#123946] text-[#37E5DB]'
                : 'text-[#8A9496] hover:text-[#E6EBEB]'
            }`}
          >
            Simple View
          </button>
          <button
            type="button"
            onClick={() => setDetailMode('advanced')}
            aria-pressed={detailMode === 'advanced'}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none ${
              detailMode === 'advanced'
                ? 'bg-[#123946] text-[#37E5DB]'
                : 'text-[#8A9496] hover:text-[#E6EBEB]'
            }`}
          >
            Advanced View
          </button>
        </div>
      </div>

      <ThreatScannerBar mode={mode} compact={false} showInlineVerdict={false} className="mb-5" />

      {activeEntry ? (
        <ScanReportView
          result={activeEntry.result}
          originalText={activeEntry.transientOriginalText}
          onReset={clearActiveReport}
          detailMode={detailMode}
        />
      ) : (
        <section className="cs-card cs-reveal-up p-4">
          <div className="mb-2.5 flex items-center gap-2 text-[12.5px] font-medium text-[#E6EBEB]">
            <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>Safety &amp; Analysis Guidance</span>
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
      )}
    </div>
  );
}
