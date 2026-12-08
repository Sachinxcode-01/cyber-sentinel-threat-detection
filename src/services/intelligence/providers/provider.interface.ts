import type { ReputationProviderId } from '@/core/security/validation';

export type ReputationStatus =
  | 'listed'
  | 'no-match'
  | 'unavailable'
  | 'not-checked'
  | 'rate-limited'
  | 'error';

export type ProviderAvailabilityState =
  | 'configured'
  | 'not-configured'
  | 'disabled'
  | 'rate-limited'
  | 'temporarily-unavailable';

export interface ReputationRequest {
  normalizedUrl: string;
  timeoutMs: number;
}

export interface ReputationResult {
  providerId: ReputationProviderId | string;
  providerName: string;
  status: ReputationStatus;
  threatCategories: string[];
  checkedAt: string | null;
  expiresAt: string | null;
  sourceUrl?: string;
  scope: 'url' | 'hash-prefix' | 'domain';
  limitations: string[];
  attribution?: string;
  /** Safe optional metadata supported by actual provider response */
  cached?: boolean;
  listingTimestamp?: string | null;
  urlStatus?: string | null;
  statusDetail?: string;
}

export interface ProviderStatusMetadata {
  providerId: string;
  providerName: string;
  enabled: boolean;
  configured: boolean;
  availabilityState: ProviderAvailabilityState;
  scope: 'url' | 'hash-prefix' | 'domain' | 'local';
  lastSuccessfulCheckAt: string | null;
  attribution: string;
  commercialNote: string;
  dataSharedSummary: string;
}

export interface ReputationProvider {
  readonly id: ReputationProviderId;
  readonly name: string;
  readonly scope: 'url' | 'hash-prefix' | 'domain';
  isEnabled(): boolean;
  isConfigured(): boolean;
  lookup(request: ReputationRequest, signal?: AbortSignal): Promise<ReputationResult>;
}

