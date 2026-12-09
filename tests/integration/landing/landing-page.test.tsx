// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { LandingPage } from '@/features/landing/components/LandingPage';
import { useSessionScanStore } from '@/stores/session-scan.store';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => '/',
}));

vi.mock('@/components/globe/CyberGlobe', () => ({
  CyberGlobe: () => <div data-testid="mock-cyber-globe">Illustrative geographic telemetry (simulated)</div>,
}));

vi.mock('@/components/globe/ParticleFieldBackdrop', () => ({
  ParticleFieldBackdrop: () => <div data-testid="mock-particle-field" />,
}));

describe('Phase 06.2 LandingPage integration', () => {
  beforeEach(() => {
    useSessionScanStore.getState().resetSession();
  });

  it(
    'renders guest navigation, hero headings, interactive demo with XSS/defanging protection, and FAQ',
    { timeout: 25000 },
    () => {
    render(<LandingPage initialUser={null} />);

    // Navigation & Guest Controls
    const nav = screen.getByRole('navigation', { name: 'Landing page sections' });
    expect(within(nav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#features');
    expect(within(nav).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '#faq');
    expect(screen.getAllByRole('link', { name: 'Sign In' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Launch Dashboard' }).length).toBeGreaterThanOrEqual(1);

    // Hero Headings
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Detect Threats\.\s*Prevent Scams\.\s*Stay Secure\./i,
      }),
    ).toBeInTheDocument();

    // Interactive Demo: empty invalid input validation
    const demoInput = screen.getByLabelText(/Suspicious message, URL, or prompt/i);
    fireEvent.change(demoInput, { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Local Analysis/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least/i);
    expect((demoInput as HTMLTextAreaElement).value).toBe('a');

    // Interactive Demo: real detection + XSS safety + defanged URL rendering
    fireEvent.change(demoInput, {
      target: {
        value:
          'Verify KYC at https://sbi-kyc.paypa1-verify.example/login <script>alert(1)</script> and share OTP.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Run Local Analysis/i }));

    const outputRegion = screen.getByRole('region', {
      name: 'Interactive demonstration assessment output',
    });
    expect(within(outputRegion).getByText(/Detected Warning Indicators/i)).toBeInTheDocument();
    expect(outputRegion.querySelector('script')).toBeNull();
    expect(
      outputRegion.querySelector('a[href*="sbi-kyc.paypa1-verify.example"]'),
    ).toBeNull();

    // Reset works cleanly
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/i }));
    expect(within(outputRegion).getByText(/Ready for local threat assessment/i)).toBeInTheDocument();

    // FAQ search & toggle
    const faqSearch = screen.getByLabelText('Search frequently asked questions');
    fireEvent.change(faqSearch, { target: { value: 'digital arrest' } });
    const faqButton = screen.getByRole('button', {
      name: /Does CyberSentinel detect digital arrest scams\?/i,
    });
    expect(faqButton).toBeInTheDocument();
    fireEvent.click(faqButton);
    expect(faqButton).toHaveAttribute('aria-expanded', 'true');
  },
  );

  it('shows authenticated AccountMenu controls when initialUser is present', () => {
    const mockUser = {
      id: 'user-123',
      email: 'analyst@example.com',
      app_metadata: { provider: 'google' },
      user_metadata: { full_name: 'Asha Rao' },
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
    } as unknown as User;

    render(<LandingPage initialUser={mockUser} />);
    expect(screen.getByRole('button', { name: /Account menu for Asha Rao/i })).toBeInTheDocument();
  });
});
