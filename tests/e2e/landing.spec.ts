import { expect, test } from '@playwright/test';

const REQUIRED_VIEWPORTS = [
  { width: 1920, height: 1080 },
  { width: 1600, height: 900 },
  { width: 1440, height: 929 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 430, height: 932 },
  { width: 390, height: 844 },
  { width: 360, height: 780 },
];

test.describe('Phase 06.2 Landing Page E2E, Accessibility, Security & Responsive Checks', () => {
  test('renders landing page, runs real local demo scan without outbound link navigation, and navigates FAQ and tabs', async ({
    page,
  }) => {
    test.setTimeout(120000);
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1440, height: 929 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // Hero & primary CTAs
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Detect Threats\.\s*Prevent Scams\.\s*Stay Secure\./i,
      }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Start Security Scan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore Dashboard' })).toBeVisible();

    // Interactive Demo runs real detection engine cleanly
    const demoSection = page.locator('#interactive-demo');
    await demoSection.scrollIntoViewIfNeeded();
    await demoSection.getByRole('button', { name: /Run Local Analysis/i }).click();

    const demoOutput = page.getByRole('region', {
      name: 'Interactive demonstration assessment output',
    });
    await expect(demoOutput.getByText(/Detected Warning Indicators/i)).toBeVisible();
    expect(await demoOutput.locator('a[href*="paypa1-verify.example"]').count()).toBe(0);

    // Risk Score Explainer interactive band switching (inside consolidated Architecture & Analytics tabs)
    const techSection = page.locator('#technology-stack');
    await techSection.scrollIntoViewIfNeeded();
    await techSection.getByRole('tab', { name: 'Risk Scoring Scale' }).click();
    const riskSection = page.locator('#risk-explainer');
    await expect(riskSection).toBeVisible();
    await riskSection.getByRole('tab', { name: /Critical risk/i }).click();
    await expect(riskSection.getByText(/Illustrative Example \(80–100\)/i)).toBeVisible();

    // Threat Category Explorer tab switching
    const categorySection = page.locator('#threat-categories');
    const digitalArrestTab = categorySection.getByRole('tab', { name: 'Digital Arrest' });
    await digitalArrestTab.scrollIntoViewIfNeeded();
    await digitalArrestTab.click();
    await expect(
      categorySection.getByRole('link', { name: 'Launch Digital Arrest Scanner' }),
    ).toBeVisible();

    // FAQ category switch, search, and accordion expansion
    const faqSection = page.locator('#faq');
    await faqSection.scrollIntoViewIfNeeded();
    await faqSection.getByRole('tab', { name: 'Privacy' }).click();
    const faqBtn = faqSection.getByRole('button', {
      name: /Does CyberSentinel open suspicious links\?/i,
    });
    await faqBtn.click();
    await expect(faqBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(faqSection.getByText(/automatically defanged/i)).toBeVisible();

    // Emergency assistance & Footer links exist
    await expect(page.locator('#emergency').getByRole('link', { name: /Call India Helpline 1930/i })).toBeVisible();
    await expect(page.locator('footer').getByRole('link', { name: 'Privacy Policy' })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('supports mobile drawer with Escape close and reduced-motion accessibility', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Detect Threats\.\s*Prevent Scams\.\s*Stay Secure\./i,
      }),
    ).toBeVisible();

    await expect(async () => {
      await page.getByRole('button', { name: /Open navigation menu/i }).click();
      await expect(page.getByRole('dialog', { name: 'Mobile landing navigation' })).toBeVisible({
        timeout: 1500,
      });
    }).toPass({ timeout: 15000 });
    const dialog = page.getByRole('dialog', { name: 'Mobile landing navigation' });

    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  });

  test('zero horizontal overflow across all required desktop, tablet, and mobile viewports', async ({
    page,
  }) => {
    test.setTimeout(120000);
    for (const vp of REQUIRED_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto('/', { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow detected on / at ${vp.width}x${vp.height}`).toBe(
        false,
      );
    }
  });
});
