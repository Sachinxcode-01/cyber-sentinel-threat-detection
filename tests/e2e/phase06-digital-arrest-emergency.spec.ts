import { expect, test } from '@playwright/test';

test.describe('Phase 06 Digital Arrest & Emergency Response E2E Workflows', () => {
  test('navigates Dashboard -> Digital Arrest -> Transcript/Questionnaire -> Timeline -> Safety Actions -> Emergency Help', async ({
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

    // Navigate from Dashboard sidebar to Digital Arrest Detection
    await page
      .locator('aside[aria-label="Primary workspace navigation"] a[href="/scan/digital-arrest"]')
      .click();
    await page.waitForURL('**/scan/digital-arrest');
    await expect(page.getByRole('heading', { name: 'Digital Arrest Scam Analyzer' })).toBeVisible();

    // Load synthetic CBI/TRAI video-call extortion example and scan
    await page.getByRole('button', { name: /CBI \/ TRAI Video-Call Extortion/i }).click();
    await page.getByRole('button', { name: /Analyze Digital Arrest Risk/i }).click();

    await expect(page.getByText('Digital Arrest Risk Score')).toBeVisible();
    await expect(page.getByText('Incident Escalation Timeline')).toBeVisible();
    await expect(page.getByText('Claimed Authority & Context Inspection')).toBeVisible();
    await expect(page.getByRole('button', { name: /Export JSON/i })).toBeVisible();

    // Follow Emergency Help action from report -> /emergency
    await page.getByRole('link', { name: /Open Emergency Action Plan/i }).click();
    await page.waitForURL('**/emergency**');
    await expect(
      page.getByRole('heading', { name: 'Emergency Cyber Fraud Response' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Call 1930/i })).toHaveAttribute(
      'href',
      'tel:1930',
    );
    await expect(page.getByRole('link', { name: /Open cybercrime\.gov\.in/i })).toHaveAttribute(
      'href',
      'https://cybercrime.gov.in/',
    );

    expect(errors).toEqual([]);
  });

  test('supports Guided Questionnaire mode with unknown answers and mobile/tablet responsive layouts', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/scan/digital-arrest', { waitUntil: 'load' });

    const questionnaireBtn = page.getByRole('button', { name: /Guided Questionnaire/i }).first();
    await expect(async () => {
      await questionnaireBtn.click();
      await expect(questionnaireBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 1500 });
    }).toPass({ timeout: 15000 });
    const yesButtons = page.getByRole('button', { name: /^Yes$/i });
    const unknownButtons = page.getByRole('button', { name: /Not sure \/ Unknown/i });
    await yesButtons.first().click();
    await unknownButtons.nth(4).click();
    await page.getByRole('button', { name: /Analyze Digital Arrest Risk/i }).click();

    await expect(
      page.getByText(/Precautionary Guidance for Unknown Questionnaire Responses/i),
    ).toBeVisible();

    const overflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowMobile).toBe(false);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/emergency', { waitUntil: 'domcontentloaded' });
    const overflowTablet = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowTablet).toBe(false);
  });
});
