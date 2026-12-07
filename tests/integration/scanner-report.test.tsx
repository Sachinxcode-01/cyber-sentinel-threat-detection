// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import { ScanReportView } from '@/features/scan-report/components/scan-report-view';

describe('ScanReportView integration & XSS-safe rendering', () => {
  it('renders evidence, non-clickable defanged URLs, and raw script text safely as plain text', () => {
    const input =
      '<script>alert(1)</script> URGENT: Share your OTP at http://sbi-login.example/kyc?token=998811';
    const outcome = analyzeThreat(input);
    expect(outcome.success).toBe(true);
    if (!outcome.success) return;

    render(
      <ScanReportView
        result={outcome.data}
        originalText={input}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(/Threat Risk Assessment/i)).toBeInTheDocument();
    expect(screen.getByText(/Extracted URL Structural Inspection/i)).toBeInTheDocument();
    expect(screen.getAllByText(/hxxp:\/\/sbi-login\.example\/kyc/i).length).toBeGreaterThanOrEqual(1);
    // Script tag must render as visible literal text, never as an injected <script> DOM node
    expect(screen.getByText(/<script>alert\(1\)<\/script>/i)).toBeInTheDocument();
    expect(document.querySelectorAll('script').length).toBe(0);
    expect(document.querySelectorAll('a[href*="sbi-login"]').length).toBe(0);
  });
});
