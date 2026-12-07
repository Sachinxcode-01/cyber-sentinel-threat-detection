import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';

describe('ThreatScannerBar', () => {
  it('shows validation error on empty submission', () => {
    render(<ThreatScannerBar mode="unified" />);
    fireEvent.click(screen.getByRole('button', { name: /scan threat/i }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('loads sample input, submits cleanly, and displays Phase 01 notice without fake risk scores', () => {
    render(<ThreatScannerBar mode="unified" />);
    fireEvent.click(screen.getByRole('button', { name: /\+ sample input/i }));

    const textarea = screen.getByPlaceholderText(
      /paste a suspicious message, url or application link/i,
    ) as HTMLTextAreaElement;
    expect(textarea.value.length).toBeGreaterThan(10);

    fireEvent.click(screen.getByRole('button', { name: /scan threat/i }));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/engine pending phase 02/i);
    expect(status).toHaveTextContent(/hxxp:\/\//i);
  });
});
