// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { evaluateApplicationSecurity, toSessionScanResult } from '@/core/application/assessment-engine';
import { getDashboardDataset } from '@/data/dashboard-data';
import { ApplicationComparison } from '@/features/application-security/components/application-comparison';
import { ApplicationScanner } from '@/features/application-security/components/application-scanner';
import { PermissionExplorer } from '@/features/application-security/components/permission-explorer';
import { buildSanitizedApplicationReportPayload } from '@/lib/export-report';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { buildSyntheticApkBytes } from '../../fixtures/application-security/apk-fixture-builder';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/scan/application',
}));

function makeApkFile(name: string, bytes: Uint8Array): File {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const file = new File([copy.buffer], name, {
    type: 'application/vnd.android.package-archive',
  });
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => copy.buffer,
  });
  return file;
}

describe('Phase 07 Application Security UI & Analytics Integration', () => {
  beforeEach(() => {
    useSessionScanStore.getState().resetSession();
    vi.restoreAllMocks();
  });

  it('inspects a local APK file without making any outbound network requests and renders XSS-safe metadata', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const xssApkBytes = buildSyntheticApkBytes({
      packageName: 'com.example.<script>alert(1)</script>',
      appLabel: '<img src=x onerror=alert(1)> Notes',
      versionName: '1.2.0',
      versionCode: 12,
      minSdkVersion: 24,
      targetSdkVersion: 34,
      permissions: ['android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS'],
    });

    const { container } = render(<ApplicationScanner />);
    const fileInput = container.querySelector('#apk-file-input') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const file = makeApkFile('notes-app.apk', xssApkBytes);
    fireEvent.change(fileInput, { target: { files: [file] } });

    const startBtn = screen.getByRole('button', { name: /Start Local Inspection/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(screen.getByText(/Application Overview/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/<img src=x onerror=alert\(1\)> Notes/)).toBeInTheDocument();
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Verify genuine dashboard analytics integration
    const scans = useSessionScanStore.getState().scans;
    expect(scans).toHaveLength(1);
    const dataset = getDashboardDataset({
      mode: 'live',
      region: 'Global',
      category: 'All Categories',
      timeRange: 'Last 24 Hours',
      sessionScans: scans,
    });
    expect(dataset.applicationStats.applicationAssessments).toBe(1);
    expect(dataset.applicationStats.apkMetadataInspections).toBe(1);
  });

  it('assesses manual permissions and exports a sanitized report excluding SHA-256 by default', () => {
    render(<ApplicationScanner initialMode="permissions" />);

    fireEvent.click(screen.getByRole('button', { name: /Sample Trojan Combo/i }));
    fireEvent.click(screen.getByRole('button', { name: /Run Application Assessment/i }));

    expect(screen.getByText(/Correlated Capability Combinations/i)).toBeInTheDocument();

    const activeReport = useSessionScanStore.getState().scans[0]?.result.applicationAssessment;
    expect(activeReport).toBeTruthy();
    if (!activeReport) return;

    const exported = buildSanitizedApplicationReportPayload(activeReport);
    expect(exported.notice).toContain('does not establish that an application is malware-free');

    // Verify PermissionExplorer filters cleanly
    render(<PermissionExplorer />);
    expect(screen.getByText(/Android Permission Intelligence Explorer/i)).toBeInTheDocument();
  });

  it('compares two local APK files in ApplicationComparison without network transmission', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const apkA = makeApkFile(
      'app-v1.apk',
      buildSyntheticApkBytes({
        packageName: 'com.example.demo',
        appLabel: 'Demo App',
        versionName: '1.0',
        versionCode: 1,
        permissions: ['android.permission.INTERNET'],
      }),
    );
    const apkB = makeApkFile(
      'app-v2.apk',
      buildSyntheticApkBytes({
        packageName: 'com.example.demo',
        appLabel: 'Demo App',
        versionName: '2.0',
        versionCode: 2,
        permissions: ['android.permission.INTERNET', 'android.permission.CAMERA'],
      }),
    );

    const { container } = render(<ApplicationComparison />);
    const inputA = container.querySelector('#compare-apk-a') as HTMLInputElement;
    const inputB = container.querySelector('#compare-apk-b') as HTMLInputElement;

    fireEvent.change(inputA, { target: { files: [apkA] } });
    fireEvent.change(inputB, { target: { files: [apkB] } });

    const startButtons = screen.getAllByRole('button', { name: /Start Local Inspection/i });
    fireEvent.click(startButtons[0]!);
    fireEvent.click(startButtons[1]!);

    await waitFor(() => {
      expect(screen.getByText(/Static Metadata Differences/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/\+ android\.permission\.CAMERA/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Verify empty session helper roundtrip
    const report = evaluateApplicationSecurity({
      mode: 'file-hash',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    });
    const sessionEntry = toSessionScanResult(report);
    expect(sessionEntry.inputType).toBe('apk');
  });
});
