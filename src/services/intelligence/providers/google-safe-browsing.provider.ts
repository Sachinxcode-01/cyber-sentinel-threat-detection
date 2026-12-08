import { createHash } from 'node:crypto';
import { PROVIDER_DEFAULTS, PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import { isSafeExternalHttpUrl } from '@/core/security/safe-url';
import { buildHostSuffixPathPrefixExpressions } from '@/core/url/canonicalization';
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
import { googleSafeBrowsingV5ResponseSchema } from '@/services/intelligence/schemas/provider-responses.schema';

const THREAT_TYPE_LABELS: Record<string, string> = {
  MALWARE: 'Malware',
  SOCIAL_ENGINEERING: 'Phishing / Social Engineering',
  UNWANTED_SOFTWARE: 'Unwanted Software',
  POTENTIALLY_HARMFUL_APPLICATION: 'Potentially Harmful Application',
};

function parseProtobufDurationMs(duration?: string): number {
  if (!duration) return PROVIDER_DEFAULTS.googleDefaultTtlMs;
  const match = /^(\d+(?:\.\d+)?)s$/i.exec(duration.trim());
  if (!match || !match[1]) return PROVIDER_DEFAULTS.googleDefaultTtlMs;
  const secs = Number.parseFloat(match[1]);
  if (!Number.isFinite(secs) || secs <= 0) return PROVIDER_DEFAULTS.googleDefaultTtlMs;
  // Bound cache duration between 30s and 1 hour
  return Math.max(30_000, Math.min(3_600_000, Math.round(secs * 1000)));
}

export interface GoogleSafeBrowsingProviderConfig {
  enabled: boolean;
  apiKey: string;
  fetchImpl?: FetchLike;
}

/**
 * Privacy-preserving Google Safe Browsing API v5 (`hashes:search`) adapter.
 * Computes canonicalized SHA-256 expressions locally and sends only 4-byte hash prefixes.
 * Restricted to non-commercial academic use per Google Safe Browsing Terms of Service.
 */
export class GoogleSafeBrowsingProvider implements ReputationProvider {
  readonly id = 'google-safe-browsing' as const;
  readonly name = 'Google Safe Browsing (v5 Hash-Prefix)';
  readonly scope = 'hash-prefix' as const;

  private readonly enabled: boolean;
  private readonly apiKey: string;
  private readonly fetchImpl?: FetchLike;

  constructor(config: GoogleSafeBrowsingProviderConfig) {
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
      'A no-match result indicates no threat list match at check time; it does not confirm a URL is safe.',
      'Checks 4-byte SHA-256 hash prefixes of canonicalized URL expressions (privacy-preserving lookup).',
      'Licensed for non-commercial / academic evaluation; commercial deployments require Google Web Risk.',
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
        attribution: 'Google Safe Browsing API v5 (non-commercial)',
        statusDetail: this.enabled
          ? 'Google Safe Browsing API key is not configured on the server.'
          : 'Google Safe Browsing integration is disabled in server configuration.',
      };
    }

    const expressions = buildHostSuffixPathPrefixExpressions(request.normalizedUrl);
    if (expressions.length === 0) {
      return {
        providerId: this.id,
        providerName: this.name,
        status: 'not-checked',
        threatCategories: [],
        checkedAt: null,
        expiresAt: null,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'Google Safe Browsing API v5 (non-commercial)',
        statusDetail: 'URL could not be canonicalized into Safe Browsing hash expressions.',
      };
    }

    const fullHashesBase64 = new Set<string>();
    const prefixParams: string[] = [];
    const seenPrefixes = new Set<string>();

    for (const expr of expressions) {
      const digest = createHash('sha256').update(expr, 'utf8').digest();
      fullHashesBase64.add(digest.toString('base64'));
      const prefix4 = digest.subarray(0, 4).toString('base64');
      if (!seenPrefixes.has(prefix4)) {
        seenPrefixes.add(prefix4);
        prefixParams.push(prefix4);
      }
    }

    const query = prefixParams
      .map((p) => `hashPrefixes=${encodeURIComponent(p)}`)
      .join('&');
    const endpointUrl = `${PROVIDER_ENDPOINTS.googleSafeBrowsingV5HashesSearch}?${query}`;

    try {
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl,
        init: {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'X-Goog-Api-Key': this.apiKey,
            'User-Agent': 'CyberSentinel/0.3.0',
          },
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
          attribution: 'Google Safe Browsing API v5',
          statusDetail: 'Provider rate limit or quota exceeded; retry later.',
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
          attribution: 'Google Safe Browsing API v5',
          statusDetail: 'Provider rejected server API credentials or permissions.',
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
          attribution: 'Google Safe Browsing API v5',
          statusDetail: `Provider returned HTTP ${status}.`,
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
          attribution: 'Google Safe Browsing API v5',
          statusDetail: 'Provider returned invalid JSON.',
        };
      }

      const parsed = googleSafeBrowsingV5ResponseSchema.safeParse(rawJson);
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
          attribution: 'Google Safe Browsing API v5',
          statusDetail: 'Provider response did not match expected Safe Browsing v5 schema.',
        };
      }

      const ttlMs = parseProtobufDurationMs(parsed.data.cacheDuration);
      const expiresAt = new Date(Date.now() + ttlMs).toISOString();
      const matchedCategories = new Set<string>();

      for (const entry of parsed.data.fullHashes) {
        if (!fullHashesBase64.has(entry.fullHash)) {
          continue; // Hash prefix collision only — full 32-byte SHA-256 did not match
        }
        for (const detail of entry.fullHashDetails) {
          const mapped = THREAT_TYPE_LABELS[detail.threatType] ?? detail.threatType;
          matchedCategories.add(mapped);
        }
      }

      const threatCategories = Array.from(matchedCategories);
      const isListed = threatCategories.length > 0;
      const advisoryUrl = 'https://developers.google.com/safe-browsing';

      return {
        providerId: this.id,
        providerName: this.name,
        status: isListed ? 'listed' : 'no-match',
        threatCategories,
        checkedAt,
        expiresAt,
        sourceUrl: isSafeExternalHttpUrl(advisoryUrl) ? advisoryUrl : undefined,
        scope: this.scope,
        limitations: this.baseLimitations(),
        attribution: 'Google Safe Browsing (non-commercial academic integration)',
        statusDetail: isListed
          ? `Matched Google Safe Browsing threat list(s): ${threatCategories.join(', ')}.`
          : 'No matching threat record returned for computed hash prefixes.',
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
          attribution: 'Google Safe Browsing API v5',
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
        attribution: 'Google Safe Browsing API v5',
        statusDetail: 'Unexpected error during Google Safe Browsing lookup.',
      };
    }
  }
}

