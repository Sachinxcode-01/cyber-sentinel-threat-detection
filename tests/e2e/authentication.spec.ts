import { expect, test } from '@playwright/test';

test.describe('Authentication Pages & Responsive Accessibility', () => {
  test('renders /login with accessible controls, password toggle, validation, and Google OAuth button', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with github/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /forgot password/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /create account/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /continue as guest/i })).toBeVisible();

    const passwordInput = page.locator('#login-password');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page.getByText('Enter your email address.')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('renders /register with passphrase strength meter and validation', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/register', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await page.locator('#register-password').fill('correct horse battery staple');
    await expect(page.getByText('Very strong', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText(/enter your full name/i)).toBeVisible();
  });

  test('renders /verify-email and safe /auth-error mapping without reflecting spoofed text', async ({
    page,
  }) => {
    await page.goto('/verify-email?email=analyst%40example.com', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
    await expect(page.getByText('an***@example.com')).toBeVisible();

    await page.goto('/auth-error?code=spoofed_attacker_message', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Authentication could not be completed' }),
    ).toBeVisible();
    await expect(page.getByText('spoofed_attacker_message')).not.toBeVisible();
  });

  test('auth pages have zero horizontal overflow across desktop and mobile viewports', async ({
    page,
  }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1440, height: 929 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 780 },
    ];

    for (const route of ['/login', '/register', '/forgot-password']) {
      for (const vp of viewports) {
        await page.setViewportSize(vp);
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);
      }
    }
  });
});
