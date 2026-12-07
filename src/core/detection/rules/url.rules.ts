import { parse as parseDomain } from 'tldts';
import type {
  AnalyzedUrlDetails,
  DetectionFinding,
  ExtractedUrlSpan,
} from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { redactUrlQueryParams } from '@/core/security/redaction';
import {
  defangUrl,
  isDangerousUrlScheme,
  isIpHostname,
  isPrivateOrInternalHost,
} from '@/core/security/safe-url';
import {
  DECEPTIVE_PATH_KEYWORDS,
  RISKY_DOWNLOAD_EXTENSIONS,
  SUSPICIOUS_TLDS,
  TRUSTED_BRANDS,
  URL_SHORTENER_DOMAINS,
} from '@/data/trusted-domains';

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 99;

  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let currDiag = i - 1;
    const prevRowZero = prev[0] ?? 0;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min((prev[j] ?? 0) + 1, (prev[j - 1] ?? 0) + 1, currDiag + cost);
      currDiag = temp;
    }
    void prevRowZero;
  }
  return prev[b.length] ?? 99;
}

function normalizeForParse(raw: string): string {
  return raw
    .replace(/^hxxps:\/\//i, 'https://')
    .replace(/^hxxp:\/\//i, 'http://')
    .replace(/^www\./i, 'http://www.');
}

function parseUrlSafely(raw: string): URL | null {
  const normalized = normalizeForParse(raw);
  try {
    return new URL(normalized);
  } catch {
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalized)) {
      try {
        return new URL(`http://${normalized}`);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface UrlEvaluationResult {
  details: AnalyzedUrlDetails[];
  findings: DetectionFinding[];
}

export function evaluateExtractedUrls(spans: ExtractedUrlSpan[]): UrlEvaluationResult {
  const details: AnalyzedUrlDetails[] = [];
  const findings: DetectionFinding[] = [];

  spans.forEach((span, idx) => {
    const urlId = `url-${idx + 1}`;
    const defanged = defangUrl(span.raw);
    const warnings: string[] = [];

    if (isDangerousUrlScheme(span.raw)) {
      const scheme = span.raw.split(':')[0]?.toLowerCase() ?? 'unknown';
      warnings.push(`Dangerous or non-web scheme (${scheme}:)`);
      details.push({
        id: urlId,
        rawDefanged: defanged,
        protocol: `${scheme}:`,
        hostname: '(none)',
        registrableDomain: null,
        subdomain: null,
        port: null,
        path: span.raw.slice(scheme.length + 1, 120),
        redactedQueryParams: [],
        isIpAddress: false,
        isPrivateOrLocalHost: false,
        isPunycode: false,
        isShortener: false,
        hasEmbeddedCredentials: false,
        hasSuspiciousExtension: false,
        dangerousScheme: true,
        warnings,
        startIndex: span.startIndex,
        endIndex: span.endIndex,
      });
      findings.push({
        id: `URL-SCHEME-${idx + 1}`,
        ruleId: 'URL-001',
        signalGroup: 'dangerous-url-scheme',
        category: 'deceptive-url',
        title: `Dangerous URL scheme (${scheme}:)`,
        description:
          'Link uses an executable or inline data scheme (e.g., javascript:, data:, intent:) rather than standard HTTP/HTTPS.',
        evidence: defanged,
        severity: 'critical',
        weight: SIGNAL_WEIGHTS['dangerous-url-scheme'],
        startIndex: span.startIndex,
        endIndex: span.endIndex,
      });
      return;
    }

    const parsed = parseUrlSafely(span.raw);
    if (!parsed) {
      warnings.push('Malformed URL structure');
      details.push({
        id: urlId,
        rawDefanged: defanged,
        protocol: 'unknown',
        hostname: '(unparsed)',
        registrableDomain: null,
        subdomain: null,
        port: null,
        path: '',
        redactedQueryParams: [],
        isIpAddress: false,
        isPrivateOrLocalHost: false,
        isPunycode: false,
        isShortener: false,
        hasEmbeddedCredentials: false,
        hasSuspiciousExtension: false,
        dangerousScheme: false,
        warnings,
        startIndex: span.startIndex,
        endIndex: span.endIndex,
      });
      return;
    }

    const hostname = parsed.hostname.toLowerCase();
    const tldInfo = parseDomain(hostname, { allowPrivateDomains: true });
    const registrableDomain = tldInfo.domain ?? null;
    const subdomain = tldInfo.subdomain || null;
    const tld = tldInfo.publicSuffix ?? null;

    const isIpAddress = isIpHostname(hostname);
    const isPrivateOrLocalHost = isPrivateOrInternalHost(hostname);
    const isPunycode = hostname.includes('xn--') || /[^\x00-\x7F]/.test(span.raw);
    const isShortener = URL_SHORTENER_DOMAINS.has(registrableDomain ?? hostname);
    const hasEmbeddedCredentials = Boolean(parsed.username || parsed.password);
    const lowerPath = parsed.pathname.toLowerCase();
    const hasSuspiciousExtension = RISKY_DOWNLOAD_EXTENSIONS.some((ext) =>
      lowerPath.endsWith(ext),
    );
    const redactedQueryParams = redactUrlQueryParams(parsed.searchParams);

    const addUrlFinding = (
      ruleId: string,
      signalGroup: string,
      title: string,
      description: string,
      severity: DetectionFinding['severity'],
      weight: number,
    ) => {
      warnings.push(title);
      findings.push({
        id: `${ruleId}-${idx + 1}`,
        ruleId,
        signalGroup,
        category: hasSuspiciousExtension && ruleId === 'URL-008' ? 'malicious-application' : 'deceptive-url',
        title,
        description,
        evidence: defanged,
        severity,
        weight,
        startIndex: span.startIndex,
        endIndex: span.endIndex,
      });
    };

    if (hasEmbeddedCredentials) {
      addUrlFinding(
        'URL-002',
        'deceptive-domain',
        'Embedded username/password authority in URL',
        'URL includes an @ userinfo section (e.g., https://trusted.com@evil.example) which can disguise the true destination host.',
        'high',
        SIGNAL_WEIGHTS['deceptive-domain'],
      );
    }

    if (isIpAddress) {
      addUrlFinding(
        'URL-003',
        'deceptive-domain',
        isPrivateOrLocalHost
          ? 'Private or internal IP destination in URL'
          : 'Raw IP address used instead of domain name',
        'Legitimate consumer portals rarely direct users to raw IP addresses instead of verified domain names.',
        'high',
        SIGNAL_WEIGHTS['deceptive-domain'],
      );
    }

    if (isPunycode) {
      addUrlFinding(
        'URL-004',
        'deceptive-domain',
        'Punycode (xn--) or non-ASCII homoglyph characters in URL',
        'Internationalized or mixed-script characters can visually mimic familiar Latin brand names.',
        'high',
        SIGNAL_WEIGHTS['deceptive-domain'],
      );
    }

    // Check brand impersonation in subdomain or lookalike registrable domain
    const sld = tldInfo.domainWithoutSuffix?.toLowerCase() ?? '';
    for (const entry of TRUSTED_BRANDS) {
      const isOfficial = entry.domains.some(
        (d) => registrableDomain === d || hostname === d || hostname.endsWith(`.${d}`),
      );
      if (isOfficial) continue;

      const brandInSubdomain =
        subdomain !== null &&
        entry.aliases.some((alias) => subdomain.split('.').some((lbl) => lbl.includes(alias)));

      const brandInLookalikeHost =
        registrableDomain !== null &&
        entry.aliases.some(
          (alias) =>
            (sld.includes(alias) && sld !== alias) ||
            (alias.length >= 4 && levenshtein(sld, alias) === 1),
        );

      if (brandInSubdomain) {
        addUrlFinding(
          'URL-005',
          'deceptive-domain',
          `Possible ${entry.label} impersonation in subdomain`,
          `Brand identifier appears in a subdomain (${subdomain}) while the registrable domain is ${registrableDomain ?? hostname}. Note: brand names in domains do not automatically prove malicious intent.`,
          'high',
          SIGNAL_WEIGHTS['deceptive-domain'],
        );
        break;
      }

      if (brandInLookalikeHost) {
        addUrlFinding(
          'URL-006',
          'deceptive-domain',
          `Lookalike domain referencing ${entry.label}`,
          `Registrable domain (${registrableDomain}) closely resembles or embeds a known brand name (${entry.label}) without matching its official domain.`,
          'high',
          SIGNAL_WEIGHTS['deceptive-domain'],
        );
        break;
      }
    }

    if (isShortener) {
      addUrlFinding(
        'URL-007',
        'shortened-url',
        'Shortened URL masks true destination',
        'Shortened URLs hide the final destination domain. A shortened link alone does not establish malicious intent, but requires caution in unsolicited messages.',
        'caution',
        SIGNAL_WEIGHTS['shortened-url'],
      );
    }

    if (hasSuspiciousExtension) {
      addUrlFinding(
        'URL-008',
        'apk-installation',
        'Direct executable or Android APK download path',
        'URL points directly to an installer or executable file (.apk, .exe, etc.). Never install apps from unverified links.',
        'high',
        SIGNAL_WEIGHTS['apk-installation'],
      );
    }

    if (span.raw.length > 100 || (subdomain && subdomain.split('.').length >= 3)) {
      addUrlFinding(
        'URL-009',
        'suspicious-url-structure',
        'Unusually long URL or deeply nested subdomains',
        'Excessive URL length or multi-level subdomains are frequently used to obscure the actual registrable domain on mobile screens.',
        'caution',
        SIGNAL_WEIGHTS['suspicious-url-structure'],
      );
    }

    const percentMatches = span.raw.match(/%[0-9a-fA-F]{2}/g);
    if (percentMatches && percentMatches.length >= 6) {
      addUrlFinding(
        'URL-010',
        'suspicious-url-structure',
        'Excessive URL percent-encoding',
        'Heavy percent-encoding can obscure deceptive path segments or redirect parameters.',
        'caution',
        SIGNAL_WEIGHTS['suspicious-url-structure'],
      );
    }

    const deceptivePathHit = DECEPTIVE_PATH_KEYWORDS.some((kw) => lowerPath.includes(kw));
    const hasSuspiciousTld = tld !== null && SUSPICIOUS_TLDS.has(tld);
    if (hasSuspiciousTld && deceptivePathHit) {
      addUrlFinding(
        'URL-011',
        'deceptive-domain',
        'Uncommon TLD paired with sensitive login/KYC path',
        `Combines an uncommon top-level domain (.${tld}) with account/KYC/login path keywords.`,
        'suspicious',
        SIGNAL_WEIGHTS['deceptive-domain'],
      );
    } else if (deceptivePathHit && parsed.protocol === 'http:') {
      addUrlFinding(
        'URL-012',
        'suspicious-url-structure',
        'Unencrypted HTTP link with sensitive login or verification path',
        'Sensitive account, KYC, or payment paths should not operate over unencrypted HTTP.',
        'caution',
        SIGNAL_WEIGHTS['suspicious-url-structure'],
      );
    }

    details.push({
      id: urlId,
      rawDefanged: defanged,
      protocol: parsed.protocol,
      hostname,
      registrableDomain,
      subdomain,
      port: parsed.port || null,
      path: parsed.pathname || '/',
      redactedQueryParams,
      isIpAddress,
      isPrivateOrLocalHost,
      isPunycode,
      isShortener,
      hasEmbeddedCredentials,
      hasSuspiciousExtension,
      dangerousScheme: false,
      warnings,
      startIndex: span.startIndex,
      endIndex: span.endIndex,
    });
  });

  return { details, findings };
}
