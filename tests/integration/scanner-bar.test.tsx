// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThreatScannerBar } from '@/components/scanner/ThreatScannerBar';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

describe('ThreatScannerBar Phase 02 integration', () => {
  beforeEach(() => {
    useSessionScanStore.getState().resetSession();
    useWorkspaceStore.getState().setDataMode('live');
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
});
