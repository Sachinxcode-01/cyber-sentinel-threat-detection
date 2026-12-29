import { expect, test } from '@playwright/test';

test.describe('Password Recovery Workflow', () => {
  test('displays enumeration-resistant recovery form and safely blocks unauthenticated reset page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/forgot-password', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();

    await page.locator('#forgot-email').fill('analyst@example.com');
    await page.getByRole('button', { name: /send reset link/i }).click();

    await expect(
      page.getByText(/if an account exists for this email address/i),
    ).toBeVisible({ timeout: 10000 });

    // Visiting /reset-password without a verified recovery session must show expired/invalid state.
    await page.goto('/reset-password', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Recovery link expired or invalid' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /request new reset link/i })).toBeVisible();
  });
});
