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

test.describe('CyberSentinel Phase 01 Smoke & Responsive Checks', () => {
  test('dashboard loads without console errors and renders core sections', async ({ page }) => {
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
      page.getByPlaceholder('Paste a suspicious message, URL or application link...'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /scan threat/i })).toBeVisible();

    // Verify all desktop sidebar icon links have accessible names
    const navLinks = page.locator('aside[aria-label="Primary workspace navigation"] a');
    const count = await navLinks.count();
    expect(count).toBeGreaterThanOrEqual(13);
    for (let i = 0; i < count; i++) {
      const label = await navLinks.nth(i).getAttribute('aria-label');
      expect(label?.trim().length).toBeGreaterThan(0);
    }

    // Verify scanner input validation & honest Phase 01 notice
    await page.getByRole('button', { name: /\+ sample input/i }).click();
    await page.getByRole('button', { name: /scan threat/i }).click();
    await expect(page.getByRole('status')).toContainText('Engine Pending Phase 02');

    // Verify empty-state toggle
    await page
      .getByRole('button', { name: /toggle between illustrative sample data and empty state/i })
      .click();
    await expect(page.getByText('No live attack telemetry connected')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('no horizontal overflow across required desktop, tablet, and mobile viewports', async ({
    page,
  }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1600, height: 900 },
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
