import { IMPERSONATION_RULES } from '@/core/detection/rules/impersonation.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { TRUSTED_BRANDS } from '@/data/trusted-domains';
import type { FullUrlAnalysisResult } from '@/core/url/types';

/**
 * Evaluates brand, government, customer-support, and organization impersonation cues
 * across communication text, cross-referencing extracted URL domain analyses.
 */
export function runImpersonationDetector(
  ctx: DetectorContext,
  urlAnalyses: FullUrlAnalysisResult[] = [],
): DetectionFinding[] {
  const findings = evaluateTextRules(IMPERSONATION_RULES, ctx);

  if (ctx.hasProtectiveGuidance || ctx.hasEducationalContext) {
    return findings;
  }

  // Detect brand claim in message paired with a non-official unverified link
  if (urlAnalyses.length > 0) {
    const hasImperativeOrThreat =
      /\b(?:kyc|verify|update|suspended|blocked|login|signin|refund|claim|otp|pin|password|urgent|urgently|immediately|support|pay|fee|parcel|deliver)\b/i.test(
        ctx.normalized,
      );

    if (hasImperativeOrThreat) {
      for (const brand of TRUSTED_BRANDS) {
        const mentionedAlias = brand.aliases.find((alias) => {
          if (alias.length < 3) return false;
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const re = new RegExp(`\\b${escaped}\\b`, 'i');
          return re.test(ctx.normalized);
        });
        if (!mentionedAlias) continue;

        const hasOfficialLink = urlAnalyses.some((ua) =>
          brand.domains.some(
            (d) =>
              ua.domainInfo.registrableDomain === d ||
              ua.domainInfo.hostname === d ||
              ua.domainInfo.hostname.endsWith(`.${d}`),
          ),
        );
        const hasForeignLink = urlAnalyses.some(
          (ua) =>
            ua.parsed.valid &&
            !brand.domains.some(
              (d) =>
                ua.domainInfo.registrableDomain === d ||
                ua.domainInfo.hostname === d ||
                ua.domainInfo.hostname.endsWith(`.${d}`),
            ),
        );

        if (!hasOfficialLink && hasForeignLink) {
          findings.push({
            id: `IMP-BRAND-${brand.brand}`,
            ruleId: 'IMP-BRAND-001',
            ruleVersion: '2026.12.0-phase04',
            signalGroup: 'brand-impersonation',
            category: 'phishing',
            communicationCategory:
              brand.category === 'Government Services'
                ? 'government-impersonation'
                : 'banking-phishing',
            title: `Message references ${brand.organization} with non-official link`,
            description: `Text mentions "${mentionedAlias}" (${brand.organization}) alongside action/account language, while embedded links do not match verified domains (${brand.domains.join(', ')}).`,
            evidence: `${brand.organization} -> ${urlAnalyses[0]?.parsed.defangedUrl ?? ''}`.slice(0, 140),
            severity: 'high',
            weight: Math.max(SIGNAL_WEIGHTS['brand-impersonation'], 14),
          });
          break;
        }
      }
    }
  }

  return findings;
}
