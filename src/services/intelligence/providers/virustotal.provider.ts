import { PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import type { FileReputationResult } from '@/core/application/types';
import { normalizeSha256 } from '@/core/crypto/file-hash';
import {
  executeAllowlistedProviderFetch,
  ProviderLookupError,
  type FetchLike,
} from '@/services/intelligence/provider-errors';
import { virusTotalFileReportResponseSchema } from '@/services/intelligence/schemas/provider-responses.schema';

export interface VirusTotalFileProviderConfig {
  enabled: boolean;
  apiKey: string;
  fetchImpl?: FetchLike;
}

const BASE_LIMITATIONS: readonly string[] = [
  'VirusTotal hash lookup checks previously observed file digests only; APK binaries are never uploaded or submitted for scanning.',
  'Zero malicious detections or an absent hash record never establishes that an application is safe or clean.',
  'Engine counts reflect historical third-party classifications at analysis time, not a statistical probability of malware.',
  'Harmless and undetected classifications have distinct meanings and are reported separately.',
];

/**
 * Read-only, hash-only VirusTotal v3 `/api/v3/files/{id}` adapter.
 * Never uploads APK files, submits unknown hashes, or downloads malware samples.
 */
export class VirusTotalFileProvider {
  readonly id = 'virustotal' as const;
  readonly name = 'VirusTotal File Hash Intelligence';

  private readonly enabled: boolean;
  private readonly apiKey: string;
  private readonly fetchImpl?: FetchLike;

  constructor(config: VirusTotalFileProviderConfig) {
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

  async lookupSha256(
    rawSha256: string,
    timeoutMs: number,
    signal?: AbortSignal,
  ): Promise<FileReputationResult> {
    const sha256 = normalizeSha256(rawSha256);
    if (!sha256) {
      return {
        providerId: this.id,
        providerName: this.name,
        status: 'error',
        sha256: rawSha256.trim().slice(0, 64),
        limitations: [...BASE_LIMITATIONS],
        attribution: 'VirusTotal API v3',
        statusDetail: 'Invalid SHA-256 fingerprint format (expected 64 hexadecimal characters).',
      };
    }

    if (!this.isConfigured()) {
      return {
        providerId: this.id,
        providerName: this.name,
        status: 'unavailable',
        sha256,
        limitations: [
          ...BASE_LIMITATIONS,
          this.enabled
            ? 'VirusTotal API credentials are not configured on the server.'
            : 'VirusTotal file hash reputation lookup is disabled in server configuration.',
        ],
        attribution: 'VirusTotal API v3',
        statusDetail: this.enabled
          ? 'VirusTotal API key is not configured on the server.'
          : 'VirusTotal file reputation provider is disabled.',
      };
    }

    const endpointUrl = `${PROVIDER_ENDPOINTS.virustotalV3FilesBase}/${sha256}`;

    try {
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl,
        init: {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'x-apikey': this.apiKey,
            'User-Agent': 'CyberSentinel/0.7.0',
          },
        },
        timeoutMs,
        signal,
        fetchImpl: this.fetchImpl,
      });

      const checkedAt = new Date().toISOString();

      if (status === 404) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'not-found',
          sha256,
          checkedAt,
          limitations: [
            ...BASE_LIMITATIONS,
            'No existing report for this SHA-256 hash was found. Absent hashes are not submitted automatically and are never proof of safety.',
          ],
          attribution: 'VirusTotal API v3',
          statusDetail: 'No existing file report found for this SHA-256 fingerprint.',
        };
      }

      if (status === 429) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'rate-limited',
          sha256,
          checkedAt,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal API rate limit or quota reached; try again later.',
        };
      }

      if (status === 401 || status === 403) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'unavailable',
          sha256,
          checkedAt,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal credentials were rejected or lack permission.',
        };
      }

      if (status < 200 || status >= 300) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'unavailable',
          sha256,
          checkedAt,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: `VirusTotal lookup unavailable (HTTP ${status}).`,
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
          sha256,
          checkedAt,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal returned invalid JSON.',
        };
      }

      const parsed = virusTotalFileReportResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: 'error',
          sha256,
          checkedAt,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: 'VirusTotal response did not match the expected file report schema.',
        };
      }

      const stats = parsed.data.data.attributes.last_analysis_stats;
      const lastAnalysisTs = parsed.data.data.attributes.last_analysis_date;
      const analysisDate =
        typeof lastAnalysisTs === 'number' && Number.isFinite(lastAnalysisTs)
          ? new Date(lastAnalysisTs * 1000).toISOString()
          : undefined;

      return {
        providerId: this.id,
        providerName: this.name,
        status: 'report-found',
        sha256,
        maliciousCount: stats.malicious,
        suspiciousCount: stats.suspicious,
        harmlessCount: stats.harmless,
        undetectedCount: stats.undetected,
        analysisDate,
        checkedAt,
        attribution: 'VirusTotal API v3 (non-commercial hash lookup)',
        statusDetail: `Existing report found: ${stats.malicious} malicious, ${stats.suspicious} suspicious, ${stats.harmless} harmless, ${stats.undetected} undetected.`,
        limitations: [...BASE_LIMITATIONS],
      };
    } catch (err) {
      if (err instanceof ProviderLookupError) {
        return {
          providerId: this.id,
          providerName: this.name,
          status: err.kind === 'rate-limited' ? 'rate-limited' : 'unavailable',
          sha256,
          limitations: [...BASE_LIMITATIONS],
          attribution: 'VirusTotal API v3',
          statusDetail: err.safeMessage,
        };
      }

      return {
        providerId: this.id,
        providerName: this.name,
        status: 'error',
        sha256,
        limitations: [...BASE_LIMITATIONS],
        attribution: 'VirusTotal API v3',
        statusDetail: 'Unexpected error checking VirusTotal file hash reputation.',
      };
    }
  }
}
