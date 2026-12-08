'use client';

import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Check, Copy, Eye, FileWarning } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { DetectionFinding, RiskLevel } from '@/core/detection/types';
import { maskSensitiveEvidence } from '@/core/security/sensitive-data-redaction';
import { defangPreviewText } from '@/core/security/safe-url';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

export type EvidenceLegendCategory =
  | 'all'
  | 'credential'
  | 'financial'
  | 'urgency'
  | 'authority'
  | 'url'
  | 'remote-access';

const CATEGORY_META: Record<
  Exclude<EvidenceLegendCategory, 'all'>,
  { label: string; badgeClass: string }
> = {
  credential: {
    label: 'Credential Request',
    badgeClass: 'border-[#5B2127] bg-[#2B1215] text-[#FCA5A5]',
  },
  financial: {
    label: 'Financial Pressure',
    badgeClass: 'border-[#523514] bg-[#24180A] text-[#FBBF24]',
  },
  urgency: {
    label: 'Urgency / Fear',
    badgeClass: 'border-[#4D3B12] bg-[#211A0A] text-[#FDE047]',
  },
  authority: {
    label: 'Impersonation / Authority',
    badgeClass: 'border-[#4E2814] bg-[#24130B] text-[#FDBA74]',
  },
  url: {
    label: 'Suspicious URL',
    badgeClass: 'border-[#1E3B3E] bg-[#0D1E20] text-[#37E5DB]',
  },
  'remote-access': {
    label: 'Remote Access / App',
    badgeClass: 'border-[#4A1C20] bg-[#2B1215] text-[#FDA4AF]',
  },
};

function classifyFindingLegend(f: DetectionFinding): Exclude<EvidenceLegendCategory, 'all'> {
  const g = f.signalGroup;
  if (g === 'credential-solicitation') return 'credential';
  if (
    g === 'financial-demand' ||
    g === 'financial-handle-coercion' ||
    g === 'crypto-scam-indicator' ||
    g === 'payment-redirection' ||
    g === 'investment-scam' ||
    g === 'employment-scam' ||
    g === 'unsolicited-lure' ||
    g === 'reward-manipulation'
  ) {
    return 'financial';
  }
  if (
    g === 'deceptive-domain' ||
    g === 'dangerous-url-scheme' ||
    g === 'suspicious-url-structure' ||
    g === 'shortened-url' ||
    g === 'newly-registered-domain'
  ) {
    return 'url';
  }
  if (
    g === 'remote-access' ||
    g === 'apk-installation' ||
    g === 'security-bypass' ||
    g === 'risky-permissions' ||
    g === 'attachment-risk'
  ) {
    return 'remote-access';
  }
  if (
    g === 'authority-impersonation' ||
    g === 'brand-impersonation' ||
    g === 'sender-impersonation' ||
    g === 'support-impersonation' ||
    g === 'trust-exploitation' ||
    g === 'bec-indicator'
  ) {
    return 'authority';
  }
  return 'urgency';
}

const HIGHLIGHT_CLASSES: Record<RiskLevel, string> = {
  low: 'border-b border-[#19C0BA]/70 bg-[#19C0BA]/12 text-[#EBF9F8]',
  caution: 'border-b border-[#EAB308]/80 bg-[#EAB308]/14 text-[#FEF9C3]',
  suspicious: 'border-b border-[#F59E0B]/85 bg-[#F59E0B]/16 text-[#FEF3C7]',
  high: 'border-b-2 border-[#F97316] bg-[#F97316]/18 text-[#FFEDD5]',
  critical: 'border-b-2 border-[#EF4444] bg-[#EF4444]/22 text-[#FEE2E2]',
};

const SEVERITY_ORDER: Record<RiskLevel, number> = {
  low: 0,
  caution: 1,
  suspicious: 2,
  high: 3,
  critical: 4,
};

interface HighlightSegment {
  text: string;
  findings: DetectionFinding[];
  primaryFinding?: DetectionFinding;
}

/**
 * Splits original text into non-overlapping atomic spans while preserving ALL
 * overlapping findings on each span so nothing is silently dropped.
 */
function buildAtomicOverlapSegments(
  text: string,
  findings: DetectionFinding[],
): HighlightSegment[] {
  if (!text) return [];
  const valid = findings.filter(
    (f): f is DetectionFinding & { startIndex: number; endIndex: number } =>
      typeof f.startIndex === 'number' &&
      typeof f.endIndex === 'number' &&
      f.startIndex >= 0 &&
      f.endIndex > f.startIndex &&
      f.endIndex <= text.length,
  );

  if (valid.length === 0) {
    return [{ text, findings: [] }];
  }

  const points = new Set<number>([0, text.length]);
  for (const f of valid) {
    points.add(f.startIndex);
    points.add(f.endIndex);
  }
  const sortedPoints = Array.from(points).sort((a, b) => a - b);
  const segments: HighlightSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]!;
    const end = sortedPoints[i + 1]!;
    if (end <= start) continue;

    const covering = valid
      .filter((f) => f.startIndex <= start && f.endIndex >= end)
      .sort(
        (a, b) =>
          SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] || b.weight - a.weight,
      );

    segments.push({
      text: text.slice(start, end),
      findings: covering,
      primaryFinding: covering[0],
    });
  }

  return segments;
}

interface MessageInspectorProps {
  originalText: string;
  findings: DetectionFinding[];
  scanId: string;
  title?: string;
}

