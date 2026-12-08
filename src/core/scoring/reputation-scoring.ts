import type {
  DetectionFinding,
  ScanReputationSummary,
  ScanResult,
  ThreatCategory,
} from '@/core/detection/types';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { calculateHybridScore } from '@/core/scoring/scoring-engine';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import type { ReputationAggregationOutput } from '@/services/intelligence/reputation-aggregator';

export function isReputationResultFresh(result: ReputationResult, nowMs = Date.now()): boolean {
  if (!result.checkedAt) return false;
  if (!result.expiresAt) return true;
  const expiresMs = Date.parse(result.expiresAt);
  return Number.isFinite(expiresMs) && expiresMs > nowMs;
}

function mapProviderThreatToCategory(categories: string[]): ThreatCategory {
  const joined = categories.join(' ').toLowerCase();
  if (joined.includes('malware') || joined.includes('harmful') || joined.includes('unwanted')) {
    return 'malicious-application';
  }
  if (joined.includes('phishing') || joined.includes('social engineering')) {
    return 'phishing';
  }
  return 'deceptive-url';
}

/**
 * Converts fresh, verified external provider listings into deduplicated detection findings.
 * - Never creates findings for no-match, unavailable, rate-limited, error, or expired records.
 * - Deduplicates multiple providers listing the same URL/threat while preserving all sources.
 */
export function buildReputationFindings(
  results: ReputationResult[],
  evidenceDefangedUrl: string,
  nowMs = Date.now(),
): { findings: DetectionFinding[]; hasFreshListing: boolean; distinctCategories: string[] } {
  const freshListings = results.filter(
    (r) => r.status === 'listed' && isReputationResultFresh(r, nowMs),
  );

  if (freshListings.length === 0) {
    return { findings: [], hasFreshListing: false, distinctCategories: [] };
  }

  const allCategories = new Set<string>();
  const providerNames: string[] = [];

  for (const item of freshListings) {
    providerNames.push(item.providerName);
    for (const cat of item.threatCategories) {
      allCategories.add(cat);
    }
  }

  const distinctCategories = Array.from(allCategories);
  const category = mapProviderThreatToCategory(distinctCategories);

  // Single deduplicated finding combining all matching verified providers so
  // multiple providers reporting the same URL do not double-penalize the score.
  const findings: DetectionFinding[] = [
    {
      id: 'EXT-INTEL-1',
      ruleId: 'INTEL-001',
      signalGroup: 'external-threat-intelligence',
      category,
      title: `Verified threat listing (${distinctCategories.join(', ') || 'Threat Listed'})`,
      description: `Confirmed active threat-list match from ${providerNames.join(' & ')}. Sources are retained separately for transparency while scoring avoids duplicate provider penalties.`,
      evidence: evidenceDefangedUrl,
      severity: distinctCategories.length > 1 ? 'critical' : 'high',
      weight: SIGNAL_WEIGHTS['external-threat-intelligence'],
    },
  ];

  return {
    findings,
    hasFreshListing: true,
    distinctCategories,
  };
}

/**
 * Integrates external reputation results into an existing local ScanResult without
 * creating duplicate scan records.
 */
export function mergeReputationIntoScanResult(
  scanResult: ScanResult,
  reputationOutput: ReputationAggregationOutput,
  nowMs = Date.now(),
): ScanResult {
  const localFindings = scanResult.findings.filter(
    (f) => f.signalGroup !== 'external-threat-intelligence',
  );
  const evidenceUrl = scanResult.extractedUrls[0] ?? 'submitted-url';

  const hybrid = calculateHybridScore(
    localFindings,
    reputationOutput.providers,
    evidenceUrl,
    nowMs,
  );

  const recommendations = buildSafetyRecommendations({
    categories: hybrid.categories,
    riskLevel: hybrid.riskLevel,
    findings: hybrid.deduplicatedFindings,
    hasUrls: scanResult.urlDetails.length > 0,
  });

  const reputationSummary: ScanReputationSummary = {
    assessmentStatus: reputationOutput.assessmentStatus,
    coverageLabel: reputationOutput.coverageLabel,
    providers: reputationOutput.providers,
    distinctThreatCategories: reputationOutput.distinctThreatCategories,
    hasListedThreat: reputationOutput.hasListedThreat,
    checkedAt: reputationOutput.checkedAt,
    coverage: {
      localStructural: scanResult.urlDetails.length > 0 ? 'completed' : 'skipped',
      domainAnalysis: scanResult.urlDetails.length > 0 ? 'completed' : 'skipped',
      unicodeInspection: scanResult.urlDetails.length > 0 ? 'completed' : 'skipped',
      assessmentStatus: reputationOutput.assessmentStatus,
      coverageLabel: reputationOutput.coverageLabel,
    },
  };

  const mergedLimitations = Array.from(
    new Set([
      ...scanResult.limitations.filter((l) => !l.includes('Phase 02')),
      ...reputationOutput.limitations,
    ]),
  );

  return {
    ...scanResult,
    riskScore: hybrid.riskScore,
    riskLevel: hybrid.riskLevel,
    categories: hybrid.categories,
    findings: hybrid.deduplicatedFindings,
    scoreContributions: hybrid.scoreContributions,
    contextualModifiers: hybrid.contextualModifiers,
    recommendations,
    reputation: reputationSummary,
    limitations: mergedLimitations,
  };
}

