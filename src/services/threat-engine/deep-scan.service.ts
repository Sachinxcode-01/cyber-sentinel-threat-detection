import { getIntelligenceRuntimeConfig } from '@/config/intelligence.config';
import {
  analyzeThreat,
  deriveCommunicationCategories,
  type AnalyzeThreatOptions,
  type AnalyzeThreatOutcome,
} from '@/core/detection/engine';
import { buildManipulationIndicators } from '@/core/detection/detectors/social-engineering.detector';
import type {
  DetectionModuleStatus,
  ExtractedIocs,
  ScanReputationSummary,
} from '@/core/detection/types';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import {
  buildPlainEnglishExplanations,
  calculateExplainableScore,
  calculateHybridScore,
  computeThreatVectorScores,
} from '@/core/scoring/scoring-engine';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { runApkAnalyzerEngine } from '@/services/threat-engine/apk-analyzer.engine';
import { runFinancialVerifierEngine } from '@/services/threat-engine/financial-verifier.engine';
import { runNlpCoercionEngine } from '@/services/threat-engine/nlp-coercion.engine';
import { runUrlReputationEngine } from '@/services/threat-engine/url-reputation.engine';

export type DeepScanOutcome = AnalyzeThreatOutcome;

/**
 * Multi-layered parallel threat detection orchestrator for `/api/scan`.
 * Runs local deterministic analysis first, then fans out all 4 specialized engines
 * (URL & RDAP, APK & MalwareBazaar, NLP Coercion, Financial Verifier) in parallel.
 */
