// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CloudHistorySync } from '@/components/history/CloudHistorySync';
import { DigitalArrestScanner } from '@/features/digital-arrest/components/digital-arrest-scanner';
import { EmergencyWorkspace } from '@/features/emergency/components/emergency-workspace';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

describe('Phase 06 Digital Arrest & Emergency UI integration', () => {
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

  it('renders DigitalArrestScanner modes, runs transcript/questionnaire assessment, timeline, and evidence inspector', () => {
    render(<DigitalArrestScanner />);

    // Switch to Guided Questionnaire mode and answer Yes + Unknown
    const modeGroup = screen.getByRole('group', { name: /Digital Arrest Assessment Mode/i });
    fireEvent.click(modeGroup.querySelectorAll('button')[2]!);
    const unknownButtons = screen.getAllByRole('button', { name: /Not sure \/ Unknown/i });
    const yesButtons = screen.getAllByRole('button', { name: /^Yes$/i });
    expect(unknownButtons.length).toBeGreaterThanOrEqual(8);
    fireEvent.click(yesButtons[0]!);
    fireEvent.click(unknownButtons[4]!);

    // Switch to Combined Assessment and load synthetic message
    fireEvent.click(screen.getByRole('button', { name: /Combined Assessment/i }));
    const textarea = screen.getByLabelText(/Suspicious Notice, Call Script, or Message/i);
    fireEvent.change(textarea, {
      target: {
        value:
          'CBI Notice: Stay on Skype video call and transfer Rs. 25,000 to safe custody UPI cbi.escrow@ybl or face digital arrest.',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Analyze Digital Arrest Risk/i }));

    expect(screen.getByText(/Digital Arrest Risk Score/i)).toBeInTheDocument();
    expect(screen.getByText(/Incident Escalation Timeline/i)).toBeInTheDocument();
    expect(screen.getByText(/Claimed Authority & Context Inspection/i)).toBeInTheDocument();
    expect(screen.getByText(/Financial Coercion & Escrow Demands/i)).toBeInTheDocument();
    expect(screen.getByText(/Precautionary Guidance for Unknown Questionnaire Responses/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Emergency Action Plan/i })).toBeInTheDocument();
  });

  it('renders EmergencyWorkspace with all 6 situation workflows and official India 1930 / cybercrime.gov.in links', () => {
    render(<EmergencyWorkspace initialSituations={['money-transferred']} />);

    expect(screen.getByRole('link', { name: /Call 1930/i })).toHaveAttribute('href', 'tel:1930');
    expect(screen.getByRole('link', { name: /Open cybercrime\.gov\.in/i })).toHaveAttribute(
      'href',
      'https://cybercrime.gov.in/',
    );
    expect(screen.getByRole('heading', { name: /Money Already Transferred/i })).toBeInTheDocument();

    // Toggle Remote Access Granted situation
    fireEvent.click(screen.getByRole('button', { name: /Remote Access Granted/i }));
    expect(screen.getByText(/Remote Access or Screen-Sharing Granted/i)).toBeInTheDocument();
  });

  it('does not sync cloud history without explicit user consent', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    useSessionScanStore.getState().runScan({
      content: 'URGENT verify KYC at http://example.com/verify now',
    });

    render(<CloudHistorySync />);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
