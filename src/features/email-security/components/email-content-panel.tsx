import { ShieldCheck } from 'lucide-react';
import type { DetectionFinding } from '@/core/detection/types';
import { MessageInspector } from '@/features/phishing/components/message-inspector';

export function EmailContentPanel({
  originalText,
  findings,
  scanId,
  convertedFromHtml,
}: {
  originalText: string;
  findings: DetectionFinding[];
  scanId: string;
  convertedFromHtml: boolean;
}) {
  return (
    <div className="space-y-2">
      {convertedFromHtml && (
        <div className="flex items-center gap-2 rounded-lg border border-[#193335] bg-[#0B1618] px-3 py-2 text-[11px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            HTML email body was safely converted to inert plain text — scripts, tracking pixels, and
            remote images/fonts were blocked.
          </span>
        </div>
      )}
      <MessageInspector
        originalText={originalText}
        findings={findings}
        scanId={scanId}
        title="Email Body Content & Evidence Highlights"
      />
    </div>
  );
}
