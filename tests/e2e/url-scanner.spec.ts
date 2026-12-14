import { expect, test } from '@playwright/test';

test.describe('Phase 03 URL Security Scanner E2E', () => {
  test('runs local URL analysis, renders interactive URL anatomy, requests consent, applies mocked reputation, updates dashboard, and clears cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/scan/url', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'URL Security Scanner' })).toBeVisible();

    // 1. Enter fictional test URL and run local scan
    const urlInput = page.getByLabel('Enter a suspicious URL to inspect');
    await urlInput.fill('http://sbi-verify-portal.example/login?tab=1');
    await page.getByRole('button', { name: /analyze url/i }).click();

    // 2. Local analysis + interactive URL anatomy appear (inert text, no clickable links to target)
    await expect(
      page.getByText('Interactive URL Anatomy (Inert Defanged Inspection)'),
    ).toBeVisible();
    await expect(page.getByText('Brand Impersonation Heuristics')).toBeVisible();
    await expect(page.getByText('Unicode & Homograph Inspection')).toBeVisible();

    // Verify no <a> points to the submitted suspicious URL
    const maliciousLinks = await page
      .locator('a[href*="sbi-verify-portal.example"]')
      .count();
    expect(maliciousLinks).toBe(0);

    // Inspect a URL anatomy segment via click/focus
    await page.getByRole('button', { name: /registrable domain/i }).click();
    await expect(
      page.getByText(/actual registered organization\/domain authority/i),
    ).toBeVisible();

    // 3. Mock POST /api/reputation and approve consent
    await page.route('**/api/reputation', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            assessmentStatus: 'complete',
            coverageLabel: 'Full external reputation coverage (selected providers completed)',
            providers: [
              {
                providerId: 'google-safe-browsing',
                providerName: 'Google Safe Browsing (v5 Hash-Prefix)',
                status: 'listed',
                threatCategories: ['Phishing / Social Engineering'],
                checkedAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 300_000).toISOString(),
                scope: 'hash-prefix',
                limitations: ['Mocked provider response for E2E verification.'],
                attribution: 'Google Safe Browsing (mocked)',
                statusDetail: 'Matched mocked Social Engineering list.',
              },
              {
                providerId: 'urlhaus',
                providerName: 'abuse.ch URLhaus',
                status: 'no-match',
                threatCategories: [],
                checkedAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 300_000).toISOString(),
                scope: 'url',
                limitations: ['No match does not confirm safety.'],
                attribution: 'abuse.ch URLhaus (mocked)',
                statusDetail: 'No matching malware URL record found.',
              },
            ],
            distinctThreatCategories: ['Phishing / Social Engineering'],
            hasListedThreat: true,
            checkedAt: new Date().toISOString(),
            limitations: ['External reputation results reflect lookup-time records only.'],
          },
        }),
      });
    });

    await page.getByRole('button', { name: /check external reputation/i }).click();
    await expect(
      page.getByText('Optional External Threat Intelligence Consent'),
    ).toBeVisible();

    await page.getByRole('button', { name: /approve & check reputation/i }).click();

    // 4. Provider findings appear & risk updates
    await expect(page.getByText('Provider-Specific Reputation Results')).toBeVisible();
    await expect(page.getByText('Threat Listed')).toBeVisible();
    await expect(page.getByText('No Match Returned')).toBeVisible();

    // 5. Navigate via sidebar to Dashboard and verify genuine session metrics updated
    await page.getByRole('link', { name: 'Overview' }).click();
    await page.waitForURL('**/dashboard');
    await expect(
      page.getByRole('region', { name: 'Completed Scans' }).getByText('1', { exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: 'Recent Detected Indicators' })
        .getByText('Verified threat listing (Phishing / Social Engineering)'),
    ).toBeVisible();

    // 6. Return to URL scanner via sidebar and clear report
    await page.getByRole('link', { name: 'URL Security' }).click();
    await page.waitForURL('**/scan/url');
    await page.getByRole('button', { name: /clear assessment/i }).click();
    await expect(page.getByText('Zero-Fetch URL Security Inspection')).toBeVisible();

    // 7. Mobile viewport overflow check
    for (const vp of [
      { width: 390, height: 844 },
      { width: 360, height: 780 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow on /scan/url at ${vp.width}x${vp.height}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
