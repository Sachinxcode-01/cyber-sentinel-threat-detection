import type {
  DetectionFinding,
  RiskLevel,
  SafetyRecommendation,
  ThreatCategory,
} from '@/core/detection/types';
import { getCatalogRecommendationsForCategories } from '@/data/safety-recommendations';

export function buildSafetyRecommendations(params: {
  categories: ThreatCategory[];
  riskLevel: RiskLevel;
  findings: DetectionFinding[];
  hasUrls: boolean;
}): SafetyRecommendation[] {
  const signalGroups = new Set(params.findings.map((f) => f.signalGroup));

  return getCatalogRecommendationsForCategories(params.categories, params.riskLevel, {
    hasUrl: params.hasUrls,
    hasRemoteAccess: signalGroups.has('remote-access'),
    hasApk:
      signalGroups.has('apk-installation') ||
      signalGroups.has('security-bypass') ||
      signalGroups.has('risky-permissions'),
    hasCredentialAsk: signalGroups.has('credential-solicitation'),
    hasFinancialDemand: signalGroups.has('financial-demand') || signalGroups.has('financial-handle-coercion'),
    hasSuspiciousAttachment: signalGroups.has('attachment-risk'),
    hasSenderImpersonation:
      signalGroups.has('sender-impersonation') ||
      signalGroups.has('brand-impersonation') ||
      signalGroups.has('reply-to-mismatch'),
    hasPaymentRedirection:
      signalGroups.has('payment-redirection') || signalGroups.has('bec-indicator'),
  });
}
