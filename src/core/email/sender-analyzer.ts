import {
  analyzeReplyToAndReturnPath,
  extractEmailAddressParts,
} from '@/core/email/reply-to-analyzer';
import type { SenderAssessment, SenderIdentityMismatch } from '@/core/email/types';
import { maskEmailAddress } from '@/core/security/redaction';
import { analyzeBrandImpersonation } from '@/core/url/brand-similarity';
import { parseDomainComponents } from '@/core/url/domain-parser';
import { inspectUnicodeHostname } from '@/core/url/unicode-inspector';
import { TRUSTED_BRANDS } from '@/data/trusted-domains';

const EMBEDDED_EMAIL_IN_NAME_RE = /[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/i;

/**
 * Evaluates email sender display name, address, registrable domain, Reply-To,
 * Return-Path, brand claims, and Unicode homograph risk using Phase 03 domain tools.
 */
export function analyzeSenderIdentity(params: {
  fromRaw: string;
  replyToRaw?: string;
  returnPathRaw?: string;
  subject?: string;
  bodyText?: string;
}): SenderAssessment {
  const fromParts = extractEmailAddressParts(params.fromRaw);
  const replyParts = extractEmailAddressParts(params.replyToRaw ?? '');
  const returnParts = extractEmailAddressParts(params.returnPathRaw ?? '');

  const mismatches: SenderIdentityMismatch[] = [];
  const claimedOrganizations: string[] = [];
  const unicodeNotes: string[] = [];

  let isOfficialVerifiedSenderDomain = false;
  let verifiedOrganizationName: string | null = null;
  let hasUnicodeDomain = false;

  if (fromParts.domain) {
    const domainInfo = parseDomainComponents(fromParts.domain, false);
    const unicodeInfo = inspectUnicodeHostname(fromParts.domain, fromParts.domain);
    hasUnicodeDomain = unicodeInfo.isPunycode || unicodeInfo.hasNonAscii;
    unicodeNotes.push(...unicodeInfo.warnings);

    if (
      unicodeInfo.hasMixedScriptLabels ||
      unicodeInfo.confusableMatches.length > 0 ||
      unicodeInfo.hasBidiChars ||
      unicodeInfo.hasInvisibleChars
    ) {
      mismatches.push({
        kind: 'unicode-sender-domain',
        severity: 'high',
        title: 'Deceptive Unicode or mixed-script characters in sender domain',
        explanation:
          unicodeInfo.explanation ??
          `Sender domain (${fromParts.domain}) uses mixed scripts or visually confusable characters.`,
        contextualNote: 'Verify the sender address character-by-character or contact the organization via its official site.',
      });
    }

    const brandEval = analyzeBrandImpersonation(domainInfo, unicodeInfo.unicodeHostname, '');
    isOfficialVerifiedSenderDomain = brandEval.isOfficialVerifiedDomain;
    verifiedOrganizationName = brandEval.matchedOfficialOrganization;

    for (const match of brandEval.matches) {
      mismatches.push({
        kind: 'brand-domain-impersonation',
        severity: 'high',
        title: `Sender domain resembles ${match.organization}`,
        explanation: match.explanation,
        contextualNote: `Verified official domains for ${match.organization}: ${match.officialDomains.join(', ')}.`,
      });
      break;
    }
  }

  // Check if display name embeds a different email address (spoofing trick)
  if (fromParts.displayName && fromParts.domain) {
    const embeddedEmail = EMBEDDED_EMAIL_IN_NAME_RE.exec(fromParts.displayName);
    if (embeddedEmail?.[1]) {
      const embeddedDomain = embeddedEmail[1].toLowerCase();
      if (embeddedDomain !== fromParts.domain && embeddedDomain !== fromParts.registrableDomain) {
        mismatches.push({
          kind: 'display-name-email-spoof',
          severity: 'high',
          title: 'Display name contains a different email address',
          explanation: `Sender display name embeds an address at "${embeddedDomain}", while the actual sending domain is "${fromParts.domain}".`,
          contextualNote: 'Attackers frequently place a trusted email address inside the display name field.',
        });
      }
    }
  }

  // Check organization claims in display name (or subject) against actual sender domain
  const claimSource = `${fromParts.displayName ?? ''} ${params.subject ?? ''}`.toLowerCase();
  for (const brand of TRUSTED_BRANDS) {
    const matchesDisplayOrSubject =
      claimSource.includes(brand.organization.toLowerCase()) ||
      brand.aliases.some((alias) => {
        if (alias.length < 3) return false;
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(claimSource);
      });

    if (matchesDisplayOrSubject) {
      if (!claimedOrganizations.includes(brand.organization)) {
        claimedOrganizations.push(brand.organization);
      }
      if (fromParts.domain) {
        const matchesOfficial = brand.domains.some(
          (d) =>
            fromParts.registrableDomain === d ||
            fromParts.domain === d ||
            fromParts.domain?.endsWith(`.${d}`),
        );
        if (!matchesOfficial) {
          const inDisplayName = Boolean(
            fromParts.displayName &&
              (fromParts.displayName.toLowerCase().includes(brand.organization.toLowerCase()) ||
                brand.aliases.some((a) => {
                  if (a.length < 3) return false;
                  const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  return new RegExp(`\\b${escaped}\\b`, 'i').test(fromParts.displayName ?? '');
                })),
          );
          if (inDisplayName) {
            mismatches.push({
              kind: 'display-name-brand-claim',
              severity: 'high',
              title: `Display name claims ${brand.organization} from unverified domain`,
              explanation: `Display name references ${brand.organization}, but sender domain is "${fromParts.registrableDomain ?? fromParts.domain}" rather than an official domain (${brand.domains.join(', ')}).`,
              contextualNote:
                'Always check the domain after "@" rather than trusting the display name alone.',
            });
          } else if (
            params.bodyText &&
            /\b(?:kyc|otp|pin|password|suspended|blocked|verify|refund|urgent)\b/i.test(
              params.bodyText,
            )
          ) {
            mismatches.push({
              kind: 'body-org-domain-mismatch',
              severity: 'suspicious',
              title: `Subject/message references ${brand.organization} from unrelated sender domain`,
              explanation: `Message references ${brand.organization} with account/action language, while sender domain is "${fromParts.registrableDomain ?? fromParts.domain}".`,
              contextualNote:
                'Organizations may occasionally use third-party vendor domains for newsletters, but urgent account alerts should originate from verified official domains.',
            });
          }
          break;
        }
      }
    }
  }

  const replyEval = analyzeReplyToAndReturnPath({
    senderRegistrableDomain: fromParts.registrableDomain,
    replyToRegistrableDomain: replyParts.registrableDomain,
    returnPathRegistrableDomain: returnParts.registrableDomain,
  });

  mismatches.push(...replyEval.mismatches);

  return {
    displayName: fromParts.displayName,
    senderAddress: fromParts.address,
    maskedSenderAddress: fromParts.address ? maskEmailAddress(fromParts.address) : null,
    senderDomain: fromParts.domain,
    registrableDomain: fromParts.registrableDomain,
    replyToAddress: replyParts.address,
    maskedReplyToAddress: replyParts.address ? maskEmailAddress(replyParts.address) : null,
    replyToDomain: replyParts.domain,
    replyToRegistrableDomain: replyParts.registrableDomain,
    returnPathAddress: returnParts.address,
    returnPathDomain: returnParts.domain,
    returnPathRegistrableDomain: returnParts.registrableDomain,
    claimedOrganizations,
    isOfficialVerifiedSenderDomain,
    verifiedOrganizationName,
    hasUnicodeDomain,
    unicodeNotes: Array.from(new Set(unicodeNotes)),
    replyToDiffers: replyEval.replyToDiffers,
    returnPathDiffers: replyEval.returnPathDiffers,
    mismatches,
    limitations: [
      'Sender verification relies on curated reference domains and submitted header fields; CyberSentinel does not perform live DNS/SMTP verification.',
      'Display names and unauthenticated From headers can be spoofed.',
    ],
  };
}
