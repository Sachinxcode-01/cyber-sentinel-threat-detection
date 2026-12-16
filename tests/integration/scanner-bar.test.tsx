// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

describe('ThreatScannerBar Phase 02 integration', () => {
  beforeEach(() => {
    useSessionScanStore.getState().resetSession();
    useWorkspaceStore.getState().setDataMode('live');
    useWorkspaceStore.getState().setSearchQuery('');
  });

  it('shows validation error on empty submission without clearing non-empty invalid input', () => {
    render(<ThreatScannerBar mode="unified" />);
    const textarea = screen.getByPlaceholderText(
      /paste a suspicious message, url or application link/i,
    ) as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'ab' } });
    fireEvent.click(screen.getByRole('button', { name: /scan threat/i }));

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(textarea.value).toBe('ab');
  });

  it('executes real detection on sample input, displays risk verdict, and updates session store', () => {
    render(<ThreatScannerBar mode="unified" />);
    fireEvent.click(screen.getByRole('button', { name: /\+ sample input/i }));
    fireEvent.click(screen.getByRole('button', { name: /scan threat/i }));

    const region = screen.getByRole('region', { name: /latest threat assessment summary/i });
    expect(region).toHaveTextContent(/\/100/);
    expect(useSessionScanStore.getState().scans).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /reset/i }));
    expect(useSessionScanStore.getState().latestScanId).toBeNull();
  });

  it('loads searchQuery from workspace store, clears it, and focuses the scanner input', () => {
    render(<ThreatScannerBar mode="unified" />);
    const textarea = screen.getByPlaceholderText(
      /paste a suspicious message, url or application link/i,
    ) as HTMLTextAreaElement;

    act(() => {
      useWorkspaceStore.getState().setSearchQuery('hxxps://sbi-kyc-verify-portal.xyz/auth/otp');
    });

    expect(textarea.value).toBe('hxxps://sbi-kyc-verify-portal.xyz/auth/otp');
    expect(useWorkspaceStore.getState().searchQuery).toBe('');
    expect(document.activeElement).toBe(textarea);
  });

  it('calls POST /api/scan with consentExternalIntel when Live Intel toggle is enabled', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            scanId: 'live-scan-1',
            analyzedAt: '2026-12-16T18:00:00.000Z',
            durationMs: 25,
            engineVersion: '2.0.0',
            rulesVersion: '2026.12',
            inputType: 'url',
            riskScore: 88,
            riskLevel: 'critical',
            categories: ['deceptive-url'],
            findings: [],
            scoreContributions: [],
            contextualModifiers: [],
            recommendations: [],
            extractedUrls: ['hxxps://evil-test.xyz/login'],
            urlDetails: [],
            limitations: [],
            analyzedContentPreview: 'hxxps://evil-test.xyz/login',
            moduleStatuses: [
              {
                moduleId: 'url-reputation',
                label: 'URL & Domain Reputation Engine',
                mode: 'live-api',
                detail: 'Checked live threat APIs.',
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    try {
      render(<ThreatScannerBar mode="unified" />);
      const toggle = screen.getByRole('button', { name: /live intel: off/i });
      fireEvent.click(toggle);
      expect(screen.getByRole('button', { name: /live intel: on/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      const textarea = screen.getByPlaceholderText(
        /paste a suspicious message, url or application link/i,
      );
      fireEvent.change(textarea, { target: { value: 'https://evil-test.xyz/login' } });
      fireEvent.click(screen.getByRole('button', { name: /scan threat/i }));

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith(
          '/api/scan',
          expect.objectContaining({
            method: 'POST',
          }),
        );
      });

      const bodyArg = JSON.parse(String((fetchSpy.mock.calls[0]?.[1] as RequestInit).body)) as {
        consentExternalIntel?: boolean;
      };
      expect(bodyArg.consentExternalIntel).toBe(true);
      expect(await screen.findByText('Live Intel')).toBeInTheDocument();
      expect(useSessionScanStore.getState().scans[0]?.result.riskScore).toBe(88);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
