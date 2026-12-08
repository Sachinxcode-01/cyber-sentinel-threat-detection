import {
  classifyInputType,
  detectEducationalContext,
  detectProtectiveGuidance,
} from '@/core/detection/classifier';
import {
  runApplicationDetector,
  extractApkIndicators,
} from '@/core/detection/detectors/application.detector';
import { runDigitalArrestDetector } from '@/core/detection/detectors/digital-arrest.detector';
import { extractCoercionEntities } from '@/core/detection/detectors/entity-extractor';
import { extractAndVerifyFinancialHandles } from '@/core/detection/detectors/financial-verifier';
import { runPhishingDetector } from '@/core/detection/detectors/phishing.detector';
import { runSocialEngineeringDetector } from '@/core/detection/detectors/social-engineering.detector';
import { runUrlDetector } from '@/core/detection/detectors/url.detector';
import { normalizeTextForDetection } from '@/core/detection/normalizer';
import type {
  DetectorContext,
  ExtractedIocs,
  InputTypePreference,
  ScannerMode,
  ScanResult,
} from '@/core/detection/types';
import { extractUrlsWithSpans } from '@/core/detection/url-extractor';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';
import {
  buildPlainEnglishExplanations,
  calculateExplainableScore,
  computeThreatVectorScores,
} from '@/core/scoring/scoring-engine';
import { validateScanInput } from '@/core/security/input-validation';
import { redactSensitiveText } from '@/core/security/redaction';
import { truncateSafely } from '@/core/security/sanitization';

export const PHASE03_LIMITATIONS: readonly string[] = [
  'Heuristic indicator assessment only — risk scores reflect matched structural, linguistic, and optional reputation patterns, not a statistical probability of fraud.',
  'External URL reputation lookups are strictly optional, require explicit user consent, and may be unavailable or disabled without affecting local analysis.',
  'CyberSentinel never visits, crawls, renders, or follows redirects on submitted URLs; TLS certificates and live page content are not inspected.',
  'False positives (e.g., genuine urgent alerts or unfamiliar legitimate domains) and false negatives remain possible.',
  'Primary rule coverage targets English messages and common South Asian / Indian scam terminology.',
];

let scanCounter = 0;

function createScanId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `cs-${globalThis.crypto.randomUUID().slice(0, 12)}`;
  }
  scanCounter += 1;
  return `cs-${Date.now().toString(36)}-${scanCounter}`;
}

export interface AnalyzeThreatOptions {
  mode?: ScannerMode;
  inputType?: InputTypePreference;
  /** Optional explicit timestamp override for deterministic tests. */
  analyzedAt?: string;
}

export type AnalyzeThreatOutcome =
  | { success: true; data: ScanResult }
  | { success: false; code: 'INVALID_INPUT'; error: string };

/**
 * Pure, deterministic Phase 02 threat detection pipeline.
 * Never touches browser DOM, localStorage, or external network destinations.
 */
