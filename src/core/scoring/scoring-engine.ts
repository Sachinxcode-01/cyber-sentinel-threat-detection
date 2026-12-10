import type {
  ContextualModifier,
  DetectionFinding,
  ExtractedIocs,
  RiskLevel,
  ScoreContribution,
  ThreatCategory,
  ThreatVectorScores,
} from '@/core/detection/types';
import { evaluateCommunicationContextualModifiers } from '@/core/scoring/contextual-scoring';
import {
  aggregateSignalContributions,
  deduplicateFindings,
} from '@/core/scoring/deduplication';
import { buildReputationFindings } from '@/core/scoring/reputation-scoring';
import { classifyRiskScore } from '@/core/scoring/risk-levels';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';

export interface ScoringOutcome {
  riskScore: number;
  riskLevel: RiskLevel;
  categories: ThreatCategory[];
  deduplicatedFindings: DetectionFinding[];
  scoreContributions: ScoreContribution[];
  contextualModifiers: ContextualModifier[];
}

/**
 * Deterministic, explainable heuristic scoring engine.
 * Aggregates deduplicated signal groups, applies bounded contextual combinations,
 * and clamps the final indicator-based risk score to [0, 100].
 */
export function calculateExplainableScore(rawFindings: DetectionFinding[]): ScoringOutcome {
  const deduplicatedFindings = deduplicateFindings(rawFindings);
  const scoreContributions = aggregateSignalContributions(deduplicatedFindings);
  const groups = new Set(scoreContributions.map((c) => c.signalGroup));

  const contextualModifiers: ContextualModifier[] = [];

  // Combination 1: Digital Arrest pattern (Authority + Coercion/Arrest + Financial/Urgency)
  if (
    groups.has('authority-impersonation') &&
    (groups.has('arrest-threat') || groups.has('coercive-isolation')) &&
    (groups.has('financial-demand') || groups.has('artificial-urgency') || groups.has('fear-manipulation'))
  ) {
    contextualModifiers.push({
      id: 'mod-digital-arrest-combo',
      label: 'Coercive Digital Arrest Pattern',
      bonusWeight: 15,
      reason:
        'Combines claimed legal/police authority with arrest or video-call isolation threats and pressure to pay or comply immediately.',
      categories: ['digital-arrest', 'social-engineering'],
    });
  }

  // Combination 2: Active Phishing pattern (Credential ask or account threat + deceptive/unusual URL or urgency)
  if (
    (groups.has('credential-solicitation') || groups.has('account-threat')) &&
    (groups.has('deceptive-domain') ||
      groups.has('suspicious-url-structure') ||
      groups.has('shortened-url') ||
      groups.has('dangerous-url-scheme') ||
      groups.has('artificial-urgency'))
  ) {
    contextualModifiers.push({
      id: 'mod-phishing-combo',
      label: 'Credential & Link Phishing Combination',
      bonusWeight: 12,
      reason:
        'Pairs sensitive account/credential pressure with urgency or an unverified/deceptive link.',
      categories: ['phishing', 'deceptive-url'],
    });
  }

  // Combination 3: Malicious app sideloading pressure
  if (
    (groups.has('apk-installation') || groups.has('risky-permissions') || groups.has('security-bypass')) &&
    (groups.has('artificial-urgency') ||
      groups.has('account-threat') ||
      groups.has('financial-demand') ||
      groups.has('remote-access'))
  ) {
    contextualModifiers.push({
      id: 'mod-app-sideload-combo',
      label: 'High-Risk App Installation Pressure',
      bonusWeight: 15,
      reason:
        'Combines sideloaded APK or sensitive permissions with urgency, security bypass, or financial pressure.',
      categories: ['malicious-application'],
    });
  }

  // Combination 4: Remote access + financial/credential/authority coercion
  if (
    groups.has('remote-access') &&
    (groups.has('financial-demand') ||
      groups.has('credential-solicitation') ||
      groups.has('authority-impersonation'))
  ) {
    contextualModifiers.push({
      id: 'mod-remote-takeover-combo',
      label: 'Coercive Remote-Access Takeover Risk',
      bonusWeight: 15,
      reason:
        'Pairs screen-sharing/remote-control instructions with financial, credential, or authority claims.',
      categories: ['malicious-application', 'social-engineering'],
    });
  }

  // Combination 5: Verified External Threat Listing + local deceptive URL / credential pressure
  if (
    groups.has('external-threat-intelligence') &&
    (groups.has('deceptive-domain') ||
      groups.has('apk-installation') ||
      groups.has('credential-solicitation'))
  ) {
    contextualModifiers.push({
      id: 'mod-verified-threat-corroboration',
      label: 'Verified Threat Listing Corroborated by Structural Signals',
      bonusWeight: 20,
      reason:
        'Fresh external threat-intelligence listing is corroborated by deceptive URL structure, impersonation, or sideloading signals.',
      categories: ['deceptive-url', 'phishing'],
    });
  }

  contextualModifiers.push(...evaluateCommunicationContextualModifiers(groups));

  const baseSum = scoreContributions.reduce((acc, c) => acc + c.appliedWeight, 0);
  const modifierSum = Math.min(
    25,
    contextualModifiers.reduce((acc, m) => acc + m.bonusWeight, 0),
  );
  const riskScore = Math.max(0, Math.min(100, Math.round(baseSum + modifierSum)));
  const riskLevel = classifyRiskScore(riskScore);

  const categoryTotals = new Map<ThreatCategory, number>();
  for (const contrib of scoreContributions) {
    categoryTotals.set(
      contrib.category,
      (categoryTotals.get(contrib.category) ?? 0) + contrib.appliedWeight,
    );
  }
  const categories = Array.from(categoryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  if (categories.length === 0) {
    categories.push('unknown');
  }

  return {
    riskScore,
    riskLevel,
    categories,
    deduplicatedFindings,
    scoreContributions,
    contextualModifiers,
  };
}

/**
 * Explainable hybrid risk scoring combining local structural/heuristic evidence
 * with fresh external threat-intelligence listings.
 * Policy:
 * - A fresh, verified provider match for malware or phishing triggers at least
 *   a High Risk classification (>= 70), or Critical Risk (>= 82) when corroborated
 *   by multiple threat categories or local deceptive indicators.
 * - Unavailable/error/no-match providers never subtract or inflate risk.
 */
export function calculateHybridScore(
  localFindings: DetectionFinding[],
  reputationResults: ReputationResult[],
  evidenceDefangedUrl: string,
  nowMs = Date.now(),
): ScoringOutcome {
  const { findings: repFindings, hasFreshListing, distinctCategories } =
    buildReputationFindings(reputationResults, evidenceDefangedUrl, nowMs);

  const outcome = calculateExplainableScore([...localFindings, ...repFindings]);

  if (!hasFreshListing) {
    return outcome;
  }

  const hasLocalStrongSignals = localFindings.some(
    (f) => f.severity === 'high' || f.severity === 'critical',
  );
  const policyFloor = distinctCategories.length > 1 || hasLocalStrongSignals ? 82 : 70;

  if (outcome.riskScore < policyFloor) {
    const adjustedScore = policyFloor;
    return {
      ...outcome,
      riskScore: adjustedScore,
      riskLevel: classifyRiskScore(adjustedScore),
    };
  }

  return outcome;
}

/**
 * Computes normalized 0-100 confidence scores across 5 major threat vectors
 * from deduplicated score contributions and findings.
 */
export function computeThreatVectorScores(
  scoreContributions: ScoreContribution[],
  findings: DetectionFinding[],
): ThreatVectorScores {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  let phishing = 0;
  let urlDeception = 0;
  let authorityCoercion = 0;
  let maliciousApp = 0;
  let socialEngineering = 0;

  for (const contrib of scoreContributions) {
    const g = contrib.signalGroup;
    if (
      g === 'credential-solicitation' ||
      g === 'account-threat' ||
      g === 'brand-impersonation' ||
      g === 'sender-impersonation' ||
      g === 'reply-to-mismatch' ||
      g === 'authentication-anomaly' ||
      g === 'delivery-scam' ||
      g === 'bec-indicator' ||
      contrib.category === 'phishing'
    ) {
      phishing += contrib.appliedWeight * 2.5;
    }

    if (
      g === 'deceptive-domain' ||
      g === 'dangerous-url-scheme' ||
      g === 'suspicious-url-structure' ||
      g === 'shortened-url' ||
      g === 'newly-registered-domain' ||
      (g === 'external-threat-intelligence' &&
        (contrib.category === 'deceptive-url' || contrib.category === 'phishing'))
    ) {
      urlDeception += contrib.appliedWeight * 2.5;
    }

    if (
      g === 'authority-impersonation' ||
      g === 'arrest-threat' ||
      g === 'coercive-isolation' ||
      g === 'secrecy-pressure' ||
      g === 'fear-manipulation' ||
      contrib.category === 'digital-arrest'
    ) {
      authorityCoercion += contrib.appliedWeight * 2.0;
    }

    if (
      g === 'apk-installation' ||
      g === 'security-bypass' ||
      g === 'risky-permissions' ||
      g === 'remote-access' ||
      g === 'permission-combo' ||
      g === 'third-party-app-store' ||
      g === 'c2-webhook' ||
      g === 'app-identity-concern' ||
      g === 'apk-static-config' ||
      g === 'attachment-risk' ||
      (g === 'external-threat-intelligence' && contrib.category === 'malicious-application')
    ) {
      maliciousApp += contrib.appliedWeight * 2.0;
    }

    if (
      g === 'artificial-urgency' ||
      g === 'unsolicited-lure' ||
      g === 'financial-demand' ||
      g === 'financial-handle-coercion' ||
      g === 'crypto-scam-indicator' ||
      g === 'coercive-isolation' ||
      g === 'secrecy-pressure' ||
      g === 'fear-manipulation' ||
      g === 'payment-redirection' ||
      g === 'employment-scam' ||
      g === 'investment-scam' ||
      g === 'support-impersonation' ||
      g === 'reward-manipulation' ||
      g === 'verification-avoidance' ||
      g === 'trust-exploitation'
    ) {
      socialEngineering += contrib.appliedWeight * 1.8;
    }
  }

  for (const f of findings) {
    if (f.ruleId === 'APK-MB-001') {
      maliciousApp = Math.max(maliciousApp, 80);
    }
    if (f.signalGroup === 'c2-webhook') {
      maliciousApp += 15;
    }
  }

  return {
    phishing: clamp(phishing),
    urlDeception: clamp(urlDeception),
    authorityCoercion: clamp(authorityCoercion),
    maliciousApp: clamp(maliciousApp),
    socialEngineering: clamp(socialEngineering),
  };
}

/**
 * Produces concise, plain-English explanations ("Why Flagged") summarizing
 * the highest-impact findings, newly registered domains, and contextual combinations.
 */
export function buildPlainEnglishExplanations(
  findings: DetectionFinding[],
  modifiers: ContextualModifier[],
  iocs?: ExtractedIocs,
): string[] {
  const explanations: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || seen.has(cleaned)) return;
    seen.add(cleaned);
    explanations.push(cleaned);
  };

  if (iocs) {
    for (const d of iocs.domains) {
      if (d.newlyRegistered && d.ageDays !== null) {
        pushUnique(
          `Domain ${d.domain} was registered only ${d.ageDays} day${d.ageDays === 1 ? '' : 's'} ago (< 30 days).`,
        );
      }
    }
  }

  const orderedFindings = [...findings].sort((a, b) => b.weight - a.weight);
  for (const f of orderedFindings) {
    pushUnique(`${f.title}: ${f.description}`);
    if (explanations.length >= 6) break;
  }

  for (const mod of modifiers) {
    if (explanations.length >= 8) break;
    pushUnique(`${mod.label}: ${mod.reason}`);
  }

  if (iocs && explanations.length < 8) {
    if (iocs.claimedAgencies.length > 0) {
      pushUnique(`Claims authority from ${iocs.claimedAgencies.join(', ')}.`);
    }
    if (iocs.upiIds.length > 0 || iocs.cryptoAddresses.some((c) => c.flagged)) {
      pushUnique('Extracts direct payment handles (UPI, bank/IFSC, or crypto wallet) under pressure.');
    }
  }

  return explanations;
}
