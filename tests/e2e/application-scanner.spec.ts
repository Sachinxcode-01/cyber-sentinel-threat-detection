import { expect, test } from '@playwright/test';
import { buildSyntheticApkBytes } from '../fixtures/application-security/apk-fixture-builder';

test.describe('Phase 07 Application Security E2E Workflows', () => {
  test('inspects a synthetic APK locally without uploading binaries, clears state, and tests manual permissions & hash consent', async ({
    page,
  }) => {
    const outboundRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('/api/reputation')) {
        outboundRequests.push(url);
      }
    });

    await page.goto('/scan/application', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Application Security Inspector' }),
    ).toBeVisible();

    // 1. Local APK Inspection workflow (file never leaves browser)
    const apkBytes = buildSyntheticApkBytes({
      packageName: 'com.example.benignreader',
      appLabel: 'Doc Reader',
      versionName: '3.1.0',
      versionCode: 31,
      minSdkVersion: 24,
      targetSdkVersion: 34,
      permissions: ['android.permission.POST_NOTIFICATIONS'],
      includeV2Cert: true,
      certSubjectCn: 'Doc Reader Studio',
    });

    await page.locator('#apk-file-input').setInputFiles({
      name: 'doc-reader.apk',
      mimeType: 'application/vnd.android.package-archive',
      buffer: Buffer.from(apkBytes),
    });
    await expect(page.getByText('doc-reader.apk')).toBeVisible();

    await page.getByRole('button', { name: 'Start Local Inspection' }).click();
    await expect(page.getByText('Application Overview')).toBeVisible();
    await expect(page.getByText('com.example.benignreader')).toBeVisible();
    await expect(page.getByText('Metadata inspected only')).toBeVisible();
    expect(outboundRequests).toHaveLength(0);

    // 2. Clear temporary state
    await page.getByRole('button', { name: 'New Assessment' }).click();
    await expect(page.getByText('Five Defensive Assessment Modes')).toBeVisible();

    // 3. Manual permission assessment
    await page.getByRole('button', { name: /Permission Assessment/i }).click();
    await page.getByRole('button', { name: /Sample Trojan Combo/i }).click();
    await page.getByRole('button', { name: /Run Application Assessment/i }).click();
    await expect(page.getByText(/Correlated Capability Combinations/i)).toBeVisible();

    // 4. SHA-256 hash reputation consent flow (mocked API response)
    await page.route('**/api/reputation/file', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            providerId: 'virustotal',
            providerName: 'VirusTotal File Hash Intelligence',
            status: 'not-found',
            sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            statusDetail: 'No existing file report found for this SHA-256 fingerprint.',
            limitations: ['Absent hashes are never proof of safety.'],
          },
        }),
      });
    });

    await page.getByRole('button', { name: /File Hash \(SHA-256\)/i }).click();
    await page.getByRole('button', { name: /Valid 64-Hex Example/i }).click();
    await page.getByRole('button', { name: /Run Application Assessment/i }).click();
    await expect(page.getByText(/Optional External Hash Reputation Check/i)).toBeVisible();

    const consentCheckbox = page.getByRole('checkbox', {
      name: /I consent to sending this SHA-256 fingerprint/i,
    });
    await expect(consentCheckbox).toBeVisible();
    await consentCheckbox.check();
    await page.getByRole('button', { name: /Check SHA-256 Reputation/i }).click();
    await expect(page.getByText(/No existing file report found/i)).toBeVisible();
  });

  test('renders Permission Explorer, APK Comparison, and mobile viewport without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/scan/application/permissions', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Android Permission Intelligence Explorer' }),
    ).toBeVisible();

    const overflowPermissions = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowPermissions).toBe(false);

    await page.goto('/scan/application/compare', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'APK Static Metadata Comparison' }),
    ).toBeVisible();

    const apk1 = buildSyntheticApkBytes({
      packageName: 'com.example.compare',
      versionName: '1.0',
      versionCode: 1,
      permissions: ['android.permission.INTERNET'],
    });
    const apk2 = buildSyntheticApkBytes({
      packageName: 'com.example.compare',
      versionName: '1.1',
      versionCode: 2,
      permissions: ['android.permission.INTERNET', 'android.permission.READ_SMS'],
    });

    await page.locator('#compare-apk-a').setInputFiles({
      name: 'v1.apk',
      mimeType: 'application/vnd.android.package-archive',
      buffer: Buffer.from(apk1),
    });
    await expect(page.getByText('v1.apk')).toBeVisible();
    await page.locator('#compare-apk-b').setInputFiles({
      name: 'v2.apk',
      mimeType: 'application/vnd.android.package-archive',
      buffer: Buffer.from(apk2),
    });
    await expect(page.getByText('v2.apk')).toBeVisible();

    const inspectBtns = page.getByRole('button', { name: 'Start Local Inspection' });
    await inspectBtns.nth(0).click();
    await inspectBtns.nth(1).click();

    await expect(page.getByText('Static Metadata Differences')).toBeVisible();
    await expect(page.getByText('+ android.permission.READ_SMS')).toBeVisible();

    const overflowCompare = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowCompare).toBe(false);
  });
});
