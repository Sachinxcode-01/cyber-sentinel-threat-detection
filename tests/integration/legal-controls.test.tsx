// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CookieConsentBanner } from '@/features/legal/components/CookieConsentBanner';
import { CookieConsentControl } from '@/features/legal/components/CookieConsentControl';
import { DataDeletionControl } from '@/features/legal/components/DataDeletionControl';
import { LegalHubView } from '@/features/legal/components/LegalHubView';
import { MarketingConsentControl } from '@/features/legal/components/MarketingConsentControl';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

describe('Legal & Compliance interactive controls', () => {
  beforeAll(() => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, String(value));
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => {
          store.clear();
        },
      },
    });
  });

  beforeEach(() => {
    window.localStorage.clear();
    useComplianceStore.getState().resetConsentPreferences();
    useSessionScanStore.getState().resetSession();
  });

  it('dismisses CookieConsentBanner when Essential Only is selected', () => {
    render(<CookieConsentBanner />);
    expect(screen.getByText(/Privacy & Storage Notice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Essential Only/i }));
    expect(useComplianceStore.getState().bannerDismissed).toBe(true);
    expect(useComplianceStore.getState().cookiePreferences.preferences).toBe(false);
  });

  it('updates CookieConsentControl and MarketingConsentControl preferences', () => {
    render(
      <div>
        <CookieConsentControl />
        <MarketingConsentControl />
      </div>,
    );

    const prefCheckbox = screen.getByRole('checkbox', {
      name: /Enable Workspace UI Preferences storage/i,
    });
    fireEvent.click(prefCheckbox);
    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));
    expect(useComplianceStore.getState().cookiePreferences.preferences).toBe(true);

    const advisoryCheckbox = screen.getByRole('checkbox', {
      name: /Opt in to Security Advisories and Scam Alerts/i,
    });
    fireEvent.click(advisoryCheckbox);
    fireEvent.click(screen.getByRole('button', { name: /Save Consent Choice/i }));
    expect(useComplianceStore.getState().marketingConsent.optedIn).toBe(true);
    expect(useComplianceStore.getState().marketingConsent.securityAdvisories).toBe(true);
  });

  it('erases active session scans and saved consent preferences via DataDeletionControl', () => {
    useSessionScanStore.getState().runScan({
      content: 'URGENT verify KYC at http://example.com/verify now',
    });
    useComplianceStore.getState().acceptAllCookies();
    expect(useSessionScanStore.getState().scans).toHaveLength(1);

    render(<DataDeletionControl mode="gdpr" />);
    fireEvent.click(screen.getByRole('button', { name: /Erase All Local & Session Data/i }));

    expect(useSessionScanStore.getState().scans).toHaveLength(0);
    expect(useComplianceStore.getState().bannerDismissed).toBe(false);
    expect(window.localStorage.getItem('cybersentinel_consent_v1')).toBeNull();
  });

  it('renders all 15 modules in LegalHubView and filters by category', () => {
    render(<LegalHubView />);
    expect(screen.getByText(/15 Compliance Modules/i)).toBeInTheDocument();
    expect(screen.getByText('Open-Source Licences & Attributions')).toBeInTheDocument();
    expect(screen.getByText('Payment & Subscription Terms')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Governance & Security' }));
    expect(screen.getByText('Data Breach Procedures')).toBeInTheDocument();
    expect(screen.queryByText('Payment & Subscription Terms')).not.toBeInTheDocument();
  });
});
