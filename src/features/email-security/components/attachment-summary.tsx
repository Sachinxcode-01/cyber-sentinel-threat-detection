import { Paperclip, ShieldAlert } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { AttachmentIndicator } from '@/core/email/types';

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Unknown';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AttachmentSummary({
  attachments,
}: {
  attachments: AttachmentIndicator[];
}) {
  return (
    <section aria-label="Attachment Metadata Summary" className="cs-card p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Attachment Metadata Summary</h2>
        </div>
        <span className="cs-mono-meta text-[10.5px] text-[#7D8587]">
          {attachments.length} attachment{attachments.length === 1 ? '' : 's'}
        </span>
      </div>

      <p className="mb-3 rounded-lg border border-[#1B2D30] bg-[#081012] p-2.5 text-[11px] text-[#B8C0C1]">
        Attachment metadata assessment only — file contents have not been verified for malware.
        CyberSentinel never executes, extracts, or uploads attachment payloads.
      </p>

      {attachments.length === 0 ? (
        <p className="text-[12px] text-[#9A9E9F]">
          No MIME attachment headers were detected in this email submission.
        </p>
      ) : (
        <div className="space-y-2.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="cs-mono-meta font-medium text-[#FBFBFB]">{att.filename}</span>
                <RiskBadge level={att.riskLevel} />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3 text-[10.5px] text-[#8A9496]">
                <span>Extension: {att.extension}</span>
                <span>Declared MIME: {att.declaredMimeType}</span>
                <span>Declared Size: {formatBytes(att.declaredSizeBytes)}</span>
              </div>
              {att.warnings.length > 0 && (
                <ul className="mt-2 space-y-1 text-[11px] text-[#FDE047]">
                  {att.warnings.map((w) => (
                    <li key={w} className="flex items-start gap-1.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
