'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardPaste,
  Loader2,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { PhishingReport } from '@/features/phishing/components/phishing-report';
import { useSmsScan } from '@/features/sms-security/hooks/use-sms-scan';

const SMS_EXAMPLES: Array<{ label: string; senderId: string; text: string }> = [
  {
    label: 'Electricity Disconnection',
    senderId: '+919876543210',
    text: 'Dear Customer, your electricity power will be disconnected tonight at 9:30 PM because your previous month bill was not updated. Call our electricity officer or pay immediately via http://power-desk-pay.example and share OTP.',
  },
  {
    label: 'FASTag / KYC Alert',
    senderId: 'AD-FASTAG',
    text: 'Your FASTag wallet is suspended due to pending KYC. Update PAN immediately at http://fastag-kyc-update.example/verify to avoid blacklisting.',
  },
  {
    label: 'India Post / Delivery',
    senderId: 'VM-INDPST',
    text: 'India Post: Your parcel could not be delivered due to incomplete address. Pay redelivery fee Rs 25 at http://indiapost-track-portal.example/pay.',
  },
  {
    label: 'Routine Receipt (Benign)',
    senderId: 'AX-HDFCBK',
    text: 'Payment of INR 450 to Metro Grocery succeeded. Reference ID TXN-2026-0091. Thank you for using digital payments.',
  },
];

export function SmsScanner() {
  const {
    message,
    setMessage,
    senderId,
    setSenderId,
    validationError,
    setValidationError,
    pasteNotice,
    isScanning,
    activeResult,
    activeOriginalText,
    submitSmsScan,
    handlePaste,
    handleClear,
  } = useSmsScan();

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
          <h1 className="cs-title-page">SMS Fraud &amp; Smishing Detector</h1>
          <p className="cs-subtitle-page mt-1">
            Analyze pasted SMS messages for fake KYC updates, electricity disconnection threats,
            FASTag/delivery scams, UPI lures, and suspicious links — no SMS inbox access required.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>No Inbox Access · Local Analysis</span>
        </span>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7D8587]">Synthetic SMS Samples:</span>
        {SMS_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setSenderId(ex.senderId);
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
          submitSmsScan();
        }}
        aria-label="SMS Fraud Scanner Form"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        <div className="border-b border-[#142629] px-3.5 py-2.5">
          <label htmlFor="sms-sender-id" className="mb-1 block text-[10.5px] text-[#8A9496]">
            Optional SMS Sender ID / Phone Number (Sender ID alone does not prove legitimacy)
          </label>
          <input
            id="sms-sender-id"
            type="text"
            value={senderId}
            onChange={(e) => setSenderId(e.target.value)}
            placeholder="e.g. AD-SBIBNK or +919876543210"
            className="cs-mono-meta cs-scanner-field w-full max-w-sm rounded-md border bg-[#060C0E] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
          />
        </div>

        <div className="p-3.5">
          <label htmlFor="sms-message-input" className="sr-only">
            Paste SMS message content
          </label>
          <textarea
            id="sms-message-input"
            rows={4}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste suspicious SMS text here..."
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
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze SMS</span>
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
          <h2 className="cs-card-title mb-2">SMS Smishing Inspection Scope</h2>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Covers banking KYC suspension lures, electricity disconnection threats, FASTag /
                e-Challan notices, India Post delivery scams, and fake government scheme payouts.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Routine payment confirmation alerts and official &ldquo;Never share OTP&rdquo;
                advisories remain low risk.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
