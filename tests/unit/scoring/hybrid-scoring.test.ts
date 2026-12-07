import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import { mergeReputationIntoScanResult } from '@/core/scoring/reputation-scoring';
import { calculateHybridScore } from '@/core/scoring/scoring-engine';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';

describe('explainable hybrid scoring & reputation deduplication', () => {
  it('deduplicates multiple external providers reporting the same threat while preserving both sources', () => {
    const now = Date.now();
    const freshExpiry = new Date(now + 300_000).toISOString();
    const checkedAt = new Date(now).toISOString();

    const bothListed: ReputationResult[] = [
      {
        providerId: 'google-safe-browsing',
        providerName: 'Google Safe Browsing (v5 Hash-Prefix)',
        status: 'listed',
        threatCategories: ['Malware'],
        checkedAt,
        expiresAt: freshExpiry,
        scope: 'hash-prefix',
        limitations: [],
      },
      {
        providerId: 'urlhaus',
        providerName: 'abuse.ch URLhaus',
        status: 'listed',
        threatCategories: ['Malware Download'],
        checkedAt,
        expiresAt: freshExpiry,
        scope: 'url',
        limitations: [],
      },
    ];

    const oneListed: ReputationResult[] = [bothListed[0]!];

    const twoProvidersScore = calculateHybridScore([], bothListed, 'hxxps://bad.example/a', now);
    const oneProviderScore = calculateHybridScore([], oneListed, 'hxxps://bad.example/a', now);

    // Single deduplicated external-threat-intelligence contribution
    const repContrib = twoProvidersScore.scoreContributions.find(
      (c) => c.signalGroup === 'external-threat-intelligence',
    );
    expect(repContrib?.appliedWeight).toBe(45);
    expect(oneProviderScore.scoreContributions[0]?.appliedWeight).toBe(45);
    expect(twoProvidersScore.deduplicatedFindings[0]?.description).toContain('Google Safe Browsing');
    expect(twoProvidersScore.deduplicatedFindings[0]?.description).toContain('abuse.ch URLhaus');
  });

  it('ignores expired provider listings and never penalizes or rewards unavailable/no-match providers', () => {
    const now = Date.now();
    const expiredListing: ReputationResult = {
      providerId: 'urlhaus',
      providerName: 'abuse.ch URLhaus',
      status: 'listed',
      threatCategories: ['Malware Download'],
      checkedAt: new Date(now - 600_000).toISOString(),
      expiresAt: new Date(now - 10_000).toISOString(),
      scope: 'url',
      limitations: [],
    };
    const unavailable: ReputationResult = {
      providerId: 'google-safe-browsing',
      providerName: 'Google Safe Browsing',
      status: 'unavailable',
      threatCategories: [],
      checkedAt: null,
      expiresAt: null,
      scope: 'hash-prefix',
      limitations: [],
    };
    const noMatch: ReputationResult = {
      providerId: 'google-safe-browsing',
      providerName: 'Google Safe Browsing',
      status: 'no-match',
      threatCategories: [],
      checkedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 300_000).toISOString(),
      scope: 'hash-prefix',
      limitations: [],
    };

    const baseline = calculateHybridScore([], [], 'hxxps://neutral.example', now);
    const withExpiredAndUnavail = calculateHybridScore(
      [],
      [expiredListing, unavailable],
      'hxxps://neutral.example',
      now,
    );
    const withNoMatch = calculateHybridScore([], [noMatch], 'hxxps://neutral.example', now);

    expect(withExpiredAndUnavail.riskScore).toBe(baseline.riskScore);
    expect(withNoMatch.riskScore).toBe(baseline.riskScore);
  });

  it('merges fresh threat listing into an existing scan without creating duplicate findings', () => {
    const localScan = analyzeThreat('http://sbi-verify-desk.example/login', {
      mode: 'url',
      inputType: 'url',
    });
    expect(localScan.success).toBe(true);
    if (!localScan.success) return;

    const now = Date.now();
    const merged = mergeReputationIntoScanResult(
      localScan.data,
      {
        assessmentStatus: 'complete',
        coverageLabel: 'Full external reputation coverage',
        providers: [
          {
            providerId: 'google-safe-browsing',
            providerName: 'Google Safe Browsing (v5 Hash-Prefix)',
            status: 'listed',
            threatCategories: ['Phishing / Social Engineering'],
            checkedAt: new Date(now).toISOString(),
            expiresAt: new Date(now + 300_000).toISOString(),
            scope: 'hash-prefix',
            limitations: [],
          },
        ],
        distinctThreatCategories: ['Phishing / Social Engineering'],
        hasListedThreat: true,
        checkedAt: new Date(now).toISOString(),
        limitations: [],
      },
      now,
    );

    expect(merged.scanId).toBe(localScan.data.scanId);
    expect(merged.riskScore).toBeGreaterThanOrEqual(80);
    expect(merged.riskLevel).toBe('critical');
    expect(merged.reputation?.hasListedThreat).toBe(true);
  });
});
