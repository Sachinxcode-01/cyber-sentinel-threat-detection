'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, FileCode2 } from 'lucide-react';
import { StatusBadge } from '@/components/ui/status-badge';
import type { CommunicationAssessment } from '@/core/detection/types';
import type { AuthMechanismStatus } from '@/core/email/types';

function authBadge(status: AuthMechanismStatus) {
  if (status === 'reported-pass') return { tone: 'primary' as const, label: 'Reported pass' };
  if (status === 'reported-fail' || status === 'permerror') {
    return { tone: 'critical' as const, label: status === 'reported-fail' ? 'Reported fail' : 'Permerror' };
  }
  if (status === 'softfail' || status === 'temperror') {
    return { tone: 'caution' as const, label: status };
  }
  return { tone: 'neutral' as const, label: status === 'unavailable' ? 'Unavailable' : status };
}

export function EmailHeaderInspector({
  assessment,
}: {
  assessment: CommunicationAssessment;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const summary = assessment.parsedEmailSummary;
  const sender = assessment.senderAssessment;
  const auth = assessment.emailAuthentication;

  const spfMeta = authBadge(auth?.spf.status ?? 'unavailable');
  const dkimMeta = authBadge(auth?.dkim.status ?? 'unavailable');
  const dmarcMeta = authBadge(auth?.dmarc.status ?? 'unavailable');

  const rows: Array<{
    key: string;
    label: string;
    value: string;
    note: string;
    badge?: { tone: 'primary' | 'critical' | 'caution' | 'neutral'; label: string };
  }> = [
    {
      key: 'from',
      label: 'From',
      value: sender?.maskedSenderAddress ?? (summary?.fromRaw || 'Unavailable'),
      note: 'Reported sender identity (local part masked)',
    },
    {
      key: 'reply-to',
      label: 'Reply-To',
      value: sender?.maskedReplyToAddress ?? (summary?.replyToRaw || 'Unavailable'),
      note: 'Response destination',
    },
    {
      key: 'return-path',
      label: 'Return-Path',
      value: sender?.returnPathRegistrableDomain
        ? `*@${sender.returnPathRegistrableDomain}`
        : summary?.returnPathRaw || 'Unavailable',
      note: 'Reported bounce domain',
    },
    {
      key: 'subject',
      label: 'Subject',
      value: summary?.subject || 'Unavailable',
      note: 'Decoded email subject',
    },
    {
      key: 'date',
      label: 'Date',
      value: summary?.dateRaw || 'Unavailable',
      note: 'Reported timestamp',
    },
    {
      key: 'message-id',
      label: 'Message-ID',
      value: summary?.messageIdSanitized || 'Unavailable',
      note: 'Sanitized identifier',
    },
    {
      key: 'spf',
      label: 'SPF',
      value: auth?.spf.domain ? `Scope: ${auth.spf.domain}` : 'Reported header check',
      note: 'Reported authentication status',
      badge: spfMeta,
    },
    {
      key: 'dkim',
      label: 'DKIM',
      value: auth?.dkim.domain ? `Selector/Domain: ${auth.dkim.domain}` : 'Reported header check',
      note: 'Reported signature status',
      badge: dkimMeta,
    },
    {
      key: 'dmarc',
      label: 'DMARC',
      value: auth?.dmarc.domain ? `From: ${auth.dmarc.domain}` : 'Reported header check',
      note: 'Reported policy status',
      badge: dmarcMeta,
    },
    {
      key: 'received',
      label: 'Received',
      value:
        summary && summary.receivedHops.length > 0
          ? `${summary.receivedHops.length} routing hop${summary.receivedHops.length === 1 ? '' : 's'} reported`
          : 'Unavailable',
      note: 'Reported relay hops (no location or identity inferred)',
    },
  ];

  const handleCopy = async (key: string, val: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {}
  };

  return (
    <section aria-label="Email Header Inspector" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCode2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Email Header Inspector</h2>
        </div>

        <button
          type="button"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          {showAdvanced ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {showAdvanced ? 'Hide' : 'Inspect'} Parsed Headers ({summary?.headers.length ?? 0})
          </span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#182628]">
        <table className="w-full min-w-135 border-collapse text-left text-[11.5px]">
          <thead className="border-b border-[#182628] bg-[#070E10] text-[10.5px] uppercase tracking-wider text-[#8A9496]">
            <tr>
              <th className="px-3 py-2 font-medium">Header</th>
              <th className="px-3 py-2 font-medium">Value / Status</th>
              <th className="px-3 py-2 font-medium">Context</th>
              <th className="px-3 py-2 text-right font-medium">Copy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#132022] bg-[#081012]">
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="cs-mono-meta whitespace-nowrap px-3 py-2 font-medium text-[#37E5DB]">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-[#E6EBEB]">
                  <div className="flex flex-wrap items-center gap-2">
                    {row.badge && (
                      <StatusBadge tone={row.badge.tone}>{row.badge.label}</StatusBadge>
                    )}
                    <span className="cs-mono-meta break-all">{row.value}</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-[#9A9E9F]">{row.note}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    aria-label={`Copy sanitized ${row.label} value`}
                    onClick={() => void handleCopy(row.key, row.value)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#1B2C2F] bg-[#0B1416] text-[#8A9496] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                  >
                    {copiedKey === row.key ? (
                      <Check className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdvanced && (
        <div className="mt-3 space-y-2.5 rounded-lg border border-[#182628] bg-[#060C0E] p-3">
          {summary && summary.receivedHops.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-[11px] font-medium text-[#E6EBEB]">
                Reported Routing Hops (Sanitized)
              </h3>
              <ul className="space-y-1 text-[10.5px] text-[#9A9E9F]">
                {summary.receivedHops.map((hop) => (
                  <li key={hop.index} className="cs-mono-meta break-all">
                    #{hop.index}: {hop.fromHost ?? 'unknown'} → {hop.byHost ?? 'unknown'}
                    {hop.timestamp ? ` (${hop.timestamp})` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary && summary.headers.length > 0 ? (
            <div>
              <h3 className="mb-1.5 text-[11px] font-medium text-[#E6EBEB]">
                Sanitized Header List
              </h3>
              <div className="max-h-48 space-y-1 overflow-y-auto pr-1 text-[10.5px]">
                {summary.headers.map((h, idx) => (
                  <p key={`${h.name}-${idx}`} className="cs-mono-meta break-all text-[#B8C0C1]">
                    <span className="text-[#37E5DB]">{h.name}:</span> {h.sanitizedValue}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[#8A9496]">
              No raw RFC 5322 headers were provided in this submission.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
