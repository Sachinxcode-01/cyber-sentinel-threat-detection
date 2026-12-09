import type { DetectionFinding, ScoreContribution } from '@/core/detection/types';
import { SIGNAL_GROUP_LABELS } from '@/core/scoring/risk-weights';

const SEVERITY_RANK: Record<DetectionFinding['severity'], number> = {
  low: 0,
  caution: 1,
  suspicious: 2,
  high: 3,
  critical: 4,
};

const EQUIVALENT_SPAN_FAMILIES: Record<string, string> = {
  'remote-access': 'remote-support-span',
  'support-impersonation': 'remote-support-span',
  'arrest-threat': 'warrant-arrest-span',
  'authority-impersonation': 'warrant-arrest-span',
};

function spansOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

/**
 * Deduplicates findings sharing the same rule or overlapping text span and
 * aggregates capped contributions per `signalGroup` so correlated indicators
 * cannot inflate the risk score via duplicate counting.
 */
export function deduplicateFindings(findings: DetectionFinding[]): DetectionFinding[] {
  const deduped: DetectionFinding[] = [];
  const seenKey = new Set<string>();

  const sorted = [...findings].sort((a, b) => {
    const rankDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (rankDiff !== 0) return rankDiff;
    return b.weight - a.weight;
  });

  for (const item of sorted) {
    const spanKey =
      item.startIndex !== undefined && item.endIndex !== undefined
        ? `${item.signalGroup}:${item.startIndex}-${item.endIndex}`
        : `${item.signalGroup}:${item.ruleId}:${item.evidence.toLowerCase()}`;

    if (seenKey.has(spanKey)) {
      continue;
    }

    const family = EQUIVALENT_SPAN_FAMILIES[item.signalGroup];
    if (
      family &&
      item.startIndex !== undefined &&
      item.endIndex !== undefined &&
      deduped.some(
        (existing) =>
          EQUIVALENT_SPAN_FAMILIES[existing.signalGroup] === family &&
          existing.startIndex !== undefined &&
          existing.endIndex !== undefined &&
          spansOverlap(item.startIndex!, item.endIndex!, existing.startIndex, existing.endIndex),
      )
    ) {
      continue;
    }

    seenKey.add(spanKey);
    deduped.push(item);
  }

  return deduped;
}

export function aggregateSignalContributions(
  findings: DetectionFinding[],
): ScoreContribution[] {
  const byGroup = new Map<string, DetectionFinding[]>();

  for (const finding of findings) {
    const existing = byGroup.get(finding.signalGroup);
    if (existing) {
      existing.push(finding);
    } else {
      byGroup.set(finding.signalGroup, [finding]);
    }
  }

  const contributions: ScoreContribution[] = [];

  for (const [signalGroup, groupFindings] of byGroup.entries()) {
    const first = groupFindings[0];
    if (!first) continue;

    const meta = SIGNAL_GROUP_LABELS[signalGroup];
    const maxSingleWeight = Math.max(...groupFindings.map((f) => f.weight));
    // Multiple distinct findings in the same group add at most a small secondary bump, bounded by group cap.
    const rawWeight =
      maxSingleWeight + Math.max(0, groupFindings.length - 1) * Math.round(maxSingleWeight * 0.25);
    const cap = meta?.cap ?? maxSingleWeight;
    const appliedWeight = Math.min(cap, rawWeight);

    contributions.push({
      signalGroup,
      category: first.category,
      label: meta?.label ?? first.title,
      rawWeight,
      appliedWeight,
      capped: rawWeight > cap,
      findingIds: groupFindings.map((f) => f.id),
    });
  }

  return contributions.sort((a, b) => b.appliedWeight - a.appliedWeight);
}
