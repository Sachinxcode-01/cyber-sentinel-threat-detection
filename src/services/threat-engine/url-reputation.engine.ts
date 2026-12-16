import { createHash } from 'node:crypto';
import type { ServerIntelligenceEnv } from '@/config/environment.server';
import { PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import type {
  DetectionFinding,
  DetectionModuleStatus,
  ExtractedDomainAgeInfo,
  ScanResult,
} from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import { isRestrictedLookupTarget } from '@/core/security/ssrf-protection';
import { BoundedMemoryCache } from '@/services/cache/memory-cache';
import {
  executeAllowlistedProviderFetch,
  type FetchLike,
} from '@/services/intelligence/provider-errors';
import { GoogleSafeBrowsingProvider } from '@/services/intelligence/providers/google-safe-browsing.provider';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import { UrlhausProvider } from '@/services/intelligence/providers/urlhaus.provider';
import { reputationRateLimitService } from '@/services/rate-limit/rate-limit.service';

const RESERVED_TEST_TLDS = new Set(['example', 'test', 'invalid', 'localhost', 'local']);

const rdapCache = new BoundedMemoryCache<ExtractedDomainAgeInfo>(250);

function isNonRoutableTestDomain(domain: string): boolean {
  const lower = domain.toLowerCase();
  const lastDot = lower.lastIndexOf('.');
  const tld = lastDot >= 0 ? lower.slice(lastDot + 1) : lower;
  return RESERVED_TEST_TLDS.has(tld) || lower.endsWith('.example.com');
}

function getRdapEndpointForDomain(domain: string): string {
  const lower = domain.toLowerCase();
  if (lower.endsWith('.com') || lower.endsWith('.net')) {
    return `https://rdap.verisign.com/com/v1/domain/${encodeURIComponent(lower)}`;
  }
  if (lower.endsWith('.org')) {
    return `https://rdap.publicinterestregistry.org/rdap/domain/${encodeURIComponent(lower)}`;
  }
  if (lower.endsWith('.in')) {
    return `https://rdap.registry.in/rdap/domain/${encodeURIComponent(lower)}`;
  }
  if (lower.endsWith('.io')) {
    return `https://rdap.nic.io/domain/${encodeURIComponent(lower)}`;
  }
  return `https://rdap.org/domain/${encodeURIComponent(lower)}`;
}

async function checkDomainAgeRdap(
  domain: string,
  timeoutMs: number,
  signal?: AbortSignal,
  fetchImpl?: FetchLike,
): Promise<ExtractedDomainAgeInfo> {
  const restricted = isRestrictedLookupTarget(domain);
  if (restricted.restricted || isNonRoutableTestDomain(domain)) {
    return {
      domain,
      ageDays: null,
      createdAt: null,
      rdapStatus: 'skipped',
      newlyRegistered: false,
    };
  }

  const cached = rdapCache.get(domain.toLowerCase());
  if (cached) return cached;

  try {
    const endpointUrl = getRdapEndpointForDomain(domain);
    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl,
      init: {
        method: 'GET',
        headers: {
          Accept: 'application/rdap+json, application/json',
          'User-Agent': 'CyberSentinel/1.0',
        },
      },
      timeoutMs: Math.min(timeoutMs, 3000),
      signal,
      fetchImpl,
    });

    if (status < 200 || status >= 300) {
      return {
        domain,
        ageDays: null,
        createdAt: null,
        rdapStatus: 'unavailable',
        newlyRegistered: false,
      };
    }

    const parsed = JSON.parse(bodyText) as {
      events?: Array<{ eventAction?: string; eventDate?: string }>;
    };
    const regEvent = parsed.events?.find(
      (ev) => ev.eventAction?.toLowerCase() === 'registration' && typeof ev.eventDate === 'string',
    );
    if (!regEvent?.eventDate) {
      return {
        domain,
        ageDays: null,
        createdAt: null,
        rdapStatus: 'unavailable',
        newlyRegistered: false,
      };
    }

    const createdMs = Date.parse(regEvent.eventDate);
    if (!Number.isFinite(createdMs)) {
      return {
        domain,
        ageDays: null,
        createdAt: null,
        rdapStatus: 'unavailable',
        newlyRegistered: false,
      };
    }

    const ageDays = Math.max(0, Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24)));
    const info: ExtractedDomainAgeInfo = {
      domain,
      ageDays,
      createdAt: new Date(createdMs).toISOString(),
      rdapStatus: 'checked',
      newlyRegistered: ageDays < 30,
    };
    rdapCache.set(domain.toLowerCase(), info, 15 * 60 * 1000);
    return info;
  } catch {
    return {
      domain,
      ageDays: null,
      createdAt: null,
      rdapStatus: 'heuristic-fallback',
      newlyRegistered: false,
    };
  }
}

