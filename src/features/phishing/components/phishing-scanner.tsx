'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardPaste,
  Loader2,
  MailWarning,
  MessageSquareWarning,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import type { CommunicationChannel } from '@/core/detection/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { PhishingReport } from '@/features/phishing/components/phishing-report';
import { usePhishingScan } from '@/features/phishing/hooks/use-phishing-scan';
import { cn } from '@/lib/utils';

const CHANNELS: Array<{ id: CommunicationChannel; label: string }> = [
  { id: 'unknown', label: 'Auto-Detect' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'SMS' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'notification', label: 'Notification' },
  { id: 'general-text', label: 'General Text' },
];

const PHISHING_EXAMPLES: Array<{
  label: string;
  channel: CommunicationChannel;
  sender?: string;
  subject?: string;
  text: string;
}> = [
  {
    label: 'Bank KYC Phish',
    channel: 'sms',
    text: 'URGENT: Your SBI KYC is suspended. Update PAN card immediately via http://sbi-kyc-portal.example/verify and enter your OTP to avoid account freeze.',
  },
  {
    label: 'Executive BEC Email',
    channel: 'email',
    sender: '"CEO Office" <ceo.office@mail-corp.example>',
    subject: 'Urgent wire transfer - confidential',
    text: 'Are you at your desk for an urgent wire transfer? Bank details have changed—remit immediately to the new account and keep this transfer confidential until finalized.',
  },
  {
    label: 'Legitimate OTP Advisory',
    channel: 'general-text',
    text: 'Security advisory: Never share your OTP, UPI PIN, or password with anyone claiming to be bank staff.',
  },
];

export function PhishingScanner() {
  const {
    channel,
    setChannel,
    content,
    setContent,
    senderAddress,
    setSenderAddress,
    subject,
    setSubject,
    validationError,
    setValidationError,
    pasteNotice,
    cancelledNotice,
    isScanning,
    activeResult,
    activeOriginalText,
    submitPhishingScan,
    handlePaste,
    handleClear,
  } = usePhishingScan();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Phishing Security Scanner</h1>
          <p className="cs-subtitle-page mt-1">
            Contextual analysis for suspicious emails, SMS alerts, WhatsApp lures, credential
            requests, brand impersonation, and social engineering tactics.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Local-First · Zero Raw Storage</span>
        </span>
      </div>

      {/* Specialized Communication Scanners Strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-[#8A9496]">Dedicated Workspaces:</span>
        <Link
          href="/scan/email"
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
        >
          <MailWarning className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          <span>Email &amp; Header Security</span>
        </Link>
        <Link
          href="/scan/sms"
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
        >
          <Smartphone className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          <span>SMS Fraud Detector</span>
        </Link>
        <Link
          href="/scan/whatsapp"
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB]"
        >
          <MessageSquareWarning className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
          <span>WhatsApp &amp; Messaging</span>
        </Link>
      </div>

      {/* Quick Examples */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7D8587]">Synthetic Examples:</span>
        {PHISHING_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setChannel(ex.channel);
              setSenderAddress(ex.sender ?? '');
              setSubject(ex.subject ?? '');
              setContent(ex.text);
              setValidationError(null);
            }}
            className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Scanner Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitPhishingScan();
        }}
        aria-label="Phishing Security Scanner Input"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        {/* Channel Tabs */}
        <div
          role="group"
          aria-label="Communication channel"
          className="flex flex-wrap items-center gap-1.5 border-b border-[#142629] bg-[#070F11]/90 px-3.5 py-2"
        >
          <span className="mr-1 text-[11px] text-[#8A9496]">Channel:</span>
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              aria-pressed={channel === ch.id}
              onClick={() => setChannel(ch.id)}
              className={cn(
                'rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                channel === ch.id
                  ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                  : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
              )}
            >
              {ch.label}
            </button>
          ))}
        </div>

        {/* Optional Sender & Subject Row */}
        <div className="grid grid-cols-1 gap-2 border-b border-[#142629] px-3.5 py-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="phish-sender" className="mb-1 block text-[10.5px] text-[#8A9496]">
              Optional Sender (Email / Display Name / ID)
            </label>
            <input
              id="phish-sender"
              type="text"
              value={senderAddress}
              onChange={(e) => setSenderAddress(e.target.value)}
              placeholder='e.g. "Bank Support" <alert@example>'
              className="cs-mono-meta cs-scanner-field w-full rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="phish-subject" className="mb-1 block text-[10.5px] text-[#8A9496]">
              Optional Subject / Title
            </label>
            <input
              id="phish-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Urgent KYC verification required"
              className="cs-scanner-field w-full rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
            />
          </div>
        </div>

        {/* Message Body */}
        <div className="flex items-start gap-2.5 px-3.5 py-3">
          <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[#2FE3DA]" aria-hidden="true" />
          <label htmlFor="phish-message-input" className="sr-only">
            Suspicious message content
          </label>
          <textarea
            id="phish-message-input"
            rows={5}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste suspicious email body, SMS, WhatsApp message, or notification text..."
            aria-invalid={Boolean(validationError)}
            className="cs-scanner-textarea min-h-24 w-full resize-y bg-transparent text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none"
          />
        </div>

        {/* Bottom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/90 px-3.5 py-2 text-[11px]">
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {content.length.toLocaleString('en-US')} / {SCANNER_MAX_LENGTH.toLocaleString('en-US')} chars
          </span>

          <div className="flex items-center gap-2">
            {content.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handlePaste()}
              className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
              <span>Paste</span>
            </button>
            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze Communication</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {pasteNotice && (
        <p className="mb-3 rounded-lg border border-[#1B2C2F] bg-[#091417] px-3 py-2 text-[11.5px] text-[#9A9E9F]">
          {pasteNotice}
        </p>
      )}
      {cancelledNotice && (
        <p className="mb-3 rounded-lg border border-[#3F3412] bg-[#1F1A0B] px-3 py-2 text-[11.5px] text-[#FDE047]">
          {cancelledNotice}
        </p>
      )}
      {validationError && (
        <div className="mb-3">
          <ScannerError message={validationError} onDismiss={() => setValidationError(null)} />
        </div>
      )}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {activeResult
          ? `Phishing analysis complete. Risk score ${activeResult.riskScore} out of 100, classified as ${activeResult.riskLevel}.`
          : ''}
      </div>

      {activeResult ? (
        <PhishingReport
          result={activeResult}
          originalText={activeOriginalText}
          onReset={handleClear}
        />
      ) : (
        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2">Contextual Phishing &amp; Social Engineering Inspection</h2>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Separates protective safety advisories (&ldquo;Never share your OTP&rdquo;) and
                news/educational content from coercive credential solicitation and payment scams.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Extracts and defangs embedded links locally using Phase 03 domain, Punycode, and
                brand-impersonation inspection — external lookups require explicit per-URL consent.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Sensitive values (OTPs, PINs, card numbers, email local parts) are masked in evidence
                previews and exports.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
