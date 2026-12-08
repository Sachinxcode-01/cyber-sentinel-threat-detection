import { expect, test } from '@playwright/test';

test.describe('Phase 03 Threat Intelligence Dashboard E2E', () => {
  test('renders honest provider status cards, session telemetry, policy notes, and fits mobile viewports', async ({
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
    await page.goto('/intelligence', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Threat Intelligence' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Google Safe Browsing (v5 Hash-Prefix)' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'abuse.ch URLhaus' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Local URL & Heuristic Detection Engine' }),
    ).toBeVisible();
    await expect(page.getByText('Geographic Telemetry Policy')).toBeVisible();
    await expect(page.getByText('Intelligence Scope & Limitations')).toBeVisible();

    for (const vp of [
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 780 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow on /intelligence at ${vp.width}x${vp.height}`).toBe(
        false,
      );
    }

    expect(errors).toEqual([]);
  });
});
