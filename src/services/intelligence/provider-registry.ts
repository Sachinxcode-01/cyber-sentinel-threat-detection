import type { ServerIntelligenceEnv } from '@/config/environment.server';
import type { ReputationProviderId } from '@/core/security/validation';
import type { FetchLike } from '@/services/intelligence/provider-errors';
import { AlienVaultOtxProvider } from '@/services/intelligence/providers/alienvault-otx.provider';
import { GoogleSafeBrowsingProvider } from '@/services/intelligence/providers/google-safe-browsing.provider';
import { getLocalEngineStatusMetadata } from '@/services/intelligence/providers/local-rules.provider';
import type {
  ProviderAvailabilityState,
  ProviderStatusMetadata,
  ReputationProvider,
} from '@/services/intelligence/providers/provider.interface';
import { UrlhausProvider } from '@/services/intelligence/providers/urlhaus.provider';
import { VirusTotalUrlProvider } from '@/services/intelligence/providers/virustotal-url.provider';
import type { InMemoryReputationRateLimiter } from '@/services/rate-limit/rate-limit.service';

export class ProviderRegistry {
  private readonly providers = new Map<ReputationProviderId, ReputationProvider>();
  private readonly lastSuccessByProvider = new Map<string, string>();
  private readonly threatIntelEnabled: boolean;

  constructor(env: ServerIntelligenceEnv, fetchImpl?: FetchLike) {
    this.threatIntelEnabled = env.threatIntelligenceEnabled;
    const gsb = new GoogleSafeBrowsingProvider({
      enabled: env.threatIntelligenceEnabled && env.googleSafeBrowsingEnabled,
      apiKey: env.googleSafeBrowsingApiKey,
      fetchImpl,
    });
    const urlhaus = new UrlhausProvider({
      enabled: env.threatIntelligenceEnabled && env.urlhausEnabled,
      authKey: env.urlhausAuthKey,
      fetchImpl,
    });
    const vt = new VirusTotalUrlProvider({
      enabled: env.threatIntelligenceEnabled && Boolean(env.virustotalEnabled),
      apiKey: env.virustotalApiKey ?? '',
      fetchImpl,
    });
    const otx = new AlienVaultOtxProvider({
      enabled: env.threatIntelligenceEnabled && Boolean(env.alienvaultOtxApiKey),
      apiKey: env.alienvaultOtxApiKey ?? '',
      fetchImpl,
    });

    this.providers.set(gsb.id, gsb);
    this.providers.set(urlhaus.id, urlhaus);
    this.providers.set(vt.id, vt);
    this.providers.set(otx.id, otx);
  }

  isThreatIntelligenceEnabled(): boolean {
    return this.threatIntelEnabled;
  }

  getProvider(id: ReputationProviderId): ReputationProvider | undefined {
    return this.providers.get(id);
  }

  getAllProviders(): ReputationProvider[] {
    return Array.from(this.providers.values());
  }

  recordSuccessfulLookup(providerId: string, timestampIso: string): void {
    this.lastSuccessByProvider.set(providerId, timestampIso);
  }

  getStatusSnapshot(rateLimiter?: InMemoryReputationRateLimiter): ProviderStatusMetadata[] {
    const gsb = this.providers.get('google-safe-browsing')!;
    const urlhaus = this.providers.get('urlhaus')!;
    const vt = this.providers.get('virustotal')!;
    const otx = this.providers.get('alienvault-otx')!;

    const resolveState = (p: ReputationProvider): ProviderAvailabilityState => {
      if (!p.isEnabled()) return 'disabled';
      if (!p.isConfigured()) return 'not-configured';
      if (rateLimiter?.isProviderCoolingDown(p.id)) return 'rate-limited';
      return 'configured';
    };

    return [
      getLocalEngineStatusMetadata(this.lastSuccessByProvider.get('local-rules-engine') ?? null),
      {
        providerId: gsb.id,
        providerName: gsb.name,
        enabled: gsb.isEnabled(),
        configured: gsb.isConfigured(),
        availabilityState: resolveState(gsb),
        scope: gsb.scope,
        lastSuccessfulCheckAt: this.lastSuccessByProvider.get(gsb.id) ?? null,
        attribution: 'Google Safe Browsing API v5 (non-commercial academic use)',
        commercialNote: 'Non-commercial / academic use only; commercial use requires Google Web Risk.',
        dataSharedSummary: '4-byte SHA-256 hash prefixes of canonicalized URL expressions only.',
      },
      {
        providerId: urlhaus.id,
        providerName: urlhaus.name,
        enabled: urlhaus.isEnabled(),
        configured: urlhaus.isConfigured(),
        availabilityState: resolveState(urlhaus),
        scope: urlhaus.scope,
        lastSuccessfulCheckAt: this.lastSuccessByProvider.get(urlhaus.id) ?? null,
        attribution: 'abuse.ch URLhaus API (read-only lookup)',
        commercialNote: 'Subject to abuse.ch URLhaus fair-use and Auth-Key terms.',
        dataSharedSummary: 'Sanitized HTTP/HTTPS URL submitted to URLhaus /v1/url/ lookup endpoint.',
      },
      {
        providerId: vt.id,
        providerName: vt.name,
        enabled: vt.isEnabled(),
        configured: vt.isConfigured(),
        availabilityState: resolveState(vt),
        scope: vt.scope,
        lastSuccessfulCheckAt: this.lastSuccessByProvider.get(vt.id) ?? null,
        attribution: 'VirusTotal API v3 (read-only URL lookup)',
        commercialNote: 'Non-commercial / academic evaluation; existing URL reports only.',
        dataSharedSummary: 'Base64url-encoded URL identifier queried against existing VirusTotal reports.',
      },
      {
        providerId: otx.id,
        providerName: otx.name,
        enabled: otx.isEnabled(),
        configured: otx.isConfigured(),
        availabilityState: resolveState(otx),
        scope: otx.scope,
        lastSuccessfulCheckAt: this.lastSuccessByProvider.get(otx.id) ?? null,
        attribution: 'AlienVault OTX API v1',
        commercialNote: 'Community and analyst threat pulse correlation with allowlist filtering.',
        dataSharedSummary: 'Sanitized HTTP/HTTPS URL indicator queried against OTX threat pulses.',
      },
    ];
  }
}