async function lookupVirusTotalUrl(
  normalizedUrl: string,
  apiKey: string,
  timeoutMs: number,
  signal?: AbortSignal,
  fetchImpl?: FetchLike,
): Promise<ReputationResult> {
  const checkedAt = new Date().toISOString();
  try {
    const urlId = Buffer.from(normalizedUrl, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    const endpointUrl = `${PROVIDER_ENDPOINTS.virustotalV3Urls}/${urlId}`;
    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl,
      init: {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'x-apikey': apiKey,
        },
      },
      timeoutMs: Math.min(timeoutMs, 3500),
      signal,
      fetchImpl,
    });

    if (status === 404) {
      return {
        providerId: 'virustotal',
        providerName: 'VirusTotal v3',
        status: 'no-match',
        threatCategories: [],
        checkedAt,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        scope: 'url',
        limitations: ['No existing VirusTotal URL report found.'],
        attribution: 'VirusTotal API v3',
        statusDetail: 'URL not previously flagged in VirusTotal.',
      };
    }

    if (status < 200 || status >= 300) {
      return {
        providerId: 'virustotal',
        providerName: 'VirusTotal v3',
        status: status === 429 ? 'rate-limited' : 'unavailable',
        threatCategories: [],
        checkedAt,
        expiresAt: null,
        scope: 'url',
        limitations: ['VirusTotal API unavailable or rate-limited.'],
        attribution: 'VirusTotal API v3',
        statusDetail: `VirusTotal returned HTTP ${status}.`,
      };
    }

    const json = JSON.parse(bodyText) as {
      data?: {
        attributes?: {
          last_analysis_stats?: { malicious?: number; suspicious?: number };
        };
      };
    };
    const malicious = json.data?.attributes?.last_analysis_stats?.malicious ?? 0;
    const suspicious = json.data?.attributes?.last_analysis_stats?.suspicious ?? 0;
    const listed = malicious >= 1 || suspicious >= 2;
    const urlHash = createHash('sha256').update(normalizedUrl).digest('hex');

    return {
      providerId: 'virustotal',
      providerName: 'VirusTotal v3',
      status: listed ? 'listed' : 'no-match',
      threatCategories: listed ? ['Malicious / Phishing URL'] : [],
      checkedAt,
      expiresAt: new Date(Date.now() + 300_000).toISOString(),
      sourceUrl: `https://www.virustotal.com/gui/url/${urlHash}`,
      scope: 'url',
      limitations: ['VirusTotal engine detections reflect third-party scanner verdicts.'],
      attribution: 'VirusTotal API v3',
      statusDetail: listed
        ? `Flagged by ${malicious} malicious and ${suspicious} suspicious engines.`
        : '0 malicious detections in VirusTotal.',
    };
  } catch {
    return {
      providerId: 'virustotal',
      providerName: 'VirusTotal v3',
      status: 'unavailable',
      threatCategories: [],
      checkedAt: null,
      expiresAt: null,
      scope: 'url',
      limitations: ['VirusTotal lookup timed out or failed; heuristic fallback active.'],
      attribution: 'VirusTotal API v3',
      statusDetail: 'VirusTotal unavailable; fell back to local heuristics.',
    };
  }
}