export function analyzeThreat(
  rawContent: string,
  options: AnalyzeThreatOptions = {},
): AnalyzeThreatOutcome {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mode = options.mode ?? 'unified';
  const inputTypePref = options.inputType ?? 'auto';

  const validated = validateScanInput(rawContent, mode, inputTypePref);
  if (!validated.success) {
    return {
      success: false,
      code: 'INVALID_INPUT',
      error: validated.error,
    };
  }

  const original = validated.data.content;
  const extractedUrls = extractUrlsWithSpans(original);
  const inputType = classifyInputType(original, extractedUrls, inputTypePref, mode);
  const { normalized, offsetMap } = normalizeTextForDetection(original);
  const hasProtectiveGuidance = detectProtectiveGuidance(normalized);
  const hasEducationalContext = detectEducationalContext(normalized);

  const ctx: DetectorContext = {
    original,
    normalized,
    offsetMap,
    inputType,
    mode,
    extractedUrls,
    hasProtectiveGuidance,
    hasEducationalContext,
  };

  const urlOutput = runUrlDetector(ctx);
  const initialFindings = [
    ...runPhishingDetector(ctx),
    ...urlOutput.findings,
    ...runDigitalArrestDetector(ctx),
    ...runApplicationDetector(ctx),
    ...runSocialEngineeringDetector(ctx),
  ];

  const hasUrgencyOrCoercionContext = initialFindings.some((f) =>
    f.signalGroup === 'artificial-urgency' ||
    f.signalGroup === 'arrest-threat' ||
    f.signalGroup === 'coercive-isolation' ||
    f.signalGroup === 'authority-impersonation' ||
    f.signalGroup === 'financial-demand' ||
    f.signalGroup === 'account-threat',
  );

  const coercionEntities = extractCoercionEntities(original);
  const financialOut = extractAndVerifyFinancialHandles(
    original,
    hasUrgencyOrCoercionContext,
    hasProtectiveGuidance || hasEducationalContext,
  );
  const apkIndicators = extractApkIndicators(original);

  const rawFindings = [...initialFindings, ...financialOut.findings];
  const scoring = calculateExplainableScore(rawFindings);
  const extractedUrlsList = urlOutput.urlDetails.map((u) => u.rawDefanged);

  const uniqueDomains = Array.from(
    new Set(
      urlOutput.urlAnalyses
        .map((a) => a.domainInfo.registrableDomain)
        .filter((d): d is string => Boolean(d)),
    ),
  );

  const extractedIocs: ExtractedIocs = {
    urls: extractedUrlsList,
    domains: uniqueDomains.map((domain) => ({
      domain,
      ageDays: null,
      createdAt: null,
      rdapStatus: 'skipped',
      newlyRegistered: false,
    })),
    upiIds: financialOut.upiIds,
    bankAccounts: financialOut.bankAccounts,
    ifscCodes: financialOut.ifscCodes,
    cryptoAddresses: financialOut.cryptoAddresses,
    phoneNumbers: coercionEntities.phoneNumbers,
    claimedAgencies: coercionEntities.claimedAgencies,
    badgeOrCaseNumbers: coercionEntities.badgeOrCaseNumbers,
    apkPermissions: apkIndicators.permissions,
    c2Webhooks: apkIndicators.c2Webhooks,
    suspiciousIps: apkIndicators.suspiciousIps,
    sha256Hashes: apkIndicators.sha256Hashes,
  };

  const vectorScores = computeThreatVectorScores(
    scoring.scoreContributions,
    scoring.deduplicatedFindings,
  );
  const explanations = buildPlainEnglishExplanations(
    scoring.deduplicatedFindings,
    scoring.contextualModifiers,
    extractedIocs,
  );

  const recommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: urlOutput.urlDetails.length > 0,
  });

  const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(1, Math.round((finishedAt - startedAt) * 100) / 100);

  const hasUrls = urlOutput.urlDetails.length > 0;
  const result: ScanResult = {
    scanId: createScanId(),
    engineVersion: SCORING_ENGINE_VERSION,
    rulesVersion: RULES_VERSION,
    inputType,
    riskScore: scoring.riskScore,
    riskLevel: scoring.riskLevel,
    categories: scoring.categories,
    findings: scoring.deduplicatedFindings,
    scoreContributions: scoring.scoreContributions,
    contextualModifiers: scoring.contextualModifiers,
    recommendations,
    extractedUrls: extractedUrlsList,
    urlDetails: urlOutput.urlDetails,
    urlAnalyses: urlOutput.urlAnalyses,
    detectedLanguageHints: coercionEntities.languageHints,
    vectorScores,
    explanations,
    extractedIocs,
    reputation: hasUrls
      ? {
          assessmentStatus: 'local-only',
          coverageLabel: 'Local structural, domain & Unicode analysis completed (external lookup not run)',
          providers: [],
          distinctThreatCategories: [],
          hasListedThreat: false,
          checkedAt: null,
          coverage: {
            localStructural: 'completed',
            domainAnalysis: 'completed',
            unicodeInspection: 'completed',
            assessmentStatus: 'local-only',
            coverageLabel: 'Local analysis only',
          },
        }
      : undefined,
    analyzedAt: options.analyzedAt ?? new Date().toISOString(),
    durationMs,
    limitations: [...PHASE03_LIMITATIONS],
    analyzedContentPreview: truncateSafely(redactSensitiveText(original), 180),
  };

  return { success: true, data: result };
}
