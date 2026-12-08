'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  FileUp,
  Loader2,
  MailCheck,
  MailWarning,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { EmailReport } from '@/features/email-security/components/email-report';
import {
  useEmailScan,
  type EmailInputMode,
} from '@/features/email-security/hooks/use-email-scan';
import { cn } from '@/lib/utils';

const EMAIL_MODES: Array<{ id: EmailInputMode; label: string }> = [
  { id: 'quick', label: '1. Quick Email Content' },
  { id: 'advanced', label: '2. Advanced Sender & Headers' },
  { id: 'eml-file', label: '3. Local .eml File Inspection' },
];

const SAMPLE_SPOOFED_EML = [
  'From: "SBI Customer Support" <support@sbi-kyc-portal.example>',
  'Reply-To: verify.desk@gmail.com',
  'Return-Path: <bounce@mail-relay.example>',
  'Subject: Urgent: Your SBI YONO KYC is suspended',
  'Date: Tue, 08 Dec 2026 10:15:00 +0530',
  'Message-ID: <msg-94821@sbi-kyc-portal.example>',
  'Authentication-Results: mx.example.org; spf=fail smtp.mailfrom=mail-relay.example; dkim=fail header.d=sbi-kyc-portal.example; dmarc=fail header.from=sbi-kyc-portal.example',
  'Content-Type: text/plain; charset="UTF-8"',
  '',
  'Dear Customer, your SBI KYC is suspended today. Click http://sbi-kyc-portal.example/login and enter your OTP and ATM PIN immediately to avoid account freeze.',
].join('\n');

