// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmailScanner } from '@/features/email-security/components/email-scanner';
import { WhatsappScanner } from '@/features/messaging-security/components/whatsapp-scanner';
import { PhishingScanner } from '@/features/phishing/components/phishing-scanner';
import { SmsScanner } from '@/features/sms-security/components/sms-scanner';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

describe('Phase 04 Communication Scanners UI integration', () => {
  beforeEach(() => {
    useSessionScanStore.getState().resetSession();
    useWorkspaceStore.getState().setDataMode('live');
    vi.restoreAllMocks();
  });

  it('renders PhishingScanner, analyzes input safely without XSS, and clears state', () => {
    render(<PhishingScanner />);

    const textarea = screen.getByLabelText(/suspicious message content/i) as HTMLTextAreaElement;
    fireEvent.change(textarea, {
      target: {
        value:
          '<script>alert(1)</script> URGENT: Your SBI KYC is suspended. Enter your OTP at http://sbi-kyc.example/login immediately.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyze communication/i }));

    expect(screen.getByText(/Message Evidence Inspector/i)).toBeInTheDocument();
    expect(screen.getByText(/Social Engineering Indicator Radar/i)).toBeInTheDocument();
    expect(document.querySelectorAll('script').length).toBe(0);
    expect(document.querySelectorAll('a[href*="sbi-kyc"]').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /clear assessment/i }));
    expect(useSessionScanStore.getState().latestScanId).toBeNull();
  });

  it('renders EmailScanner, inspects reported auth headers with provenance, and never triggers outbound fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ providers: [] }), { status: 200 }),
    );

    render(<EmailScanner />);
    fireEvent.click(screen.getByRole('button', { name: /spoofed bank \+ auth fail/i }));
    fireEvent.click(screen.getByRole('button', { name: /analyze email/i }));

    expect(
      screen.getByRole('heading', { name: /Reported email authentication results/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Sender Identity Inspection/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Email Header Inspector/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Attachment Metadata Summary/i }),
    ).toBeInTheDocument();

    // Only optional /api/health metadata fetch in EmbeddedUrlPanel, zero fetches to submitted domains
    await waitFor(() => {
      for (const call of fetchSpy.mock.calls) {
        expect(String(call[0])).not.toContain('sbi-kyc-portal');
      }
    });
  });

  it('renders SmsScanner and WhatsappScanner and produces real findings', () => {
    const { unmount } = render(<SmsScanner />);
    fireEvent.click(screen.getByRole('button', { name: /electricity disconnection/i }));
    fireEvent.click(screen.getByRole('button', { name: /analyze sms/i }));
    expect(screen.getByText(/Communication Risk Assessment/i)).toBeInTheDocument();
    unmount();

    useSessionScanStore.getState().resetSession();
    render(<WhatsappScanner />);
    fireEvent.click(screen.getByRole('button', { name: /task \/ job scam/i }));
    fireEvent.click(screen.getByRole('button', { name: /analyze message/i }));
    expect(screen.getByText(/Observed Manipulation Dimensions/i)).toBeInTheDocument();
  });
});
