import { getIntelligenceRuntimeConfig, PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import { defangPreviewText } from '@/core/security/safe-url';
import { BoundedMemoryCache } from '@/services/cache/memory-cache';
import {
  executeAllowlistedProviderFetch,
  type FetchLike,
} from '@/services/intelligence/provider-errors';

export interface TelemetryIocItem {
  id: string;
  indicator: string;
  iocType: 'url' | 'apk' | 'domain' | 'hash' | 'coercion';
  threatLabel: string;
  severity: 'low' | 'caution' | 'suspicious' | 'high' | 'critical';
  source: string;
  sourceType: 'live-feed' | 'curated-fallback';
  observedAt: string;
  tags: string[];
}

export interface LiveTelemetryFeedResponse {
  feedStatus: 'live' | 'curated-fallback';
  connectedFeeds: string[];
  updatedAt: string;
  items: TelemetryIocItem[];
}

const telemetryCache = new BoundedMemoryCache<LiveTelemetryFeedResponse>(8);
const CACHE_KEY = 'global-live-telemetry';
const FEED_CACHE_TTL_MS = 2 * 60 * 1000;

const CURATED_FALLBACK_IOCS: TelemetryIocItem[] = [
  {
    id: 'ioc-fb-1',
    indicator: 'hxxps://sbi-kyc-verify-portal.xyz/auth/otp',
    iocType: 'url',
    threatLabel: 'Banking KYC Credential Phishing',
    severity: 'critical',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T09:00:00.000Z',
    tags: ['phishing', 'sbi-lookalike', 'kyc'],
  },
  {
    id: 'ioc-fb-2',
    indicator: 'hxxp://trai-cybercell-notice.top/digital-arrest-case',
    iocType: 'coercion',
    threatLabel: 'TRAI / CBI Digital Arrest Extortion Lure',
    severity: 'critical',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T08:45:00.000Z',
    tags: ['digital-arrest', 'trai', 'upi-extortion'],
  },
  {
    id: 'ioc-fb-3',
    indicator: 'hxxps://apkpure-mirror.cfd/files/rbi-protect-update.apk',
    iocType: 'apk',
    threatLabel: 'Android Banking Trojan Dropper (.apk)',
    severity: 'high',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T08:30:00.000Z',
    tags: ['android', 'read_sms', 'accessibility-abuse'],
  },
  {
    id: 'ioc-fb-4',
    indicator: 'hxxps://paypa1-resolution-desk.icu/signin',
    iocType: 'domain',
    threatLabel: 'Typosquatted Payment Brand Homograph',
    severity: 'high',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T08:15:00.000Z',
    tags: ['typosquat', 'homograph', 'paypal'],
  },
  {
    id: 'ioc-fb-5',
    indicator: '4a7f9c12e8b3d0194f2a6c8e1d7b5a3c9e0f2b4d6a8c1e3f5a7b9d0c2e4f6a8b',
    iocType: 'hash',
    threatLabel: 'SpyLoan / SMS Stealer APK SHA-256 Signature',
    severity: 'high',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T08:00:00.000Z',
    tags: ['apk-hash', 'spyware', 'telegram-c2'],
  },
  {
    id: 'ioc-fb-6',
    indicator: 'hxxp://fedex-customs-clearance.work/pay-duty',
    iocType: 'url',
    threatLabel: 'Courier / Customs Fee Phishing Portal',
    severity: 'suspicious',
    source: 'Curated Threat Feed (Offline Fallback)',
    sourceType: 'curated-fallback',
    observedAt: '2026-12-01T07:45:00.000Z',
    tags: ['fedex', 'customs', 'fee-scam'],
  },
];

async function fetchUrlhausRecent(
  authKey: string,
  timeoutMs: number,
  fetchImpl?: FetchLike,
): Promise<TelemetryIocItem[]> {
  if (!authKey) return [];
  try {
    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl: PROVIDER_ENDPOINTS.urlhausV1RecentUrls,
      init: {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'Auth-Key': authKey,
          'User-Agent': 'CyberSentinel/1.0',
        },
      },
      timeoutMs: Math.min(timeoutMs, 3500),
      fetchImpl,
    });
    if (status < 200 || status >= 300) return [];
    const json = JSON.parse(bodyText) as {
      query_status?: string;
      urls?: Array<{
        id?: string;
        url?: string;
        threat?: string;
        date_added?: string;
        tags?: string[] | null;
      }>;
    };
    if (json.query_status !== 'ok' || !Array.isArray(json.urls)) return [];

    return json.urls.slice(0, 6).map((u, idx) => {
      const rawUrl = u.url ?? 'unknown';
      const isApk = /\.apk(?:$|[?#])/i.test(rawUrl);
      return {
        id: `urlhaus-${u.id ?? idx}`,
        indicator: defangPreviewText(rawUrl),
        iocType: isApk ? 'apk' : 'url',
        threatLabel: u.threat ? u.threat.replace(/_/g, ' ') : 'Malware Distribution URL',
        severity: isApk ? 'critical' : 'high',
        source: 'abuse.ch URLhaus',
        sourceType: 'live-feed',
        observedAt: u.date_added ? new Date(u.date_added).toISOString() : new Date().toISOString(),
        tags: Array.isArray(u.tags) ? u.tags.slice(0, 4) : ['urlhaus'],
      };
    });
  } catch {
    return [];
  }
}

