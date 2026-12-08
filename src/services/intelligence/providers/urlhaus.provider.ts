import { PROVIDER_DEFAULTS, PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import { isSafeExternalHttpUrl } from '@/core/security/safe-url';
import {
  executeAllowlistedProviderFetch,
  ProviderLookupError,
  type FetchLike,
} from '@/services/intelligence/provider-errors';
import type {
  ReputationProvider,
  ReputationRequest,
  ReputationResult,
} from '@/services/intelligence/providers/provider.interface';
import { urlhausLookupResponseSchema } from '@/services/intelligence/schemas/provider-responses.schema';

export interface UrlhausProviderConfig {
  enabled: boolean;
  authKey: string;
  fetchImpl?: FetchLike;
}

function mapUrlhausThreatCategory(threat?: string): string {
  const normalized = threat?.trim().toLowerCase() ?? '';
  if (!normalized) return 'Malware Distribution';
  if (normalized === 'malware_download') return 'Malware Download';
  return normalized.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Read-only abuse.ch URLhaus `/v1/url/` reputation lookup adapter.
 * Never downloads malware payloads, APKs, or submits new URLs to URLhaus.
 */
export class UrlhausProvider implements ReputationProvider {
  readonly id = 'urlhaus' as const;
  readonly name = 'abuse.ch URLhaus';
  readonly scope = 'url' as const;

  private readonly enabled: boolean;
  private readonly authKey: string;
  private readonly fetchImpl?: FetchLike;

  constructor(config: UrlhausProviderConfig) {
    this.enabled = config.enabled;
    this.authKey = config.authKey;
    this.fetchImpl = config.fetchImpl;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  isConfigured(): boolean {
    return this.enabled && this.authKey.length > 0;
  }

  private baseLimitations(): string[] {
    return [
      'URLhaus focuses on malware-distribution URLs and does not provide comprehensive phishing coverage.',
      'A no-match result means the URL was not found in URLhaus records; it does not prove the URL is safe.',
      'Read-only lookup: submitted URLs are transmitted to abuse.ch URLhaus for checking only after user consent.',
    ];
  }

  async lookup(request: ReputationRequest, signal?: AbortSignal): Promise<ReputationResult> {
    if (!this.isConfigured()) {
      return {
        providerId: this.id,
        providerName: this.name,
        status: 'unavailable',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'abuse.ch URLhaus API (read-only)',
        statusDetail: this.enabled
          ? 'URLhaus Auth-Key is not configured on the server.'
          : 'URLhaus integration is disabled in server configuration.',
      };
    }

    const body = new URLSearchParams({ url: request.normalizedUrl }).toString();

    try {
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl: PROVIDER_ENDPOINTS.urlhausV1Url,
        init: {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Auth-Key': this.authKey,
            'User-Agent': 'CyberSentinel/0.3.0',
          },
          body,
        },
        timeoutMs: request.timeoutMs,
        signal,
        fetchImpl: this.fetchImpl,
      });

      const checkedAt = new Date().toISOString();

      if (status === 429) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'rate-limited',
          threatCategories: [],
          checkedAt,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: 'URLhaus rate limit reached; retry later.',
        };
      }

      if (status === 401 || status === 403) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'unavailable',
          threatCategories: [],
          checkedAt,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: 'URLhaus rejected the configured Auth-Key.',
        };
      }

      if (status < 200 || status >= 300) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'unavailable',
          threatCategories: [],
          checkedAt,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: `URLhaus returned HTTP ${status}.`,
        };
      }

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(bodyText);
      } catch {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'error',
          threatCategories: [],
          checkedAt,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: 'URLhaus returned invalid JSON.',
        };
      }

      const parsed = urlhausLookupResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'error',
          threatCategories: [],
          checkedAt,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: 'URLhaus response did not match the expected API schema.',
        };
      }

      const expiresAt = new Date(Date.now() + PROVIDER_DEFAULTS.urlhausDefaultTtlMs).toISOString();
      const data = parsed.data;

      if (data.query_status === 'ok') {
        const category = mapUrlhausThreatCategory(data.threat);
        const refUrl =
          data.urlhaus_reference && isSafeExternalHttpUrl(data.urlhaus_reference)
            ? data.urlhaus_reference
            : 'https://urlhaus.abuse.ch/';

        return {
          providerId: this.id,
          providerName: this.name,
          status: 'listed',
          threatCategories: [category],
          checkedAt,
          expiresAt,
          sourceUrl: refUrl,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          listingTimestamp: data.date_added ?? null,
          urlStatus: data.url_status ?? null,
          statusDetail: `Listed by URLhaus as ${category}${data.url_status ? ` (status: ${data.url_status})` : ''}.`,
        };
      }

      if (data.query_status === 'no_results') {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'no-match',
          threatCategories: [],
          checkedAt,
          expiresAt,
          sourceUrl: 'https://urlhaus.abuse.ch/',
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: 'No matching malware URL record found in URLhaus.',
        };
      }

      return {
        providerId: this.id,
        providerName: this.name,
        status: 'not-checked',
        threatCategories: [],
        checkedAt,
        expiresAt: null,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'abuse.ch URLhaus',
        statusDetail: `URLhaus reported query status "${data.query_status}".`,
      };
    } catch (err) {
      if (err instanceof ProviderLookupError) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: err.kind === 'rate-limited' ? 'rate-limited' : 'unavailable',
          threatCategories: [],
          checkedAt: null,
          expiresAt: null,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'abuse.ch URLhaus',
          statusDetail: err.safeMessage,
        };
      }
      return {
        providerId: this.id,
        providerName: this.name,
        status: 'error',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'abuse.ch URLhaus',
        statusDetail: 'Unexpected error during URLhaus lookup.',
      };
    }
  }
}

