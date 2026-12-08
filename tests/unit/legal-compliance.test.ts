import { beforeEach, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, getLegalDocumentBySlug } from '@/data/legal-compliance';
import { CONSENT_STORAGE_KEY, useComplianceStore } from '@/stores/compliance-store';

describe('Legal & Compliance Data (15 Modules)', () => {
  it('defines all 15 numbered compliance documents with unique slugs and sections', () => {
    expect(LEGAL_DOCUMENTS).toHaveLength(15);

    const numbers = LEGAL_DOCUMENTS.map((d) => d.number);
    expect(numbers).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
    ]);

    const slugs = new Set(LEGAL_DOCUMENTS.map((d) => d.slug));
    expect(slugs.size).toBe(15);

    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.title.trim().length).toBeGreaterThan(0);
      expect(doc.summary.trim().length).toBeGreaterThan(0);
      expect(doc.sections.length).toBeGreaterThan(0);
      expect(getLegalDocumentBySlug(doc.slug)).toEqual(doc);
    }
  });
});

describe('useComplianceStore consent defaults and mutations', () => {
  beforeEach(() => {
    useComplianceStore.getState().resetConsentPreferences();
  });

  it('starts with non-essential cookies and marketing consent disabled by default', () => {
    const state = useComplianceStore.getState();
    expect(state.cookiePreferences.essential).toBe(true);
    expect(state.cookiePreferences.preferences).toBe(false);
    expect(state.cookiePreferences.diagnostics).toBe(false);
    expect(state.marketingConsent.optedIn).toBe(false);
    expect(state.marketingConsent.securityAdvisories).toBe(false);
  });

  it('updates cookie preferences, marketing opt-in, withdrawal, and reset cleanly', () => {
    useComplianceStore.getState().acceptAllCookies();
    expect(useComplianceStore.getState().bannerDismissed).toBe(true);
    expect(useComplianceStore.getState().cookiePreferences.preferences).toBe(true);

    useComplianceStore.getState().updateMarketingConsent({
      optedIn: true,
      securityAdvisories: true,
      productUpdates: false,
      researchBulletins: false,
    });
    expect(useComplianceStore.getState().marketingConsent.optedIn).toBe(true);
    expect(useComplianceStore.getState().marketingConsent.securityAdvisories).toBe(true);

    useComplianceStore.getState().withdrawMarketingConsent();
    expect(useComplianceStore.getState().marketingConsent.optedIn).toBe(false);

    useComplianceStore.getState().resetConsentPreferences();
    expect(useComplianceStore.getState().bannerDismissed).toBe(false);
    expect(useComplianceStore.getState().updatedAt).toBeNull();
    expect(CONSENT_STORAGE_KEY).toBe('cybersentinel_consent_v1');
  });
});