async function fetchOtxPulses(
  apiKey: string,
  timeoutMs: number,
  fetchImpl?: FetchLike,
): Promise<TelemetryIocItem[]> {
  if (!apiKey) return [];
  try {
    const { status, bodyText } = await executeAllowlistedProviderFetch({
      endpointUrl: PROVIDER_ENDPOINTS.otxPulsesSubscribed,
      init: {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-OTX-API-KEY': apiKey,
          'User-Agent': 'CyberSentinel/1.0',
        },
      },
      timeoutMs: Math.min(timeoutMs, 3500),
      fetchImpl,
    });
    if (status < 200 || status >= 300) return [];
    const json = JSON.parse(bodyText) as {
      results?: Array<{
        id?: string;
        name?: string;
        modified?: string;
        tags?: string[];
        indicators?: Array<{ indicator?: string; type?: string }>;
      }>;
    };
    if (!Array.isArray(json.results)) return [];

    const items: TelemetryIocItem[] = [];
    for (const pulse of json.results.slice(0, 5)) {
      const firstInd = pulse.indicators?.[0];
      if (!firstInd?.indicator) continue;
      const typeLower = (firstInd.type ?? '').toLowerCase();
      items.push({
        id: `otx-${pulse.id ?? items.length}`,
        indicator: defangPreviewText(firstInd.indicator),
        iocType: typeLower.includes('hash') || typeLower.includes('sha')
          ? 'hash'
          : typeLower.includes('domain')
            ? 'domain'
            : 'url',
        threatLabel: pulse.name ?? 'AlienVault OTX Threat Pulse',
        severity: 'high',
        source: 'AlienVault OTX',
        sourceType: 'live-feed',
        observedAt: pulse.modified ? new Date(pulse.modified).toISOString() : new Date().toISOString(),
        tags: Array.isArray(pulse.tags) ? pulse.tags.slice(0, 3) : ['otx'],
      });
    }
    return items;
  } catch {
    return [];
  }
}

/**
 * Retrieves recent threat IoCs from configured free feeds (URLhaus, AlienVault OTX)
 * with bounded caching and graceful fallback to curated threat patterns.
 */
export async function getLiveTelemetryFeed(options?: {
  forceRefresh?: boolean;
  fetchImpl?: FetchLike;
}): Promise<LiveTelemetryFeedResponse> {
  if (!options?.forceRefresh) {
    const cached = telemetryCache.get(CACHE_KEY);
    if (cached) return cached;
  }

  const env = getIntelligenceRuntimeConfig();
  const feedsEnabled = env.threatFeedsLiveEnabled ?? true;

  let liveItems: TelemetryIocItem[] = [];
  const connectedFeeds: string[] = [];

  if (feedsEnabled) {
    const [urlhausItems, otxItems] = await Promise.all([
      fetchUrlhausRecent(env.urlhausAuthKey, env.requestTimeoutMs, options?.fetchImpl),
      fetchOtxPulses(env.alienvaultOtxApiKey ?? '', env.requestTimeoutMs, options?.fetchImpl),
    ]);
    if (urlhausItems.length > 0) connectedFeeds.push('abuse.ch URLhaus');
    if (otxItems.length > 0) connectedFeeds.push('AlienVault OTX');
    liveItems = [...urlhausItems, ...otxItems];
  }

  const fallbackItems: TelemetryIocItem[] = CURATED_FALLBACK_IOCS;

  const response: LiveTelemetryFeedResponse =
    liveItems.length > 0
      ? {
          feedStatus: 'live',
          connectedFeeds,
          updatedAt: new Date().toISOString(),
          items: [...liveItems, ...fallbackItems].slice(0, 12),
        }
      : {
          feedStatus: 'curated-fallback',
          connectedFeeds: ['Local Curated IoC Feed'],
          updatedAt: new Date().toISOString(),
          items: fallbackItems,
        };

  telemetryCache.set(CACHE_KEY, response, FEED_CACHE_TTL_MS);
  return response;
}
