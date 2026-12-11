import { expect, test } from '@playwright/test';

const PROTECTED_PATHS = [
  '/profile',
  '/history',
  '/personal-analytics',
  '/collections',
  '/settings',
  '/settings/account',
  '/settings/security',
  '/settings/privacy',
  '/settings/preferences',
];

test.describe('Protected Navigation & Guest Scanning Access', () => {
  test('guest retains full access to public dashboard and threat scanner without login', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/dashboard', { waitUntil: 'networkidle' });

    await expect(
      page.getByRole('heading', { name: 'Cyber Security Operations Center' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create Account' })).toBeVisible();

    await page.goto('/scan', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('unauthenticated access to protected routes redirects to /login with validated next param', async ({
    page,
  }) => {
    test.setTimeout(120000);
    for (const path of PROTECTED_PATHS) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      const currentUrl = new URL(page.url());
      expect(currentUrl.pathname).toBe('/login');
      expect(currentUrl.searchParams.get('next')).toBe(path);
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    }
  });
});
