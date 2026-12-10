import { expect, test } from '@playwright/test';

/**
 * Phase 08 E2E: QR Security Inspector.
 * Camera tests use controlled denial/insecure states (no real hardware in CI);
 * image decode is verified at unit level. Synthetic fixtures only — no real
 * payments are initiated.
 */
test.describe('QR Security Inspector', () => {
  test('renders the inspector with inert-payload messaging', async ({ page }) => {
    await page.goto('/scan/qr');
    await expect(page.getByRole('heading', { name: 'QR Security Inspector' })).toBeVisible();
    await expect(page.getByText(/Payloads stay inert/i)).toBeVisible();
    await expect(page.getByRole('tab', { name: /QR Image/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Live Camera/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Manual Content/ })).toBeVisible();
  });

  test('manual content analysis classifies a UPI payload without launching anything', async ({
    page,
  }) => {
    await page.goto('/scan/qr');
    await page.getByRole('tab', { name: /Manual Content/ }).click();
    await page.getByLabel(/Decoded QR content/i).fill(
      'upi://pay?pa=merchant@okaxis&pn=Example%20Store&am=499&cu=INR&tn=Order%20payment',
    );
    await page.getByRole('button', { name: /Inspect content/ }).click();
    await expect(page.getByText(/UPI Payment Instruction/)).toBeVisible();
    await expect(page.getByText(/NOT independently verified|unverified/i).first()).toBeVisible();
    await expect(page.getByText(/has not initiated a payment|has not performed any action/i).first()).toBeVisible();
  });

  test('manual content flags dangerous schemes', async ({ page }) => {
    await page.goto('/scan/qr');
    await page.getByRole('tab', { name: /Manual Content/ }).click();
    await page.getByLabel(/Decoded QR content/i).fill('javascript:alert(1)');
    await page.getByRole('button', { name: /Inspect content/ }).click();
    await expect(page.getByText(/Dangerous QR scheme/i)).toBeVisible();
  });

  test('camera mode does not request permission until Start Camera is pressed', async ({
    page,
  }) => {
    await page.goto('/scan/qr');
    await page.getByRole('tab', { name: /Live Camera/ }).click();
    await expect(page.getByRole('button', { name: /Start Camera/ })).toBeVisible();
    await expect(page.getByText(/Video only/i)).toBeVisible();
  });

  test('website payload shows defanged destination, never a clickable link to it', async ({
    page,
  }) => {
    await page.goto('/scan/qr');
    await page.getByRole('tab', { name: /Manual Content/ }).click();
    await page.getByLabel(/Decoded QR content/i).fill('https://sbi-kyc-verify.example/login');
    await page.getByRole('button', { name: /Inspect content/ }).click();
    await expect(page.getByText(/hxxps:\/\//)).toBeVisible();
    const destination = page.locator('a[href*="sbi-kyc-verify.example"]');
    await expect(destination).toHaveCount(0);
  });
});
