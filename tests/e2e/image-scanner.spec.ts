import { expect, test } from '@playwright/test';

/**
 * Phase 08 E2E: Screenshot (image) scanner workspace.
 * OCR itself requires a real browser worker and is verified manually /
 * in unit tests; here we verify navigation, workspace rendering, controls,
 * and privacy messaging. Synthetic screenshot fixtures only.
 */
test.describe('Visual Threat Scanner', () => {
  test('renders the screenshot workspace with local-only messaging', async ({ page }) => {
    await page.goto('/scan/image');
    await expect(
      page.getByRole('heading', { name: 'Visual Threat Scanner' }),
    ).toBeVisible();
    await expect(page.getByText('Browser-local OCR')).toBeVisible();
    await expect(page.getByRole('button', { name: /Select Image|drag and drop/i }).first()).toBeVisible();
    // Badge text is unique ("Images never uploaded"); the dropzone helper also
    // says "never uploaded", so scope the locator to avoid strict-mode matches.
    await expect(page.getByText(/Images never uploaded/)).toBeVisible();
  });

  test('exposes OCR language and channel controls', async ({ page }) => {
    await page.goto('/scan/image');
    await expect(page.getByRole('button', { name: /English/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Hindi/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Kannada/ })).toBeVisible();
    await expect(page.getByLabel(/Message channel/i)).toBeVisible();
  });

  test('analyse button is disabled until an image is selected', async ({ page }) => {
    await page.goto('/scan/image');
    await expect(page.getByRole('button', { name: /Analyse Image/ })).toBeDisabled();
  });

  test('rejects a non-image file with a clear message', async ({ page }) => {
    await page.goto('/scan/image');
    const input = page.locator('input[type="file"][aria-label="Choose image files"]');
    await input.setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image'),
    });
    await expect(page.getByRole('alert').first()).toBeVisible();
  });
});