async function lookupPhishTankUrl(
  normalizedUrl: string,
  apiKey: string,
  timeoutMs: number,
  signal?: AbortSignal,
  fetchImpl?: FetchLike,
): Promise<ReputationResult> {
  const checkedAt = new Date().toISOString();
  try {
    const form = new URLSearchParams({
      url: normalizedUrl,
      format: 'json',
      ...(apiKey ? { app_key: apiKey } : {}),
    }).toString();

    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl: PROVIDER_ENDPOINTS.phishtankCheckUrl,
      init: {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'phishtank/cybersentinel',
        },
        body: form,
      },
      timeoutMs: Math.min(timeoutMs, 3500),
      signal,
      fetchImpl,
    });

    if (status < 200 || status >= 300) {
      return {
        providerId: 'phishtank',
        providerName: 'PhishTank',
        status: status === 429 ? 'rate-limited' : 'unavailable',
        threatCategories: [],
        checkedAt,
        expiresAt: null,
        scope: 'url',
        limitations: ['PhishTank lookup unavailable.'],
        attribution: 'PhishTank API',
        statusDetail: `PhishTank returned HTTP ${status}.`,
      };
    }

    const json = JSON.parse(bodyText) as {
      results?: { in_database?: boolean; verified?: boolean; valid?: boolean; phish_detail_page?: string };
    };
    const isPhish = Boolean(json.results?.in_database && json.results?.valid);
    return {
      providerId: 'phishtank',
      providerName: 'PhishTank',
      status: isPhish ? 'listed' : 'no-match',
      threatCategories: isPhish ? ['Phishing'] : [],
      checkedAt,
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
      scope: 'url',
      limitations: ['PhishTank covers community-submitted phishing URLs.'],
      attribution: 'PhishTank API',
      statusDetail: isPhish ? 'Verified active phishing URL in PhishTank.' : 'Not listed in PhishTank.',
    };
  } catch {
    return {
      providerId: 'phishtank',
      providerName: 'PhishTank',
      status: 'unavailable',
      threatCategories: [],
      checkedAt: null,
      expiresAt: null,
      scope: 'url',
      limitations: ['PhishTank lookup skipped or unavailable.'],
      attribution: 'PhishTank API',
      statusDetail: 'PhishTank unavailable; fell back to local heuristics.',
    };
  }
}

const OTX_WHITELIST_MARKERS = ['whitelist', 'false positive', 'alexa', 'popular domain'];

async function lookupAlienVaultOtxUrl(
  normalizedUrl: string,
  apiKey: string,
  timeoutMs: number,
  signal?: AbortSignal,
  fetchImpl?: FetchLike,
): Promise<ReputationResult> {
  const checkedAt = new Date().toISOString();
  try {
    const endpointUrl = `${PROVIDER_ENDPOINTS.otxUrlIndicatorBase}/${encodeURIComponent(normalizedUrl)}/general`;
    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl,
      init: {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-OTX-API-KEY': apiKey,
          'User-Agent': 'CyberSentinel/1.0',
        },
      },
      timeoutMs: Math.min(timeoutMs, 3500),
      signal,
      fetchImpl,
    });

    if (status === 404) {
      return {
        providerId: 'alienvault-otx',
        providerName: 'AlienVault OTX',
        status: 'no-match',
        threatCategories: [],
        checkedAt,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        scope: 'url',
        limitations: ['No AlienVault OTX threat pulses observed for this URL.'],
        attribution: 'AlienVault OTX API v1',
        statusDetail: 'No OTX threat pulses matched this URL.',
      };
    }

    if (status < 200 || status >= 300) {
      return {
        providerId: 'alienvault-otx',
        providerName: 'AlienVault OTX',
        status: status === 429 ? 'rate-limited' : 'unavailable',
        threatCategories: [],
        checkedAt,
        expiresAt: null,
        scope: 'url',
        limitations: ['AlienVault OTX API unavailable or rate-limited.'],
        attribution: 'AlienVault OTX API v1',
        statusDetail: `AlienVault OTX returned HTTP ${status}.`,
      };
    }

    const json = JSON.parse(bodyText) as {
      pulse_info?: {
        count?: number;
        pulses?: Array<{ name?: string; tags?: string[] }>;
      };
      validation?: Array<{ name?: string; source?: string }>;
    };

    const validations = Array.isArray(json.validation) ? json.validation : [];
    const hasWhitelistMarker = validations.some((v) => {
      const text = `${v.name ?? ''} ${v.source ?? ''}`.toLowerCase();
      return OTX_WHITELIST_MARKERS.some((marker) => text.includes(marker));
    });

    const pulseCount = json.pulse_info?.count ?? 0;
    const listed = !hasWhitelistMarker && pulseCount >= 1;
    const pulseTags = (json.pulse_info?.pulses ?? [])
      .flatMap((p) => (Array.isArray(p.tags) ? p.tags : []))
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);

    return {
      providerId: 'alienvault-otx',
      providerName: 'AlienVault OTX',
      status: listed ? 'listed' : 'no-match',
      threatCategories: listed
        ? pulseTags.length > 0
          ? pulseTags
          : ['OTX Threat Pulse']
        : [],
      checkedAt,
      expiresAt: new Date(Date.now() + 300_000).toISOString(),
      sourceUrl: `https://otx.alienvault.com/indicator/url/${encodeURIComponent(normalizedUrl)}`,
      scope: 'url',
      limitations: ['AlienVault OTX reflects community & analyst threat pulses.'],
      attribution: 'AlienVault OTX API v1',
      statusDetail: hasWhitelistMarker
        ? 'Domain appears in OTX false-positive/allowlist validation; no threat flagged.'
        : listed
          ? `Matched ${pulseCount} AlienVault OTX threat pulse(s).`
          : '0 threat pulses in AlienVault OTX.',
    };
  } catch {
    return {
      providerId: 'alienvault-otx',
      providerName: 'AlienVault OTX',
      status: 'unavailable',
      threatCategories: [],
      checkedAt: null,
      expiresAt: null,
      scope: 'url',
      limitations: ['AlienVault OTX lookup timed out or failed; heuristic fallback active.'],
      attribution: 'AlienVault OTX API v1',
      statusDetail: 'AlienVault OTX unavailable; fell back to local heuristics.',
    };
  }
}

