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

const OTX_WHITELIST_MARKERS = ['whitelist', 'false positive', 'alexa', 'popular domain'];

export interface AlienVaultOtxProviderConfig {
  enabled: boolean;
  apiKey: string;
  fetchImpl?: FetchLike;
}

/**
 * Read-only AlienVault OTX API v1 URL indicator pulse lookup adapter.
 * Respects OTX allowlist/false-positive validation markers to reduce noise on popular domains.
 */
export class AlienVaultOtxProvider implements ReputationProvider {
  readonly id = 'alienvault-otx' as const;
  readonly name = 'AlienVault OTX';
  readonly scope = 'url' as const;

  private readonly enabled: boolean;
  private readonly apiKey: string;
  private readonly fetchImpl?: FetchLike;

  constructor(config: AlienVaultOtxProviderConfig) {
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
      'AlienVault OTX reflects community and analyst threat pulses; no pulses never proves safety.',
      'Popular domains with OTX false-positive/allowlist validation markers are not flagged solely by pulse count.',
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
        attribution: 'AlienVault OTX API v1',
        statusDetail: this.enabled
          ? 'AlienVault OTX server credentials are not configured.'
          : 'AlienVault OTX integration is disabled in server configuration.',
      };
    }

    const endpointUrl = `${PROVIDER_ENDPOINTS.otxUrlIndicatorBase}/${encodeURIComponent(request.normalizedUrl)}/general`;

    try {
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl,
        init: {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'X-OTX-API-KEY': this.apiKey,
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
          attribution: 'AlienVault OTX API v1',
          statusDetail: 'No OTX threat pulses matched this URL.',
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
          attribution: 'AlienVault OTX API v1',
          statusDetail: 'AlienVault OTX rate limit exceeded; retry later.',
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
          attribution: 'AlienVault OTX API v1',
          statusDetail: 'AlienVault OTX rejected server credentials.',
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
      const sourceUrl = `https://otx.alienvault.com/indicator/url/${encodeURIComponent(request.normalizedUrl)}`;

      return {
        providerId: this.id,
        providerName: this.name,
        status: listed ? 'listed' : 'no-match',
        threatCategories: listed ? (pulseTags.length > 0 ? pulseTags : ['OTX Threat Pulse']) : [],
        checkedAt,
        expiresAt,
        sourceUrl: isSafeExternalHttpUrl(sourceUrl) ? sourceUrl : undefined,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'AlienVault OTX API v1',
        statusDetail: hasWhitelistMarker
          ? 'Domain appears in OTX false-positive/allowlist validation; no threat flagged.'
          : listed
            ? `Matched ${pulseCount} AlienVault OTX threat pulse(s).`
            : '0 threat pulses in AlienVault OTX.',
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
          attribution: 'AlienVault OTX API v1',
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
        attribution: 'AlienVault OTX API v1',
        statusDetail: 'Unexpected error during AlienVault OTX URL lookup.',
      };
    }
  }
}
