'use client';

import { useMemo, useState } from 'react';
import { Copy, CreditCard, Eye, EyeOff, Link2, ShieldAlert, Wifi } from 'lucide-react';
import { defangUrl } from '@/core/security/safe-url';
import type { QrSecurityAssessment } from '@/core/qr/qr-analyzer';
import { describeUpiForDisplay, UPI_REFUND_SAFETY_NOTE } from '@/core/qr/upi-parser';
import { maskSensitiveValue } from '@/core/qr/payload-classifier';
import type { QRDecodedResult } from '@/core/image/types';
import { cn } from '@/lib/utils';

interface QrPayloadInspectorProps {
  decoded: QRDecodedResult;
  assessment: QrSecurityAssessment;
}

/**
 * Decoded-content inspection (§20–§24). Payloads render as safe text only —
 * never as executable links. Sensitive values are masked by default and
 * revealed only on explicit user action (per-viewer, never persisted).
 */
export function QrPayloadInspector({ decoded, assessment }: QrPayloadInspectorProps) {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const upiDisplay = useMemo(
    () => (assessment.upi ? describeUpiForDisplay(assessment.upi.info) : null),
    [assessment.upi],
  );

  const copyRaw = async () => {
    try {
      await navigator.clipboard.writeText(decoded.rawPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section aria-label="Decoded QR content" className="cs-card p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="cs-card-title flex items-center gap-2">
          {assessment.payloadType === 'upi-payment' ? (
            <CreditCard className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          ) : assessment.payloadType === 'wifi' ? (
            <Wifi className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          ) : (
            <Link2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          )}
          <span>{assessment.label}</span>
        </h3>
        <span className="cs-mono-meta text-[10px] text-[#7D8587]">
          via {decoded.decodingMethod}
        </span>
      </div>

      {assessment.isActionOriented && (
        <p className="mb-3 flex items-start gap-2 rounded-md border border-[#3F3412] bg-[#26200D] px-3 py-2 text-[11.5px] leading-relaxed text-[#FDE68A]" role="note">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            This QR code contains an action-oriented instruction. CyberSentinel shows it as inert
            text and has not performed any action.
          </span>
        </p>
      )}

      {/* UPI inspection */}
      {assessment.payloadType === 'upi-payment' && assessment.upi && upiDisplay && (
        <div className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
          <h4 className="mb-2 text-[12px] font-medium text-[#E6EBEB]">
            Payment details encoded in the QR (unverified)
          </h4>
          <dl className="grid grid-cols-1 gap-1.5 text-[12px] sm:grid-cols-2">
            {upiDisplay.payeeName && (
              <div>
                <dt className="text-[10.5px] text-[#7D8587]">Reported payee name</dt>
                <dd className="text-[#E6EBEB]">{upiDisplay.payeeName}</dd>
              </div>
            )}
            {upiDisplay.payeeAddressMasked && (
              <div>
                <dt className="text-[10.5px] text-[#7D8587]">Reported payee address (masked)</dt>
                <dd className="cs-mono-meta text-[#E6EBEB]">{upiDisplay.payeeAddressMasked}</dd>
              </div>
            )}
            {upiDisplay.amountLabel && (
              <div>
                <dt className="text-[10.5px] text-[#7D8587]">Requested amount</dt>
                <dd className="cs-mono-meta text-[#E6EBEB]">{upiDisplay.amountLabel}</dd>
              </div>
            )}
            {assessment.upi.info.transactionRef && (
              <div>
                <dt className="text-[10.5px] text-[#7D8587]">Transaction ref (encoded)</dt>
                <dd className="cs-mono-meta truncate text-[#E6EBEB]">{assessment.upi.info.transactionRef}</dd>
              </div>
            )}
            {assessment.upi.info.transactionNote && (
              <div className="sm:col-span-2">
                <dt className="text-[10.5px] text-[#7D8587]">Transaction note (encoded)</dt>
                <dd className="text-[#E6EBEB]">{assessment.upi.info.transactionNote}</dd>
              </div>
            )}
          </dl>
          {assessment.upi.warnings.length > 0 && (
            <ul className="mt-2 space-y-1">
              {assessment.upi.warnings.map((w) => (
                <li key={w} className="flex items-start gap-1.5 text-[11px] text-[#F59E0B]">
                  <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 rounded-md border border-[#1B3A3C] bg-[#0D2123] px-3 py-2 text-[11px] leading-relaxed text-[#9AE6DF]">
            {UPI_REFUND_SAFETY_NOTE}
          </p>
          <p className="mt-2 text-[10px] text-[#7D8587]">
            Payee name and address are copied from the payload itself — they are not verified
            identity. Official reference:{' '}
            <span className="cs-mono-meta">npci.org.in/what-we-do/upi/faqs</span>
          </p>
        </div>
      )}

      {/* Wi-Fi masked view */}
      {assessment.payloadType === 'wifi' && assessment.wifiMasked && (
        <div className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
          <dl className="grid grid-cols-1 gap-1.5 text-[12px] sm:grid-cols-3">
            <div>
              <dt className="text-[10.5px] text-[#7D8587]">Network (SSID)</dt>
              <dd className="text-[#E6EBEB]">{assessment.wifiMasked.ssid ?? '(hidden)'}</dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-[#7D8587]">Security</dt>
              <dd className="text-[#E6EBEB]">{assessment.wifiMasked.securityType}</dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-[#7D8587]">Password</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{assessment.wifiMasked.passwordMasked}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* Contact / action masked views */}
      {assessment.payloadType === 'contact' && assessment.contactMasked && (
        <div className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081114] p-3 text-[12px]">
          {assessment.contactMasked.name && (
            <p className="text-[#E6EBEB]">{assessment.contactMasked.name}</p>
          )}
          {assessment.contactMasked.organization && (
            <p className="text-[#9A9E9F]">{assessment.contactMasked.organization}</p>
          )}
          {assessment.contactMasked.maskedIdentifiers.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {assessment.contactMasked.maskedIdentifiers.map((id) => (
                <li key={id} className="cs-mono-meta text-[11px] text-[#9A9E9F]">
                  {id}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {assessment.actionMasked && (
        <p className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081114] px-3 py-2 text-[12px] text-[#E6EBEB]">
          <span className="cs-mono-meta">{assessment.actionMasked.maskedValue}</span>
          {assessment.actionMasked.extra && (
            <span className="mt-1 block text-[11px] text-[#9A9E9F]">{assessment.actionMasked.extra}</span>
          )}
        </p>
      )}

      {/* URL defanged view */}
      {assessment.payloadType === 'url' && assessment.urlAnalysis && (
        <div className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
          <p className="mb-1 text-[10.5px] uppercase tracking-wider text-[#8A9496]">
            Destination (defanged — never opened)
          </p>
          <p className="cs-mono-meta break-all text-[12px] text-[#E6EBEB]">
            {defangUrl(assessment.urlAnalysis.parsed.defangedUrl)}
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
            <div>
              <dt className="text-[#7D8587]">Registrable domain</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">
                {assessment.urlAnalysis.parsed.registrableDomain ?? '(none)'}
              </dd>
            </div>
            <div>
              <dt className="text-[#7D8587]">Protocol</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{assessment.urlAnalysis.protocolInfo.protocol}</dd>
            </div>
          </dl>
          {assessment.urlAnalysis.findings.length > 0 && (
            <ul className="mt-2 space-y-1">
              {assessment.urlAnalysis.findings.slice(0, 3).map((f) => (
                <li key={f.id} className="text-[11px] text-[#F59E0B]">
                  {f.title}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[10.5px] text-[#7D8587]">
            External reputation lookup is optional and consent-gated from the report actions — the
            destination is never visited automatically.
          </p>
        </div>
      )}

      {/* Plain text / unknown safe view */}
      {(assessment.payloadType === 'plain-text' || assessment.payloadType === 'unknown') && (
        <p className="mb-3 max-h-32 overflow-auto whitespace-pre-wrap rounded-lg border border-[#1B2D30] bg-[#081114] px-3 py-2 text-[12px] leading-relaxed text-[#C5CDCE]">
          {decoded.rawPayload.length > 800
            ? decoded.rawPayload.slice(0, 800) + '…'
            : decoded.rawPayload}
        </p>
      )}

      {/* Raw reveal (explicit user action only) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowRaw((s) => !s)}
          aria-pressed={showRaw}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          {showRaw ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{showRaw ? 'Hide raw payload' : 'Reveal raw payload'}</span>
        </button>
        <button
          type="button"
          onClick={() => void copyRaw()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          aria-live="polite"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copied ? 'Copied' : 'Copy payload'}</span>
        </button>
        <span className="text-[10px] text-[#7D8587]">
          Masked display: {maskSensitiveValue(decoded.rawPayload.slice(0, 24), 'generic')}…
        </span>
      </div>

      {showRaw && (
        <pre
          className={cn(
            'cs-mono-meta mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-[#482610] bg-[#1A1206] p-3 text-[11px] leading-relaxed text-[#FDE68A]',
          )}
          aria-label="Raw decoded payload (treat as untrusted plain text)"
        >
          {decoded.rawPayload}
        </pre>
      )}
    </section>
  );
}
