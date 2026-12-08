import { expect, test } from '@playwright/test';

const ROUTES = [
  '/dashboard',
  '/scan',
  '/scan/phishing',
  '/scan/url',
  '/scan/digital-arrest',
  '/scan/application',
  '/intelligence',
  '/analytics',
  '/awareness',
  '/history',
  '/assistant',
  '/emergency',
  '/settings',
];

test.describe('CyberSentinel Phase 02 E2E & Responsive Checks', () => {
  test('dashboard starts in live empty session, runs real scan, updates metrics, and renders full report', async ({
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
    await page.goto('/dashboard', { waitUntil: 'networkidle' });

    await expect(
      page.getByRole('heading', { name: 'Cyber Security Operations Center' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Live Attack Telemetry Feed' }),
    ).toBeVisible();

    // Verify all desktop sidebar icon links have accessible names
    const navLinks = page.locator('aside[aria-label="Primary workspace navigation"] a');
    const count = await navLinks.count();
    expect(count).toBeGreaterThanOrEqual(13);
    for (let i = 0; i < count; i++) {
      const label = await navLinks.nth(i).getAttribute('aria-label');
      expect(label?.trim().length).toBeGreaterThan(0);
    }

    // Submit real suspicious sample input on dashboard
    await page.getByRole('button', { name: /\+ sample input/i }).click();
    await page.getByRole('button', { name: /scan threat/i }).click();

    await expect(page.getByRole('link', { name: /full analysis report/i })).toBeVisible();
    await expect(page.getByText('Recent Session Indicators')).toBeVisible();

    // Navigate to full report on /scan
    await page.getByRole('link', { name: /full analysis report/i }).click();
    await page.waitForURL('**/scan');
    await expect(page.getByText('Threat Risk Assessment')).toBeVisible();
    await expect(page.getByText('Detected Indicators & Evidence')).toBeVisible();
    await expect(page.getByText('Safety Recommendations')).toBeVisible();

    // Clear assessment
    await page.getByRole('button', { name: /clear assessment/i }).click();
    await expect(page.getByText('Safety & Phase 02 Analysis Notes')).toBeVisible();

    // Verify Sample Data toggle on dashboard
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await page
      .getByRole('button', { name: /toggle between live session data and illustrative sample data/i })
      .click();
    await expect(page.getByText('Illustrative geographic telemetry (simulated)')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('no horizontal overflow across required desktop, tablet, and mobile viewports', async ({
    page,
  }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1440, height: 929 },
      { width: 1280, height: 800 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 780 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow detected at ${vp.width}x${vp.height}`).toBe(false);
    }
  });

  test('all workspace navigation routes render cleanly', async ({ page }) => {
    for (const route of ROUTES) {
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Unexpected status for ${route}`).toBeLessThan(400);
      await expect(page.locator('h1').first()).toBeVisible();
    }
  });
});
