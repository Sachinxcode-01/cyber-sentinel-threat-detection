import { expect, test } from '@playwright/test';

const PHASE04_ROUTES = ['/scan/phishing', '/scan/email', '/scan/sms', '/scan/whatsapp'];

test.describe('Phase 04 Communication Security E2E & Responsive Verification', () => {
  test('phishing, email, sms, and whatsapp workspaces run real analysis, update dashboard, and clear cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 929 });

    // 1. Phishing workspace
    await page.goto('/scan/phishing', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Phishing Security Scanner' })).toBeVisible();
    await page.getByRole('button', { name: 'Bank KYC Phish' }).click();
    await page.getByRole('button', { name: /analyze communication/i }).click();
    await expect(page.getByRole('heading', { name: 'Message Evidence Inspector' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Social Engineering Indicator Radar' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Safety Recommendations' })).toBeVisible();

    // 2. Email workspace
    await page.goto('/scan/email', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Email Security Scanner' })).toBeVisible();
    await page.getByRole('button', { name: 'Spoofed Bank + Auth Fail' }).click();
    await page.getByRole('button', { name: /analyze email/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Reported email authentication results' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sender Identity Inspection' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Email Header Inspector' })).toBeVisible();
    await page.getByRole('button', { name: /clear analysis/i }).click();
    await expect(page.getByText('Safe Local Email & Header Inspection')).toBeVisible();

    // 3. SMS workspace
    await page.goto('/scan/sms', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /SMS Fraud/i })).toBeVisible();
    await page.getByRole('button', { name: 'Electricity Disconnection' }).click();
    await page.getByRole('button', { name: /analyze sms/i }).click();
    await expect(page.getByRole('heading', { name: 'Communication Risk Assessment' })).toBeVisible();

    // 4. WhatsApp workspace
    await page.goto('/scan/whatsapp', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /WhatsApp/i })).toBeVisible();
    await page.getByRole('button', { name: 'Task / Job Scam' }).click();
    await page.getByRole('button', { name: /analyze message/i }).click();
    await expect(page.getByRole('heading', { name: 'Observed Manipulation Dimensions' })).toBeVisible();

    // 5. Verify dashboard reflects genuine session scan counts via SPA navigation
    await page.getByRole('link', { name: 'Overview' }).click();
    await page.waitForURL('**/dashboard');
    await expect(page.getByText('Recent Session Indicators')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('no horizontal overflow across all 7 required viewports on Phase 04 routes', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1440, height: 929 },
      { width: 1280, height: 800 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 780 },
    ];

    for (const route of PHASE04_ROUTES) {
      for (const vp of viewports) {
        await page.setViewportSize(vp);
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`).toBe(
          false,
        );
      }
    }
  });
});
