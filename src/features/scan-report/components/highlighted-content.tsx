'use client';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { DetectionFinding, RiskLevel } from '@/core/detection/types';
import { cn } from '@/lib/utils';

const HIGHLIGHT_CLASSES: Record<RiskLevel, string> = {
  low: 'border-b border-[#19C0BA]/70 bg-[#19C0BA]/12 text-[#EBF9F8]',
  caution: 'border-b border-[#EAB308]/80 bg-[#EAB308]/14 text-[#FEF9C3]',
  suspicious: 'border-b border-[#F59E0B]/85 bg-[#F59E0B]/16 text-[#FEF3C7]',
  high: 'border-b-2 border-[#F97316] bg-[#F97316]/18 text-[#FFEDD5]',
  critical: 'border-b-2 border-[#EF4444] bg-[#EF4444]/22 text-[#FEE2E2]',
};

interface Segment {
  text: string;
  finding?: DetectionFinding;
}

function buildSafeSegments(text: string, findings: DetectionFinding[]): Segment[] {
  if (!text) return [];

  const bounded = findings
    .filter(
      (f): f is DetectionFinding & { startIndex: number; endIndex: number } =>
        typeof f.startIndex === 'number' &&
        typeof f.endIndex === 'number' &&
        f.startIndex >= 0 &&
        f.endIndex > f.startIndex &&
        f.endIndex <= text.length,
    )
    .sort((a, b) => a.startIndex - b.startIndex || b.weight - a.weight);

  const segments: Segment[] = [];
  let cursor = 0;

  for (const finding of bounded) {
    if (finding.startIndex < cursor) {
      // Skip overlapping lower-priority match so every character renders once
      continue;
    }
    if (finding.startIndex > cursor) {
      segments.push({ text: text.slice(cursor, finding.startIndex) });
    }
    segments.push({
      text: text.slice(finding.startIndex, finding.endIndex),
      finding,
    });
    cursor = finding.endIndex;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

interface HighlightedContentProps {
  originalText: string;
  findings: DetectionFinding[];
}

/**
 * Safely renders user-submitted text as plain React text nodes with non-HTML
 * highlighted spans mapped by exact character offsets. Never uses dangerouslySetInnerHTML.
 */
export function HighlightedContent({ originalText, findings }: HighlightedContentProps) {
  const segments = buildSafeSegments(originalText, findings);

  return (
    <section aria-label="Submitted Content Highlight Inspection" className="cs-card p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Inspected Content &amp; Highlighted Evidence</h2>
        <span className="text-[10.5px] text-[#7D8587]">
          Rendered safely as plain text (hover or focus highlights for details)
        </span>
      </div>

      <TooltipProvider delayDuration={120}>
        <div
          dir="auto"
          className="cs-mono-meta whitespace-pre-wrap break-words rounded-[8px] border border-[#182628] bg-[#060C0E] p-3.5 text-[12.5px] leading-relaxed text-[#DDE4E4]"
        >
          {segments.map((seg, idx) => {
            if (!seg.finding) {
              return <span key={idx}>{seg.text}</span>;
            }
            const f = seg.finding;
            return (
              <Tooltip key={`${f.id}-${idx}`}>
                <TooltipTrigger asChild>
                  <mark
                    tabIndex={0}
                    aria-label={`${f.title}: ${seg.text}`}
                    className={cn(
                      'cursor-help rounded-[3px] px-0.5 py-0.25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#37E5DB]',
                      HIGHLIGHT_CLASSES[f.severity],
                    )}
                  >
                    {seg.text}
                  </mark>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs space-y-1">
                  <p className="font-medium text-[#37E5DB]">
                    {f.title} ({f.ruleId})
                  </p>
                  <p className="text-[11px] font-normal leading-snug text-[#C5CDCE]">
                    {f.description}
                  </p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>
    </section>
  );
}