export async function runDeepThreatScan(
  rawContent: string,
  options: AnalyzeThreatOptions & {
    consentExternalIntel?: boolean;
    signal?: AbortSignal;
    fetchImpl?: FetchLike;
  } = {},
): Promise<DeepScanOutcome> {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const baseOutcome = analyzeThreat(rawContent, options);
  if (!baseOutcome.success) {
    return baseOutcome;
  }

  const base = baseOutcome.data;
  const env = getIntelligenceRuntimeConfig();

  const [urlRes, apkRes, nlpRes, finRes] = await Promise.allSettled([
    runUrlReputationEngine({
      scan: base,
      env,
      consentExternalIntel: options.consentExternalIntel,
      signal: options.signal,
      fetchImpl: options.fetchImpl,
    }),
    runApkAnalyzerEngine({
      scan: base,
      env,
      consentExternalIntel: options.consentExternalIntel,
      signal: options.signal,
      fetchImpl: options.fetchImpl,
    }),
    runNlpCoercionEngine(base),
    runFinancialVerifierEngine({
      scan: base,
      env,
      signal: options.signal,
      fetchImpl: options.fetchImpl,
    }),
  ]);

  const urlOut = urlRes.status === 'fulfilled' ? urlRes.value : null;
  const apkOut = apkRes.status === 'fulfilled' ? apkRes.value : null;
  const nlpOut = nlpRes.status === 'fulfilled' ? nlpRes.value : null;
  const finOut = finRes.status === 'fulfilled' ? finRes.value : null;

  const extraFindings = [
    ...(urlOut?.findings ?? []),
    ...(apkOut?.findings ?? []),
    ...(finOut?.findings ?? []),
  ];

  const allLocalFindings = [...base.findings, ...extraFindings];
  const providerResults = urlOut?.providerResults ?? [];

  const scoring =
    providerResults.length > 0
      ? calculateHybridScore(
          allLocalFindings,
          providerResults,
          base.extractedUrls[0] ?? 'submitted-url',
        )
      : calculateExplainableScore(allLocalFindings);

  const mergedIocs: ExtractedIocs = {
    urls: base.extractedIocs?.urls ?? base.extractedUrls,
    domains: urlOut && urlOut.domains.length > 0 ? urlOut.domains : (base.extractedIocs?.domains ?? []),
    upiIds: base.extractedIocs?.upiIds ?? [],
    bankAccounts: base.extractedIocs?.bankAccounts ?? [],
    ifscCodes: base.extractedIocs?.ifscCodes ?? [],
    cryptoAddresses:
      finOut && finOut.updatedCryptoAddresses.length > 0
        ? finOut.updatedCryptoAddresses
        : (base.extractedIocs?.cryptoAddresses ?? []),
    phoneNumbers: base.extractedIocs?.phoneNumbers ?? [],
    claimedAgencies: base.extractedIocs?.claimedAgencies ?? [],
    badgeOrCaseNumbers: base.extractedIocs?.badgeOrCaseNumbers ?? [],
    apkPermissions: base.extractedIocs?.apkPermissions ?? [],
    c2Webhooks: base.extractedIocs?.c2Webhooks ?? [],
    suspiciousIps: base.extractedIocs?.suspiciousIps ?? [],
    sha256Hashes:
      apkOut && apkOut.checkedHashes.length > 0
        ? Array.from(new Set([...(base.extractedIocs?.sha256Hashes ?? []), ...apkOut.checkedHashes]))
        : (base.extractedIocs?.sha256Hashes ?? []),
  };

  const vectorScores = computeThreatVectorScores(
    scoring.scoreContributions,
    scoring.deduplicatedFindings,
  );
  const explanations = buildPlainEnglishExplanations(
    scoring.deduplicatedFindings,
    scoring.contextualModifiers,
    mergedIocs,
  );
  const recommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: base.urlDetails.length > 0,
  });

  const moduleStatuses: DetectionModuleStatus[] = [
    urlOut?.status ?? {
      moduleId: 'url-reputation',
      label: 'URL & Domain Reputation Engine',
      mode: 'heuristic-fallback',
      detail: 'Fallback to local URL heuristics.',
    },
    apkOut?.status ?? {
      moduleId: 'apk-analyzer',
      label: 'APK & MalwareBazaar Analyzer',
      mode: 'heuristic-fallback',
      detail: 'Fallback to local APK heuristics.',
    },
    nlpOut?.status ?? {
      moduleId: 'nlp-coercion',
      label: 'NLP Digital Arrest & Coercion Classifier',
      mode: 'local-deterministic',
      detail: 'Completed local multilingual coercion analysis.',
    },
    finOut?.status ?? {
      moduleId: 'financial-verifier',
      label: 'Financial & Payment Handle Verifier',
      mode: 'heuristic-fallback',
      detail: 'Fallback to local financial handle verification.',
    },
  ];

  let reputation: ScanReputationSummary | undefined = base.reputation;
  if (base.urlDetails.length > 0 && providerResults.length > 0) {
    const listed = providerResults.filter((p) => p.status === 'listed');
    const checked = providerResults.some(
      (p) => p.status === 'listed' || p.status === 'no-match',
    );
    const categories = Array.from(new Set(listed.flatMap((l) => l.threatCategories)));
    reputation = {
      assessmentStatus: checked ? 'complete' : 'unavailable',
      coverageLabel: checked
        ? 'Local structural + RDAP & external threat-intel checks completed'
        : 'Local structural & RDAP checks completed (external threat feeds unavailable)',
      providers: providerResults,
      distinctThreatCategories: categories,
      hasListedThreat: listed.length > 0,
      checkedAt: new Date().toISOString(),
      coverage: {
        localStructural: 'completed',
        domainAnalysis: 'completed',
        unicodeInspection: 'completed',
        assessmentStatus: checked ? 'complete' : 'unavailable',
        coverageLabel: checked ? 'Hybrid local + external' : 'Local + heuristic fallback',
      },
    };
  }

  const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(1, Math.round((finishedAt - startedAt) * 100) / 100);

  const updatedCommunicationAssessment = base.communicationAssessment
    ? {
        ...base.communicationAssessment,
        categories: deriveCommunicationCategories(scoring.deduplicatedFindings),
        findings: scoring.deduplicatedFindings,
        manipulationIndicators: buildManipulationIndicators(scoring.deduplicatedFindings),
        coverage: {
          ...base.communicationAssessment.coverage,
          externalReputation:
            providerResults.length > 0
              ? providerResults.some((p) => p.status === 'listed' || p.status === 'no-match')
                ? ('completed' as const)
                : ('partial' as const)
              : options.consentExternalIntel === false && base.urlDetails.length > 0
                ? ('declined' as const)
                : base.communicationAssessment.coverage.externalReputation,
        },
      }
    : undefined;

  return {
    success: true,
    data: {
      ...base,
      riskScore: scoring.riskScore,
      riskLevel: scoring.riskLevel,
      categories: scoring.categories,
      findings: scoring.deduplicatedFindings,
      scoreContributions: scoring.scoreContributions,
      contextualModifiers: scoring.contextualModifiers,
      recommendations,
      vectorScores,
      explanations,
      extractedIocs: mergedIocs,
      moduleStatuses,
      reputation,
      communicationAssessment: updatedCommunicationAssessment,
      durationMs,
    },
  };
}
