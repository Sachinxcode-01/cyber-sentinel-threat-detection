'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardPaste,
  Loader2,
  MessageSquareWarning,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import {
  useWhatsappScan,
  type WhatsappContactType,
} from '@/features/messaging-security/hooks/use-whatsapp-scan';
import { PhishingReport } from '@/features/phishing/components/phishing-report';
import { cn } from '@/lib/utils';

const CONTACT_TYPES: Array<{ id: WhatsappContactType; label: string }> = [
  { id: 'unknown', label: 'Unknown Contact' },
  { id: 'saved', label: 'Saved Contact' },
  { id: 'group', label: 'Group / Forwarded' },
  { id: 'unspecified', label: 'Unspecified' },
];

const WHATSAPP_EXAMPLES: Array<{ label: string; contact: WhatsappContactType; text: string }> = [
  {
    label: 'Task / Job Scam',
    contact: 'unknown',
    text: 'Hello! I am HR manager recruiting via WhatsApp for part-time online job from home. Earn Rs 5000 daily — like YouTube videos and earn. Pay prepaid task deposit Rs 1000 to start.',
  },
  {
    label: 'VIP Investment Group',
    contact: 'group',
    text: 'Welcome to VIP stock trading group! Guaranteed daily profit and zero-risk returns. Pay 15% withdrawal fee to withdraw your earnings.',
  },
  {
    label: 'Family Emergency Spoof',
    contact: 'unknown',
    text: 'Hi, this is mom using a new number because my phone is broken. Need money urgent for hospital bill — transfer Rs 15000 immediately to UPI emergency.help@ybl.',
  },
  {
    label: 'Remote Support Lure',
    contact: 'unknown',
    text: 'Official customer care WhatsApp support: Install AnyDesk to resolve your refund and share your 9-digit AnyDesk code immediately.',
  },
];

export function WhatsappScanner() {
  const {
    message,
    setMessage,
    contactType,
    setContactType,
    validationError,
    setValidationError,
    pasteNotice,
    isScanning,
    activeResult,
    activeOriginalText,
    submitWhatsappScan,
    handlePaste,
    handleClear,
  } = useWhatsappScan();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">WhatsApp &amp; Messaging Security</h1>
          <p className="cs-subtitle-page mt-1">
            Inspect pasted chat messages for job/task scams, investment groups, family impersonation,
            fake support, and remote-access demands — no account connection or scraping.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>No Account Access · Local Analysis</span>
        </span>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7D8587]">Synthetic Messaging Samples:</span>
        {WHATSAPP_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setContactType(ex.contact);
              setMessage(ex.text);
              setValidationError(null);
            }}
            className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] hover:border-[#19C0BA] hover:text-[#37E5DB]"
          >
            {ex.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitWhatsappScan();
        }}
        aria-label="WhatsApp Security Scanner Form"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        <div
          role="group"
          aria-label="User-reported sender relationship"
          className="flex flex-wrap items-center gap-1.5 border-b border-[#142629] bg-[#070F11]/90 px-3.5 py-2.5"
        >
          <span className="mr-1 text-[11px] text-[#8A9496]">Sender Context (User-Reported):</span>
          {CONTACT_TYPES.map((ct) => (
            <button
              key={ct.id}
              type="button"
              aria-pressed={contactType === ct.id}
              onClick={() => setContactType(ct.id)}
              className={cn(
                'rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                contactType === ct.id
                  ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                  : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
              )}
            >
              {ct.label}
            </button>
          ))}
        </div>

        <div className="p-3.5">
          <label htmlFor="whatsapp-message-input" className="sr-only">
            Paste WhatsApp or messaging text
          </label>
          <textarea
            id="whatsapp-message-input"
            rows={5}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste suspicious WhatsApp or messaging text here..."
            className="cs-scanner-textarea w-full resize-y bg-transparent text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/90 px-3.5 py-2 text-[11px]">
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {message.length.toLocaleString('en-US')} / {SCANNER_MAX_LENGTH.toLocaleString('en-US')} chars
          </span>

          <div className="flex items-center gap-2">
            {message.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:text-[#FBFBFB]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handlePaste()}
              className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB]"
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
                  <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze Message</span>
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
      {validationError && (
        <div className="mb-3">
          <ScannerError message={validationError} onDismiss={() => setValidationError(null)} />
        </div>
      )}

      {activeResult ? (
        <PhishingReport
          result={activeResult}
          originalText={activeOriginalText}
          onReset={handleClear}
        />
      ) : (
        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2">Messaging Safety &amp; Scope Notes</h2>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                CyberSentinel never connects to your WhatsApp account, reads private chats, or
                automates messaging clients.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Even saved-contact accounts can be hijacked — always verify emergency money requests
                with a separate voice or video call.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