export function EmailScanner() {
  const {
    inputMode,
    setInputMode,
    subject,
    setSubject,
    fromAddress,
    setFromAddress,
    replyToAddress,
    setReplyToAddress,
    rawHeaders,
    setRawHeaders,
    body,
    setBody,
    rawEml,
    setRawEml,
    uploadedFilename,
    uploadedFileSize,
    validationError,
    setValidationError,
    isScanning,
    activeResult,
    activeOriginalText,
    handleFileSelected,
    submitEmailScan,
    handleClear,
  } = useEmailScan();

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
          <h1 className="cs-title-page">Email Security Scanner</h1>
          <p className="cs-subtitle-page mt-1">
            Inspect email bodies, sender domains, Reply-To divergence, reported SPF/DKIM/DMARC
            headers, and attachment metadata locally — no mailbox login required.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>No HTML Exec · No Remote Images</span>
        </span>
      </div>

      {/* Quick Synthetic Example */}
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-[#7D8587]">Synthetic Samples:</span>
        <button
          type="button"
          onClick={() => {
            setInputMode('advanced');
            setFromAddress('"SBI Customer Support" <support@sbi-kyc-portal.example>');
            setReplyToAddress('verify.desk@gmail.com');
            setSubject('Urgent: Your SBI YONO KYC is suspended');
            setRawHeaders(
              'Return-Path: <bounce@mail-relay.example>\nAuthentication-Results: mx.example.org; spf=fail smtp.mailfrom=mail-relay.example; dkim=fail header.d=sbi-kyc-portal.example; dmarc=fail header.from=sbi-kyc-portal.example',
            );
            setBody(
              'Dear Customer, your SBI KYC is suspended today. Click http://sbi-kyc-portal.example/login and enter your OTP and ATM PIN immediately to avoid account freeze.',
            );
            setValidationError(null);
          }}
          className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] hover:border-[#19C0BA] hover:text-[#37E5DB]"
        >
          Spoofed Bank + Auth Fail
        </button>
        <button
          type="button"
          onClick={() => {
            setInputMode('eml-file');
            setRawEml(SAMPLE_SPOOFED_EML);
            setValidationError(null);
          }}
          className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] hover:border-[#19C0BA] hover:text-[#37E5DB]"
        >
          Sample Raw .eml
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitEmailScan();
        }}
        aria-label="Email Security Scanner Form"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        {/* Email Input Mode Tabs */}
        <div
          role="group"
          aria-label="Email analysis input mode"
          className="flex flex-wrap items-center gap-1.5 border-b border-[#142629] bg-[#070F11]/90 px-3.5 py-2.5"
        >
          {EMAIL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={inputMode === m.id}
              onClick={() => {
                setInputMode(m.id);
                setValidationError(null);
              }}
              className={cn(
                'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                inputMode === m.id
                  ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                  : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        {inputMode === 'eml-file' ? (
          <div className="space-y-3 p-4">
            <label
              htmlFor="eml-file-input"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#244448] bg-[#060C0E] px-4 py-6 text-center transition-colors hover:border-[#19C0BA]"
            >
              <FileUp className="h-5 w-5 text-[#19C0BA]" aria-hidden="true" />
              <span className="text-[12.5px] font-medium text-[#E6EBEB]">
                {uploadedFilename
                  ? `Loaded: ${uploadedFilename} (${Math.round((uploadedFileSize ?? 0) / 1024)} KB)`
                  : 'Select a local .eml or .txt email file (max 2 MB)'}
              </span>
              <span className="text-[11px] text-[#8A9496]">
                Parsed strictly in transient browser memory. Attachments are never executed or
                uploaded.
              </span>
              <input
                id="eml-file-input"
                type="file"
                accept=".eml,.txt,message/rfc822,text/plain"
                onChange={(e) => void handleFileSelected(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>

            <div>
              <label htmlFor="raw-eml-textarea" className="mb-1 block text-[10.5px] text-[#8A9496]">
                Or paste raw RFC 5322 email source (.eml)
              </label>
              <textarea
                id="raw-eml-textarea"
                rows={6}
                value={rawEml}
                onChange={(e) => setRawEml(e.target.value)}
                placeholder="Paste raw email source including headers and MIME body..."
                className="cs-mono-meta cs-scanner-field w-full rounded-md border bg-[#060C0E] p-2.5 text-[11.5px] text-[#FBFBFB] focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 p-3.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label htmlFor="email-subject" className="mb-1 block text-[10.5px] text-[#8A9496]">
                  Subject (Optional)
                </label>
                <input
                  id="email-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Urgent Account Verification"
                  className="cs-scanner-field w-full rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="email-from" className="mb-1 block text-[10.5px] text-[#8A9496]">
                  From Address / Display Name (Optional)
                </label>
                <input
                  id="email-from"
                  type="text"
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                  placeholder='e.g. "Support" <alert@example.org>'
                  className="cs-mono-meta cs-scanner-field w-full rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
                />
              </div>
            </div>

            {inputMode === 'advanced' && (
              <div className="space-y-2.5 border-t border-[#142629] pt-2.5">
                <div>
                  <label htmlFor="email-reply-to" className="mb-1 block text-[10.5px] text-[#8A9496]">
                    Reply-To Address (Optional)
                  </label>
                  <input
                    id="email-reply-to"
                    type="text"
                    value={replyToAddress}
                    onChange={(e) => setReplyToAddress(e.target.value)}
                    placeholder="e.g. replies@different-domain.example"
                    className="cs-mono-meta cs-scanner-field w-full rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="email-raw-headers" className="mb-1 block text-[10.5px] text-[#8A9496]">
                    Raw Email Headers (Authentication-Results, Return-Path, Received, etc.)
                  </label>
                  <textarea
                    id="email-raw-headers"
                    rows={4}
                    value={rawHeaders}
                    onChange={(e) => setRawHeaders(e.target.value)}
                    placeholder="Paste Authentication-Results, Return-Path, Received headers..."
                    className="cs-mono-meta cs-scanner-field w-full rounded-md border bg-[#060C0E] p-2.5 text-[11.5px] text-[#FBFBFB] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email-body" className="mb-1 block text-[10.5px] text-[#8A9496]">
                Email Body (Plain text or raw HTML — converted safely without rendering HTML)
              </label>
              <textarea
                id="email-body"
                rows={5}
                dir="auto"
                maxLength={SCANNER_MAX_LENGTH}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste suspicious email content here..."
                className="w-full rounded-md border bg-[#060C0E] p-2.5 text-[12.5px] leading-relaxed text-[#FBFBFB] cs-scanner-field focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/90 px-3.5 py-2 text-[11px]">
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {inputMode === 'eml-file'
              ? `${rawEml.length.toLocaleString('en-US')} chars loaded`
              : `${body.length.toLocaleString('en-US')} / ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} chars`}
          </span>

          <div className="flex items-center gap-2">
            {(body || rawEml || subject || fromAddress || rawHeaders) && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:text-[#FBFBFB]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Clear Analysis</span>
              </button>
            )}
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
                  <MailWarning className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze Email</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {validationError && (
        <div className="mb-3">
          <ScannerError message={validationError} onDismiss={() => setValidationError(null)} />
        </div>
      )}

      {activeResult ? (
        <EmailReport
          result={activeResult}
          originalText={activeOriginalText}
          onReset={handleClear}
        />
      ) : (
        <section className="cs-card p-5">
          <div className="mb-2 flex items-center gap-2 text-[12.5px] font-medium text-[#FBFBFB]">
            <MailCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>Safe Local Email &amp; Header Inspection</span>
          </div>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Content-only analysis works even if email headers are unavailable — missing headers
                are reported transparently and never increase the risk score.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                HTML bodies are sanitized to inert text without loading remote images, tracking
                pixels, remote fonts, or executing embedded scripts.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
