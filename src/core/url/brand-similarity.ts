import { skeletonizeLabel } from '@/core/url/unicode-inspector';
import type { BrandImpersonationMatch, BrandImpersonationResult, DomainParseInfo } from '@/core/url/types';
import {
  DECEPTIVE_PATH_KEYWORDS,
  TRUSTED_BRANDS,
  TRUSTED_DOMAIN_DATASET_META,
} from '@/data/trusted-domains';

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 99;

  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let currDiag = i - 1;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min((prev[j] ?? 0) + 1, (prev[j - 1] ?? 0) + 1, currDiag + cost);
      currDiag = temp;
    }
  }
  return prev[b.length] ?? 99;
}

function normalizeVisualSubstitutions(label: string): string {
  return skeletonizeLabel(label)
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/5/g, 's')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w');
}

export function analyzeBrandImpersonation(
  domainInfo: DomainParseInfo,
  unicodeHostname: string,
  path: string,
): BrandImpersonationResult {
  const { hostname, registrableDomain, subdomain, domainWithoutSuffix } = domainInfo;
  const lowerPath = path.toLowerCase();
  const hasCredentialPath = DECEPTIVE_PATH_KEYWORDS.some((kw) => lowerPath.includes(kw));

  for (const entry of TRUSTED_BRANDS) {
    const isOfficial = entry.domains.some(
      (d) => registrableDomain === d || hostname === d || hostname.endsWith(`.${d}`),
    );
    if (isOfficial) {
      return {
        isOfficialVerifiedDomain: true,
        matchedOfficialOrganization: entry.organization,
        matches: [],
        datasetVersion: TRUSTED_DOMAIN_DATASET_META.version,
      };
    }
  }

  const matches: BrandImpersonationMatch[] = [];
  const unicodeLabels = unicodeHostname.toLowerCase().split('.').filter(Boolean);
  const sldRaw = domainWithoutSuffix ?? '';
  const sldSkeleton = normalizeVisualSubstitutions(
    unicodeLabels.length >= 2 ? unicodeLabels[unicodeLabels.length - 2] ?? sldRaw : sldRaw,
  );

  for (const entry of TRUSTED_BRANDS) {
    // 1. Brand token inside subdomain while registrable domain is unrelated
    if (subdomain) {
      const subLabels = subdomain.toLowerCase().split('.');
      const matchedAlias = entry.aliases.find((alias) =>
        subLabels.some((lbl) => lbl.includes(alias) || normalizeVisualSubstitutions(lbl).includes(alias)),
      );
      if (matchedAlias) {
        matches.push({
          brand: entry.brand,
          organization: entry.organization,
          category: entry.category,
          matchType: 'subdomain',
          matchedAlias,
          officialDomains: entry.domains,
          verificationSource: entry.verificationSource,
          explanation: `Subdomain references "${matchedAlias}" (${entry.organization}), while the actual registrable domain is ${registrableDomain ?? hostname}.`,
        });
        continue;
      }
    }

    // 2. Lookalike or confusable registrable domain
    const lookalikeAlias = entry.aliases.find((alias) => {
      if (sldRaw.includes(alias) && sldRaw !== alias) return true;
      if (alias.length >= 4 && levenshtein(sldRaw, alias) === 1) return true;
      if (sldSkeleton !== sldRaw && (sldSkeleton === alias || sldSkeleton.includes(alias))) return true;
      if (alias.length >= 4 && levenshtein(sldSkeleton, alias) === 1) return true;
      return false;
    });

    if (lookalikeAlias) {
      const isConfusable = sldSkeleton !== sldRaw && !sldRaw.includes(lookalikeAlias);
      matches.push({
        brand: entry.brand,
        organization: entry.organization,
        category: entry.category,
        matchType: isConfusable ? 'confusable-lookalike' : 'lookalike-domain',
        matchedAlias: lookalikeAlias,
        officialDomains: entry.domains,
        verificationSource: entry.verificationSource,
        explanation: isConfusable
          ? `Registrable domain uses visual character substitutions resembling "${lookalikeAlias}" (${entry.organization}) without matching its official domain.`
          : `Registrable domain (${registrableDomain ?? hostname}) closely resembles or embeds "${lookalikeAlias}" (${entry.organization}) without matching its official domain.`,
      });

      if (hasCredentialPath) {
        matches.push({
          brand: entry.brand,
          organization: entry.organization,
          category: entry.category,
          matchType: 'brand-credential-path',
          matchedAlias: lookalikeAlias,
          officialDomains: entry.domains,
          verificationSource: entry.verificationSource,
          explanation: `Combines a lookalike "${lookalikeAlias}" domain with a credential or verification path (${path}).`,
        });
      }
      continue;
    }

    // 3. Exact alias used as SLD on a different TLD (e.g., sbi.xyz) paired with credential path
    if (
      hasCredentialPath &&
      entry.aliases.some((alias) => alias.length >= 3 && sldRaw === alias)
    ) {
      matches.push({
        brand: entry.brand,
        organization: entry.organization,
        category: entry.category,
        matchType: 'brand-credential-path',
        matchedAlias: sldRaw,
        officialDomains: entry.domains,
        verificationSource: entry.verificationSource,
        explanation: `Domain name matches "${sldRaw}" (${entry.organization}) on an unverified TLD with a credential-related path.`,
      });
    }
  }

  return {
    isOfficialVerifiedDomain: false,
    matchedOfficialOrganization: null,
    matches,
    datasetVersion: TRUSTED_DOMAIN_DATASET_META.version,
  };
}
