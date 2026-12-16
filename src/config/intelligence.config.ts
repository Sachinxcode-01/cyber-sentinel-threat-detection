import { loadServerEnvironment } from '@/config/environment.server';

export const PROVIDER_ENDPOINTS = {
  googleSafeBrowsingV5HashesSearch: 'https://safebrowsing.googleapis.com/v5/hashes:search',
  urlhausV1Url: 'https://urlhaus-api.abuse.ch/v1/url/',
  urlhausV1RecentUrls: 'https://urlhaus-api.abuse.ch/v1/urls/recent/',
  virustotalV3Urls: 'https://www.virustotal.com/api/v3/urls',
  virustotalV3FilesBase: 'https://www.virustotal.com/api/v3/files',
  phishtankCheckUrl: 'https://checkurl.phishtank.com/checkurl/',
  malwarebazaarV1: 'https://mb-api.abuse.ch/api/v1/',
  otxPulsesSubscribed: 'https://otx.alienvault.com/api/v1/pulses/subscribed',
  otxUrlIndicatorBase: 'https://otx.alienvault.com/api/v1/indicators/url',
  chainabuseReports: 'https://api.chainabuse.com/v0/reports',
} as const;

export const PROVIDER_DEFAULTS = {
  maxResponseBytes: 256 * 1024, // 256 KB strict response cap
  googleDefaultTtlMs: 5 * 60 * 1000, // 5 minutes fallback if cacheDuration omitted
  urlhausDefaultTtlMs: 10 * 60 * 1000, // 10 minutes fair-use TTL
  maxCacheEntries: 500,
  clientRateLimitWindowMs: 60_000,
  clientRateLimitMaxRequests: 20,
  providerCooldownMs: 60_000,
} as const;

export function getIntelligenceRuntimeConfig() {
  return loadServerEnvironment();
}

