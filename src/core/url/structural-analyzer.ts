import type { AnalyzedUrlDetails, DetectionFinding } from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { evaluateUrlReputationPolicy } from '@/core/security/url-policy';
import { analyzeBrandImpersonation } from '@/core/url/brand-similarity';
import { parseDomainComponents } from '@/core/url/domain-parser';
import { extractRawHostnameSlice, parseUrlComponents } from '@/core/url/parser';
import { inspectProtocolAndAuth } from '@/core/url/protocol-inspector';
import { inspectQueryParameters } from '@/core/url/query-inspector';
import { detectUrlShortener } from '@/core/url/shortening-detector';
import type { FullUrlAnalysisResult, StructuralIndicator } from '@/core/url/types';
import { inspectUnicodeHostname } from '@/core/url/unicode-inspector';
import { RISKY_DOWNLOAD_EXTENSIONS, DECEPTIVE_PATH_KEYWORDS } from '@/data/trusted-domains';

export const URL_ANALYZER_RULES_VERSION = '2026.12.0-phase03';

/**
 * Comprehensive pure-TypeScript URL structural, domain, brand, Unicode, query,
 * and policy analyzer. Never fetches, navigates, or probes submitted URLs.
 */
export function analyzeUrlStructure(
  rawUrl: string,
  options: { urlIndex?: number; startIndex?: number; endIndex?: number } = {},
): FullUrlAnalysisResult {
  const idx = options.urlIndex ?? 0;
  const urlId = `url-${idx + 1}`;
  const startIndex = options.startIndex ?? 0;
  const endIndex = options.endIndex ?? rawUrl.length;

  const parsed = parseUrlComponents(rawUrl);
  let whatwgUrl: URL | null = null;
  if (parsed.valid) {
    try {
      whatwgUrl = new URL(parsed.normalizedInput);
    } catch {
      whatwgUrl = null;
    }
  }

  const protocolInfo = inspectProtocolAndAuth(rawUrl, whatwgUrl);
  const domainInfo = parseDomainComponents(parsed.asciiHostname, parsed.ipAddress.isIp);
  const rawHostSlice = extractRawHostnameSlice(rawUrl);
  const unicodeInfo = inspectUnicodeHostname(
    parsed.valid ? parsed.asciiHostname : '',
    rawHostSlice,
  );
  const queryInfo = whatwgUrl
    ? inspectQueryParameters(whatwgUrl.searchParams)
    : {
        parameterNames: [],
        redactedParams: [],
        hasSensitiveParams: false,
        sensitiveParamKeys: [],
        hasRedirectParams: false,
        redirectParamKeys: [],
        totalParams: 0,
      };

  const brandInfo = parsed.valid && !parsed.ipAddress.isIp
    ? analyzeBrandImpersonation(domainInfo, unicodeInfo.unicodeHostname, parsed.path)
    : {
        isOfficialVerifiedDomain: false,
        matchedOfficialOrganization: null,
        matches: [],
        datasetVersion: '2026.12.0-phase03',
      };

  const shortener = parsed.valid
    ? detectUrlShortener(domainInfo.registrableDomain, parsed.asciiHostname)
    : { isShortener: false, matchedDomain: null };

  const lowerPath = parsed.path.toLowerCase();
  const hasSuspiciousExtension = RISKY_DOWNLOAD_EXTENSIONS.some((ext) => lowerPath.endsWith(ext));
  const eligibility = evaluateUrlReputationPolicy(parsed);

  const indicators: StructuralIndicator[] = [];
  const findings: DetectionFinding[] = [];
  const warnings: string[] = [];

  const pushIndicator = (ind: Omit<StructuralIndicator, 'id' | 'evidence'>) => {
    const id = `${ind.ruleId}-${idx + 1}`;
    const full: StructuralIndicator = {
      ...ind,
      id,
      evidence: parsed.defangedUrl,
    };
    indicators.push(full);
    warnings.push(ind.title);
    findings.push({
      id,
      ruleId: ind.ruleId,
      signalGroup: ind.signalGroup,
      category: ind.category,
      title: ind.title,
      description: ind.description,
      evidence: parsed.defangedUrl,
      severity: ind.severity,
      weight: ind.weight,
      startIndex,
      endIndex,
    });
  };

  // Strong indicators
  if (protocolInfo.isDangerousScheme) {
    pushIndicator({
      ruleId: 'URL-001',
      signalGroup: 'dangerous-url-scheme',
      strength: 'strong',
      category: 'deceptive-url',
      title: `Dangerous URL scheme (${protocolInfo.protocol})`,
      description:
        'Link uses an executable or inline data scheme (e.g., javascript:, data:, intent:) rather than standard HTTP/HTTPS.',
      severity: 'critical',
      weight: SIGNAL_WEIGHTS['dangerous-url-scheme'],
    });
  } else if (!parsed.valid) {
    warnings.push('Malformed URL structure');
  } else {
    if (!protocolInfo.isSupportedWebScheme) {
      pushIndicator({
        ruleId: 'URL-013',
        signalGroup: 'suspicious-url-structure',
        strength: 'moderate',
        category: 'deceptive-url',
        title: `Unsupported or non-standard protocol (${protocolInfo.protocol})`,
        description:
          'Link does not use standard HTTP/HTTPS web navigation protocols.',
        severity: 'suspicious',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }

    if (protocolInfo.hasEmbeddedCredentials) {
      pushIndicator({
        ruleId: 'URL-002',
        signalGroup: 'deceptive-domain',
        strength: 'strong',
        category: 'deceptive-url',
        title: 'Embedded username/password authority in URL',
        description:
          'URL includes an @ userinfo section (e.g., https://trusted.com@evil.example) which can disguise the true destination host.',
        severity: 'high',
        weight: SIGNAL_WEIGHTS['deceptive-domain'],
      });
    }

    if (parsed.ipAddress.isIp) {
      pushIndicator({
        ruleId: 'URL-003',
        signalGroup: 'deceptive-domain',
        strength: 'strong',
        category: 'deceptive-url',
        title: parsed.ipAddress.isInternalOrRestricted
          ? 'Private or internal IP destination in URL'
          : parsed.ipAddress.isAlternateRepresentation
            ? 'Obfuscated/alternate IP address representation in URL'
            : 'Raw IP address used instead of domain name',
        description:
          parsed.ipAddress.explanation ??
          'Legitimate consumer portals rarely direct users to raw IP addresses instead of verified domain names.',
        severity: 'high',
        weight: SIGNAL_WEIGHTS['deceptive-domain'],
      });
    } else if (parsed.ipAddress.isInternalOrRestricted) {
      pushIndicator({
        ruleId: 'URL-014',
        signalGroup: 'deceptive-domain',
        strength: 'strong',
        category: 'deceptive-url',
        title: 'Internal or localhost hostname destination',
        description:
          parsed.ipAddress.explanation ??
          'Hostname points to a local or internal network address rather than a public internet domain.',
        severity: 'high',
        weight: SIGNAL_WEIGHTS['deceptive-domain'],
      });
    }

    if (
      unicodeInfo.hasMixedScriptLabels ||
      unicodeInfo.confusableMatches.length > 0 ||
      unicodeInfo.hasBidiChars ||
      unicodeInfo.hasInvisibleChars
    ) {
      pushIndicator({
        ruleId: 'URL-004',
        signalGroup: 'deceptive-domain',
        strength: 'strong',
        category: 'deceptive-url',
        title: 'Deceptive Unicode homograph or mixed-script hostname',
        description:
          unicodeInfo.explanation ??
          'Mixed-script or visually confusable characters can mimic familiar brand names.',
        severity: 'high',
        weight: SIGNAL_WEIGHTS['deceptive-domain'],
      });
    } else if (unicodeInfo.isPunycode) {
      pushIndicator({
        ruleId: 'URL-015',
        signalGroup: 'suspicious-url-structure',
        strength: 'weak',
        category: 'deceptive-url',
        title: 'Internationalized Domain Name (Punycode xn--)',
        description:
          'Domain uses Punycode encoding for non-ASCII characters. Many legitimate multilingual domains use IDNs; verify the decoded label carefully.',
        severity: 'caution',
        weight: 6,
      });
    }

    // Brand impersonation heuristic warnings
    for (const m of brandInfo.matches) {
      if (m.matchType === 'subdomain') {
        pushIndicator({
          ruleId: 'URL-005',
          signalGroup: 'deceptive-domain',
          strength: 'strong',
          category: 'deceptive-url',
          title: `Possible ${m.organization} impersonation in subdomain`,
          description: `${m.explanation} Heuristic indicator only — domain similarity does not prove malicious intent by itself.`,
          severity: 'high',
          weight: SIGNAL_WEIGHTS['deceptive-domain'],
        });
        break;
      }
      if (m.matchType === 'lookalike-domain' || m.matchType === 'confusable-lookalike') {
        pushIndicator({
          ruleId: 'URL-006',
          signalGroup: 'deceptive-domain',
          strength: 'strong',
          category: 'deceptive-url',
          title: `Lookalike domain referencing ${m.organization}`,
          description: `${m.explanation} Heuristic indicator only — verify against official domains (${m.officialDomains.join(', ')}).`,
          severity: 'high',
          weight: SIGNAL_WEIGHTS['deceptive-domain'],
        });
        break;
      }
      if (m.matchType === 'brand-credential-path') {
        pushIndicator({
          ruleId: 'URL-016',
          signalGroup: 'deceptive-domain',
          strength: 'strong',
          category: 'deceptive-url',
          title: `${m.organization} reference with credential path on unverified domain`,
          description: m.explanation,
          severity: 'high',
          weight: SIGNAL_WEIGHTS['deceptive-domain'],
        });
        break;
      }
    }

    if (hasSuspiciousExtension) {
      pushIndicator({
        ruleId: 'URL-008',
        signalGroup: 'apk-installation',
        strength: 'strong',
        category: 'malicious-application',
        title: 'Direct executable or Android APK download path',
        description:
          'URL points directly to an installer or executable file (.apk, .exe, etc.). Never install apps from unverified links.',
        severity: 'high',
        weight: SIGNAL_WEIGHTS['apk-installation'],
      });
    }

    if (shortener.isShortener) {
      pushIndicator({
        ruleId: 'URL-007',
        signalGroup: 'shortened-url',
        strength: 'weak',
        category: 'deceptive-url',
        title: 'Shortened URL masks true destination',
        description:
          'Shortened URLs hide the final destination domain. A shortened link alone is a weak indicator and does not establish malicious intent.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['shortened-url'],
      });
    }

    if (protocolInfo.isUnusualPort && protocolInfo.port) {
      pushIndicator({
        ruleId: 'URL-017',
        signalGroup: 'suspicious-url-structure',
        strength: 'moderate',
        category: 'deceptive-url',
        title: `Unusual non-standard port (:${protocolInfo.port})`,
        description:
          'Consumer banking and official portals rarely serve links over non-standard network ports.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }

    if (queryInfo.hasRedirectParams) {
      pushIndicator({
        ruleId: 'URL-018',
        signalGroup: 'suspicious-url-structure',
        strength: 'moderate',
        category: 'deceptive-url',
        title: `Open-redirect style query parameter (${queryInfo.redirectParamKeys.join(', ')})`,
        description:
          'URL includes redirect/destination query parameters that can be abused to bounce users to another site.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }

    if (rawUrl.length > 100 || domainInfo.subdomainDepth >= 3) {
      pushIndicator({
        ruleId: 'URL-009',
        signalGroup: 'suspicious-url-structure',
        strength: 'weak',
        category: 'deceptive-url',
        title: 'Unusually long URL or deeply nested subdomains',
        description:
          'Excessive URL length or multi-level subdomains can obscure the registrable domain on mobile screens, though long URLs alone are not proof of malice.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }

    const percentMatches = rawUrl.match(/%[0-9a-fA-F]{2}/g);
    if (percentMatches && percentMatches.length >= 6) {
      pushIndicator({
        ruleId: 'URL-010',
        signalGroup: 'suspicious-url-structure',
        strength: 'moderate',
        category: 'deceptive-url',
        title: 'Excessive URL percent-encoding',
        description:
          'Heavy percent-encoding can obscure deceptive path segments or redirect parameters.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }

    const deceptivePathHit = DECEPTIVE_PATH_KEYWORDS.some((kw) => lowerPath.includes(kw));
    if (domainInfo.hasSuspiciousTld && deceptivePathHit) {
      pushIndicator({
        ruleId: 'URL-011',
        signalGroup: 'deceptive-domain',
        strength: 'moderate',
        category: 'deceptive-url',
        title: 'Uncommon TLD paired with sensitive login/KYC path',
        description: `Combines an uncommon top-level domain (.${domainInfo.publicSuffix ?? ''}) with account/KYC/login path keywords.`,
        severity: 'suspicious',
        weight: SIGNAL_WEIGHTS['deceptive-domain'],
      });
    } else if (deceptivePathHit && protocolInfo.isUnencryptedHttp) {
      pushIndicator({
        ruleId: 'URL-012',
        signalGroup: 'suspicious-url-structure',
        strength: 'moderate',
        category: 'deceptive-url',
        title: 'Unencrypted HTTP link with sensitive login or verification path',
        description:
          'Sensitive account, KYC, or payment paths should not operate over unencrypted HTTP. Note: HTTPS alone does not establish legitimacy.',
        severity: 'caution',
        weight: SIGNAL_WEIGHTS['suspicious-url-structure'],
      });
    }
  }

  const details: AnalyzedUrlDetails = {
    id: urlId,
    rawDefanged: parsed.defangedUrl,
    protocol: parsed.protocol,
    hostname: parsed.asciiHostname,
    registrableDomain: parsed.registrableDomain,
    subdomain: parsed.subdomain,
    port: parsed.port,
    path: parsed.path,
    redactedQueryParams: parsed.redactedQueryParams,
    isIpAddress: parsed.ipAddress.isIp,
    isPrivateOrLocalHost: parsed.ipAddress.isInternalOrRestricted,
    isPunycode: unicodeInfo.isPunycode,
    isShortener: shortener.isShortener,
    hasEmbeddedCredentials: protocolInfo.hasEmbeddedCredentials,
    hasSuspiciousExtension,
    dangerousScheme: protocolInfo.isDangerousScheme,
    warnings,
    startIndex,
    endIndex,
  };

  return {
    parsed,
    protocolInfo,
    domainInfo,
    unicodeInfo,
    brandInfo,
    queryInfo,
    isShortener: shortener.isShortener,
    hasSuspiciousExtension,
    indicators,
    eligibility,
    details,
    findings,
  };
}