export interface UrlReputationModuleOutput {
  domains: ExtractedDomainAgeInfo[];
  findings: DetectionFinding[];
  providerResults: ReputationResult[];
  status: DetectionModuleStatus;
}

/**
 * Module 1: Real-Time URL & Domain Reputation Engine.
 * Runs RDAP domain age checks (<30 days high-risk flag) and parallel threat-intel
 * queries (VirusTotal, Google Safe Browsing, URLhaus, PhishTank) with graceful heuristic fallback.
 */
export async function runUrlReputationEngine(params: {
  scan: ScanResult;
  env: ServerIntelligenceEnv;
  consentExternalIntel?: boolean;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}): Promise<UrlReputationModuleOutput> {
  const { scan, env, consentExternalIntel = false, signal, fetchImpl } = params;
  const analyses = scan.urlAnalyses ?? [];

  if (analyses.length === 0) {
    return {
      domains: [],
      findings: [],
      providerResults: [],
      status: {
        moduleId: 'url-reputation',
        label: 'URL & Domain Reputation Engine',
        mode: 'skipped',
        detail: 'No URLs present in submission.',
      },
    };
  }

  const uniqueDomains = Array.from(
    new Set(
      analyses
        .map((a) => a.domainInfo.registrableDomain)
        .filter((d): d is string => Boolean(d)),
    ),
  ).slice(0, 5);

  const rdapEnabled = env.rdapLookupEnabled ?? true;
  const rdapPromises = rdapEnabled
    ? uniqueDomains.map((d) => checkDomainAgeRdap(d, env.requestTimeoutMs, signal, fetchImpl))
    : uniqueDomains.map(
        (domain): Promise<ExtractedDomainAgeInfo> =>
          Promise.resolve({
            domain,
            ageDays: null,
            createdAt: null,
            rdapStatus: 'skipped',
            newlyRegistered: false,
          }),
      );

  const eligibleUrls = analyses
    .filter((a) => a.eligibility.eligible && !isNonRoutableTestDomain(a.parsed.asciiHostname))
    .slice(0, 3);

  const externalReputationAllowed = Boolean(env.threatIntelligenceEnabled && consentExternalIntel);
  const vtKey = env.virustotalApiKey ?? '';
  const gsbKey = env.googleSafeBrowsingApiKey ?? '';
  const urlhausKey = env.urlhausAuthKey ?? '';
  const phishtankKey = env.phishtankApiKey ?? '';
  const otxKey = env.alienvaultOtxApiKey ?? '';

  const providerCalls: Promise<ReputationResult>[] = [];
  if (externalReputationAllowed) {
    for (const target of eligibleUrls) {
      const normalizedUrl = target.parsed.normalizedInput;
      if (vtKey && !reputationRateLimitService.isProviderCoolingDown('virustotal')) {
        providerCalls.push(
          lookupVirusTotalUrl(normalizedUrl, vtKey, env.requestTimeoutMs, signal, fetchImpl),
        );
      }
      if (
        env.googleSafeBrowsingEnabled &&
        gsbKey &&
        !reputationRateLimitService.isProviderCoolingDown('google-safe-browsing')
      ) {
        const gsb = new GoogleSafeBrowsingProvider({
          enabled: true,
          apiKey: gsbKey,
          fetchImpl,
        });
        providerCalls.push(
          gsb.lookup({ normalizedUrl, timeoutMs: Math.min(env.requestTimeoutMs, 3500) }, signal),
        );
      }
      if (
        env.urlhausEnabled &&
        urlhausKey &&
        !reputationRateLimitService.isProviderCoolingDown('urlhaus')
      ) {
        const uh = new UrlhausProvider({
          enabled: true,
          authKey: urlhausKey,
          fetchImpl,
        });
        providerCalls.push(
          uh.lookup({ normalizedUrl, timeoutMs: Math.min(env.requestTimeoutMs, 3500) }, signal),
        );
      }
      if (phishtankKey && !reputationRateLimitService.isProviderCoolingDown('phishtank')) {
        providerCalls.push(
          lookupPhishTankUrl(normalizedUrl, phishtankKey, env.requestTimeoutMs, signal, fetchImpl),
        );
      }
      if (otxKey && !reputationRateLimitService.isProviderCoolingDown('alienvault-otx')) {
        providerCalls.push(
          lookupAlienVaultOtxUrl(normalizedUrl, otxKey, env.requestTimeoutMs, signal, fetchImpl),
        );
      }
    }
  }

  const [domainResults, providerOutcomes] = await Promise.all([
    Promise.all(rdapPromises),
    Promise.allSettled(providerCalls),
  ]);

  const findings: DetectionFinding[] = [];
  for (const d of domainResults) {
    if (d.newlyRegistered && d.ageDays !== null) {
      findings.push({
        id: `URL-RDAP-${d.domain}`,
        ruleId: 'URL-RDAP-001',
        signalGroup: 'newly-registered-domain',
        category: 'deceptive-url',
        title: `Domain registered ${d.ageDays} day${d.ageDays === 1 ? '' : 's'} ago (< 30 days)`,
        description: `RDAP registration records indicate ${d.domain} was created recently (${d.createdAt ?? 'recent'}). Newly registered domains are strongly correlated with disposable phishing kits.`,
        evidence: d.domain,
        severity: 'high',
        weight: SIGNAL_WEIGHTS['newly-registered-domain'],
      });
    }
  }

  const providerResults: ReputationResult[] = providerOutcomes
    .filter((o): o is PromiseFulfilledResult<ReputationResult> => o.status === 'fulfilled')
    .map((o) => o.value);

  const usedLiveApi =
    domainResults.some((d) => d.rdapStatus === 'checked') ||
    providerResults.some((p) => p.status === 'listed' || p.status === 'no-match');

  return {
    domains: domainResults,
    findings,
    providerResults,
    status: {
      moduleId: 'url-reputation',
      label: 'URL & Domain Reputation Engine',
      mode: usedLiveApi ? 'live-api' : 'heuristic-fallback',
      detail: usedLiveApi
        ? `Checked ${domainResults.filter((d) => d.rdapStatus === 'checked').length} RDAP domain(s) and ${providerResults.length} threat-intel lookup(s).`
        : 'Using local typosquatting, Unicode homograph, and structural URL heuristics (configure VIRUSTOTAL_API_KEY / GOOGLE_SAFE_BROWSING_KEY / URLHAUS_AUTH_KEY for external lookups).',
    },
  };
}
