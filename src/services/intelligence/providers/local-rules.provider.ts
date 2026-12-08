import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';

export function getLocalEngineStatusMetadata(lastCheckedAt: string | null = null): ProviderStatusMetadata {
  return {
    providerId: 'local-rules-engine',
    providerName: 'Local URL & Heuristic Detection Engine',
    enabled: true,
    configured: true,
    availabilityState: 'configured',
    scope: 'local',
    lastSuccessfulCheckAt: lastCheckedAt,
    attribution: `CyberSentinel Engine v${SCORING_ENGINE_VERSION} · Rules ${RULES_VERSION}`,
    commercialNote: 'Runs 100% locally with zero outbound network transmission.',
    dataSharedSummary: 'None — all structural, domain, brand, and Unicode inspection runs locally.',
  };
}

