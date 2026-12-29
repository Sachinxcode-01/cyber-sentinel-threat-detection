import { createHash } from 'node:crypto';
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

export interface VirusTotalUrlProviderConfig {
  enabled: boolean;
  apiKey: string;
  fetchImpl?: FetchLike;
}

/**
 * Read-only VirusTotal API v3 `/api/v3/urls/{id}` reputation lookup adapter.
 * Queries existing URL analysis reports only; never submits private URLs for active crawling.
 */
export class VirusTotalUrlProvider implements ReputationProvider {
  readonly id = 'virustotal' as const;
  readonly name = 'VirusTotal v3';
  readonly scope = 'url' as const;

  private readonly enabled: boolean;
  private readonly apiKey: string;
  private readonly fetchImpl?: FetchLike;

  constructor(config: VirusTotalUrlProviderConfig) {
    this.enabled = config.enabled;
    this.apiKey = config.apiKey;
    this.fetchImpl = config.fetchImpl;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  isConfigured(): boolean {
    return this.enabled && this.apiKey.length > 0;
  }

  private baseLimitations(): string[] {
    return [
      'VirusTotal engine detections reflect third-party scanner verdicts at last analysis time.',
      'A no-match or 0-detection report never proves a URL is safe.',
      'Read-only report lookup: CyberSentinel never submits new URLs for active crawling.',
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
        attribution: 'VirusTotal API v3',
        statusDetail: this.enabled
          ? 'VirusTotal server credentials are not configured.'
          : 'VirusTotal integration is disabled in server configuration.',
      };
    }

    const urlId = Buffer.from(request.normalizedUrl, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    const endpointUrl = `${PROVIDER_ENDPOINTS.virustotalV3Urls}/${urlId}`;

    try {
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl,
        init: {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'x-apikey': this.apiKey,
            'User-Agent': 'CyberSentinel/1.0',
          },
        },
        timeoutMs: request.timeoutMs,
        signal,
        fetchImpl: this.fetchImpl,
      });

      const checkedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + PROVIDER_DEFAULTS.googleDefaultTtlMs).toISOString();

      if (status === 404) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'no-match',
          threatCategories: [],
          checkedAt,
          expiresAt,
          scope: this.scope,
          limitations: this.baseLimitations(),
          attribution: 'VirusTotal API v3',
          statusDetail: 'URL not previously analyzed in VirusTotal.',
        };
      }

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
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal API rate limit or quota exceeded; retry later.',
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
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal rejected server credentials or permissions.',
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
      const urlHash = createHash('sha256').update(request.normalizedUrl).digest('hex');
      const reportUrl = `https://www.virustotal.com/gui/url/${urlHash}`;

      return {
        providerId: this.id,
        providerName: this.name,
        status: listed ? 'listed' : 'no-match',
        threatCategories: listed ? ['Malicious / Phishing URL'] : [],
        checkedAt,
        expiresAt,
        sourceUrl: isSafeExternalHttpUrl(reportUrl) ? reportUrl : undefined,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'VirusTotal API v3',
        statusDetail: listed
          ? `Flagged by ${malicious} malicious and ${suspicious} suspicious engines.`
          : '0 malicious detections in VirusTotal.',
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
          attribution: 'VirusTotal API v3',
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
        attribution: 'VirusTotal API v3',
        statusDetail: 'Unexpected error during VirusTotal URL lookup.',
      };
    }
  }
}
