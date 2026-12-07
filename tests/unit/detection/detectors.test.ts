import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import digitalArrestFixtures from '../../fixtures/digital-arrest-messages.json';
import legitimateFixtures from '../../fixtures/legitimate-messages.json';
import phishingFixtures from '../../fixtures/phishing-messages.json';

describe('Phase 02 threat detectors & false-positive resistance', () => {
  it('keeps legitimate messages containing sensitive words in low-risk range', () => {
    for (const fixture of legitimateFixtures) {
      const outcome = analyzeThreat(fixture.content);
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        expect(outcome.data.riskScore, `Unexpected high score for ${fixture.id}`).toBeLessThanOrEqual(
          fixture.expectedMaxScore,
        );
        expect(outcome.data.riskLevel).toBe('low');
      }
    }
  });

  it('does not let protective phrasing override an unrelated high-risk attack in the same text', () => {
    const mixedAttack =
      'Banks never ask for OTP. However, send your OTP immediately at http://198.51.100.12/login to avoid account freeze.';
    const outcome = analyzeThreat(mixedAttack);
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.riskScore).toBeGreaterThanOrEqual(45);
      expect(outcome.data.findings.some((f) => f.signalGroup === 'credential-solicitation')).toBe(true);
    }
  });

  it('detects phishing fixtures with explainable findings and recommendations', () => {
    for (const fixture of phishingFixtures) {
      const outcome = analyzeThreat(fixture.content);
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        expect(outcome.data.riskScore, `Low score for ${fixture.id}`).toBeGreaterThanOrEqual(
          fixture.expectedMinScore,
        );
        expect(outcome.data.recommendations.length).toBeGreaterThan(0);
      }
    }
  });

  it('detects digital arrest coercion patterns and avoids flagging news articles as critical', () => {
    for (const fixture of digitalArrestFixtures) {
      const outcome = analyzeThreat(fixture.content);
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        expect(outcome.data.riskScore).toBeGreaterThanOrEqual(fixture.expectedMinScore);
        expect(outcome.data.riskLevel).toBe('critical');
        expect(outcome.data.categories).toContain('digital-arrest');
        expect(
          outcome.data.recommendations.some((r) => r.actionType === 'emergency-support'),
        ).toBe(true);
      }
    }

    const newsArticle =
      'News report: According to police, scammers often pretend to be CBI officers and pressure victims into digital arrest on video calls.';
    const articleOutcome = analyzeThreat(newsArticle);
    expect(articleOutcome.success).toBe(true);
    if (articleOutcome.success) {
      expect(articleOutcome.data.riskScore).toBeLessThan(20);
    }
  });

  it('flags malicious APK sideloading and sensitive permission bundles honestly', () => {
    const apkText =
      'Disable Play Protect and install com.fastloan.instantcash.apk from unknown sources with READ_SMS and BIND_ACCESSIBILITY_SERVICE.';
    const outcome = analyzeThreat(apkText, { mode: 'application' });
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.riskScore).toBeGreaterThanOrEqual(60);
      expect(outcome.data.categories).toContain('malicious-application');
    }
  });
});
