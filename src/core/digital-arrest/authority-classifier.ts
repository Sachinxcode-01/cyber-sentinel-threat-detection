import authorityRegistryJson from '@/data/digital-arrest/authority-registry.json';
import {
  detectEducationalContext,
  detectProtectiveGuidance,
} from '@/core/detection/classifier';
import { normalizeTextForDetection } from '@/core/detection/normalizer';
import type {
  AuthorityClaimMatch,
  AuthorityInspectionResult,
  AuthorityRegistryEntry,
} from '@/core/digital-arrest/types';

export const AUTHORITY_REGISTRY: readonly AuthorityRegistryEntry[] =
  authorityRegistryJson as AuthorityRegistryEntry[];

export const OFFICER_VERIFICATION_DISCLAIMER =
  'CyberSentinel analyzes message and situational indicators only. It cannot verify whether any caller, badge number, warrant PDF, or officer identity is genuine.';

function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAliasPattern(alias: string): RegExp {
  const hasNonAscii = /[^\x00-\x7F]/.test(alias);
  const escaped = escapeRegex(alias).replace(/\s+/g, '\\s+');
  return hasNonAscii ? new RegExp(escaped, 'i') : new RegExp(`\\b${escaped}\\b`, 'i');
}

/**
 * Classifies government, law enforcement, and courier authority references
 * with protective and educational context guards so ordinary references
 * are never treated as active scams.
 */
export function classifyAuthorityReferences(
  rawText: string,
  options: { hasCoerciveSignals?: boolean } = {},
): AuthorityInspectionResult {
  const { normalized } = normalizeTextForDetection(rawText);
  const hasProtective = detectProtectiveGuidance(normalized);
  const hasEducational = detectEducationalContext(normalized);
  const hasCoercive = Boolean(options.hasCoerciveSignals);

  const matches: AuthorityClaimMatch[] = [];
  for (const entry of AUTHORITY_REGISTRY) {
    const matchedAliases = entry.aliases.filter((alias) =>
      buildAliasPattern(alias).test(normalized),
    );
    if (matchedAliases.length === 0) continue;

    let contextClassification: AuthorityClaimMatch['contextClassification'] = 'ambiguous-reference';
    if (hasCoercive) {
      contextClassification = 'coercive-impersonation';
    } else if (hasProtective || hasEducational) {
      contextClassification = 'protective-or-educational';
    }

    matches.push({
      entry,
      matchedAliases,
      contextClassification,
    });
  }

  return {
    matches,
    hasCoerciveImpersonation: matches.some(
      (m) => m.contextClassification === 'coercive-impersonation',
    ),
    hasOrdinaryOrEducationalReference: matches.some(
      (m) =>
        m.contextClassification === 'protective-or-educational' ||
        m.contextClassification === 'ambiguous-reference',
    ),
    officerIdentityVerificationPossible: false,
    disclaimer: OFFICER_VERIFICATION_DISCLAIMER,
  };
}