export function MessageInspector({
  originalText,
  findings,
  scanId,
  title = 'Message Evidence Inspector',
}: MessageInspectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<EvidenceLegendCategory>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    () => findings[0]?.id ?? null,
  );
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useGSAP(
    () => {
      if (!containerRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-evidence-mark',
          { opacity: 0.45 },
          { opacity: 1, duration: 0.25, stagger: 0.02, ease: 'power1.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [scanId, activeCategory] },
  );

  const filteredFindings = useMemo(() => {
    if (activeCategory === 'all') return findings;
    return findings.filter((f) => classifyFindingLegend(f) === activeCategory);
  }, [findings, activeCategory]);

  const segments = useMemo(
    () => buildAtomicOverlapSegments(originalText, filteredFindings),
    [originalText, filteredFindings],
  );

  const selectedFinding =
    findings.find((f) => f.id === selectedFindingId) ?? filteredFindings[0] ?? findings[0] ?? null;

  const availableCategories = useMemo(() => {
    const counts = new Map<Exclude<EvidenceLegendCategory, 'all'>, number>();
    for (const f of findings) {
      const cat = classifyFindingLegend(f);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [findings]);

  const handleCopySafeSnippet = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    const sanitized = defangPreviewText(maskSensitiveEvidence(originalText)).slice(0, 800);
    try {
      await navigator.clipboard.writeText(sanitized);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section
      ref={containerRef}
      aria-label="Message Evidence Highlighting and Inspection"
      className="cs-card p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="cs-card-title">{title}</h2>
          <p className="mt-0.5 text-[11px] text-[#8A9496]">
            Rendered safely as inert plain text with defanged links and masked sensitive values. Click
            or press Enter on any highlight to inspect its explanation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopySafeSnippet()}
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] font-medium text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          {copiedSnippet ? (
            <>
              <Check className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
              <span>Copied Sanitized</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy Safe Snippet</span>
            </>
          )}
        </button>
      </div>

      {/* Category Legend / Filter Chips */}
      {availableCategories.length > 0 && (
        <div
          role="group"
          aria-label="Filter highlighted evidence by category"
          className="mb-3 flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            aria-pressed={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={cn(
              'rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              activeCategory === 'all'
                ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
            )}
          >
            All Evidence ({findings.length})
          </button>

          {availableCategories.map(([catKey, count]) => {
            const meta = CATEGORY_META[catKey];
            const active = activeCategory === catKey;
            return (
              <button
                key={catKey}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCategory(active ? 'all' : catKey)}
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                  active
                    ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                    : meta.badgeClass,
                )}
              >
                {meta.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Highlighted Plain-Text Viewer */}
        <div className="lg:col-span-7">
          <div
            dir="auto"
            className="cs-mono-meta whitespace-pre-wrap wrap-break-word rounded-lg border border-[#182628] bg-[#060C0E] p-3.5 text-[12.5px] leading-relaxed text-[#DDE4E4]"
          >
            {segments.map((seg, idx) => {
              const primary = seg.primaryFinding;
              if (!primary) {
                return <span key={idx}>{defangPreviewText(seg.text)}</span>;
              }
              const isSelected = seg.findings.some((f) => f.id === selectedFinding?.id);
              const safeSegText = defangPreviewText(maskSensitiveEvidence(seg.text));
              return (
                <mark
                  key={`${primary.id}-${idx}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect evidence: ${primary.title}`}
                  onClick={() => setSelectedFindingId(primary.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedFindingId(primary.id);
                    }
                  }}
                  className={cn(
                    'cs-evidence-mark cursor-pointer rounded-[3px] px-0.5 py-px transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB]',
                    HIGHLIGHT_CLASSES[primary.severity],
                    isSelected && 'ring-1 ring-[#37E5DB]',
                  )}
                >
                  {safeSegText}
                </mark>
              );
            })}
          </div>
        </div>

        {/* Click-to-Inspect Evidence Explanation Panel */}
        <div className="lg:col-span-5">
          {selectedFinding ? (
            <div className="flex h-full flex-col justify-between rounded-lg border border-[#193033] bg-[#081012] p-3.5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <RiskBadge level={selectedFinding.severity} />
                  <span className="cs-mono-meta text-[10.5px] text-[#37E5DB]">
                    {selectedFinding.ruleId} · +{selectedFinding.weight}w
                  </span>
                </div>

                <h3 className="text-[13px] font-medium text-[#FBFBFB]">
                  {selectedFinding.title}
                </h3>

                <p className="text-[11.5px] leading-relaxed text-[#B8C0C1]">
                  {selectedFinding.description}
                </p>

                <div className="rounded-md border border-[#152325] bg-[#050A0B] p-2.5">
                  <p className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#7D8587]">
                    <FileWarning className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                    <span>Matched Evidence (Sanitized)</span>
                  </p>
                  <p className="cs-mono-meta break-all text-[11px] text-[#E6EBEB]">
                    {defangPreviewText(selectedFinding.evidence)}
                  </p>
                </div>
              </div>

              {findings.length > 1 && (
                <div className="mt-3 border-t border-[#162325] pt-2.5">
                  <p className="mb-1.5 flex items-center gap-1 text-[10.5px] text-[#8A9496]">
                    <Eye className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                    <span>Jump between {findings.length} detected findings:</span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {findings.slice(0, 8).map((f, idx) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFindingId(f.id)}
                        className={cn(
                          'cs-mono-meta rounded border px-1.5 py-0.5 text-[10px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                          f.id === selectedFinding.id
                            ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                            : 'border-[#1A2A2C] bg-[#0B1416] text-[#9A9E9F] hover:text-[#E6EBEB]',
                        )}
                      >
                        #{idx + 1} {f.ruleId}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-[#182628] bg-[#081012] p-4 text-center text-[12px] text-[#9A9E9F]">
              No suspicious text spans were highlighted in this message.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
