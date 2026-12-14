import { expect, test } from '@playwright/test';

test.describe('Global Floating CyberSentinel AI Assistant E2E', () => {
  test('is accessible across pages, draggable within viewport, resizable, dockable, and persists across navigation & refresh', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Accessible on Landing page
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const essentialBtn = page.getByRole('button', { name: 'Essential Only' });
    if (await essentialBtn.isVisible().catch(() => false)) {
      await essentialBtn.click();
    }

    const launcher = page.getByTestId('floating-assistant-launcher');
    await expect(launcher).toBeVisible();

    // 2. Navigate to Dashboard and verify launcher is draggable without accidentally opening
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(launcher).toBeVisible();

    const startBox = await launcher.boundingBox();
    expect(startBox).not.toBeNull();

    await page.mouse.move(startBox!.x + startBox!.width / 2, startBox!.y + startBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(startBox!.x - 180, startBox!.y - 160, { steps: 10 });
    await page.mouse.up();

    // Should still be bubble (did not accidentally open during drag)
    await expect(page.getByTestId('floating-assistant-window')).toHaveCount(0);

    const movedBox = await launcher.boundingBox();
    expect(movedBox).not.toBeNull();
    expect(movedBox!.x).toBeLessThan(startBox!.x);
    expect(movedBox!.y).toBeLessThan(startBox!.y);

    // 3. Click launcher to open window
    await launcher.click();
    const chatWindow = page.getByTestId('floating-assistant-window');
    await expect(chatWindow).toBeVisible();

    // 4. Drag window by header and clamp within viewport (never disappears off-screen)
    const header = chatWindow.locator('header').first();
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();

    await page.mouse.move(headerBox!.x + 100, headerBox!.y + 16);
    await page.mouse.down();
    await page.mouse.move(420, 120, { steps: 10 });
    await page.mouse.up();

    await expect(chatWindow).toBeVisible();
    const winBoxAfterDrag = await chatWindow.boundingBox();
    expect(winBoxAfterDrag).not.toBeNull();
    expect(winBoxAfterDrag!.x).toBeGreaterThanOrEqual(0);
    expect(winBoxAfterDrag!.y).toBeGreaterThanOrEqual(0);
    expect(Math.abs(winBoxAfterDrag!.x - headerBox!.x)).toBeGreaterThan(40);

    // 5. Resize window via bottom-right handle
    const seHandle = chatWindow.locator('[data-resize-handle="se"]');
    const seBox = await seHandle.boundingBox();
    expect(seBox).not.toBeNull();

    await page.mouse.move(seBox!.x + 4, seBox!.y + 4);
    await page.mouse.down();
    await page.mouse.move(seBox!.x + 60, seBox!.y - 50, { steps: 8 });
    await page.mouse.up();

    const winBoxAfterResize = await chatWindow.boundingBox();
    expect(winBoxAfterResize).not.toBeNull();
    expect(Math.round(winBoxAfterResize!.width)).toBeGreaterThan(
      Math.round(winBoxAfterDrag!.width),
    );

    // 6. Send a message & verify streaming response + tool card, then navigate via SPA Link across routes
    const composer = chatWindow.getByLabel('Ask CyberSentinel AI');
    await composer.fill('Check this phishing SMS with OTP and https://kyc-bank.example/login');
    await chatWindow.getByRole('button', { name: 'Send message' }).click();

    await expect(chatWindow.getByText(/CyberSentinel Local Assessment/i)).toBeVisible({
      timeout: 15000,
    });

    // Preserve unsent draft and minimize to bubble, navigate to URL Scanner via sidebar link, and reopen
    await composer.fill('Draft preserved across routes');
    await chatWindow.getByRole('button', { name: 'Minimize assistant' }).click();
    await expect(launcher).toBeVisible();

    await page
      .locator('aside[aria-label="Primary workspace navigation"] a[href="/scan/url"]')
      .click();
    await page.waitForURL('**/scan/url');

    await launcher.click();
    const windowOnScanner = page.getByTestId('floating-assistant-window');
    await expect(windowOnScanner).toBeVisible();
    await expect(windowOnScanner.getByText(/Check this phishing SMS/i)).toBeVisible();
    await expect(windowOnScanner.getByLabel('Ask CyberSentinel AI')).toHaveValue(
      'Draft preserved across routes',
    );

    // Verify layout preferences survive full refresh
    const savedWidth = Math.round(winBoxAfterResize!.width);
    await page.reload({ waitUntil: 'domcontentloaded' });
    const windowAfterReload = page.getByTestId('floating-assistant-window');
    await expect(windowAfterReload).toBeVisible();
    const reloadBox = await windowAfterReload.boundingBox();
    expect(Math.abs(Math.round(reloadBox!.width) - savedWidth)).toBeLessThanOrEqual(4);

    // 7. Dock Left and Dock Right
    await windowAfterReload
      .getByRole('button', { name: 'Dock position and layout options' })
      .click();
    await page.getByRole('menuitem', { name: /Dock to Left Edge/i }).click();
    const dockedPanel = page.getByTestId('docked-assistant-panel');
    await expect(dockedPanel).toBeVisible();
    await expect(dockedPanel).toHaveAttribute('aria-label', /left/i);

    await dockedPanel
      .getByRole('button', { name: 'Dock position and layout options' })
      .click();
    await page.getByRole('menuitem', { name: /Dock to Right Edge/i }).click();
    await expect(dockedPanel).toHaveAttribute('aria-label', /right/i);

    // 8. Full-screen mode preserves conversation
    await dockedPanel.getByRole('button', { name: /Expand to full-screen workspace/i }).click();
    const fsWorkspace = page.getByTestId('fullscreen-assistant-workspace');
    await expect(fsWorkspace).toBeVisible();

    // Exit full-screen back to floating window, then reset layout cleanly
    await fsWorkspace.getByRole('button', { name: /Exit Full Screen/i }).click();
    const restoredWindow = page.getByTestId('floating-assistant-window');
    await expect(restoredWindow).toBeVisible();
    await restoredWindow.getByRole('button', { name: 'Reset position' }).click();
    const resetBox = await restoredWindow.boundingBox();
    expect(Math.round(resetBox!.width)).toBe(420);
    expect(Math.round(resetBox!.height)).toBe(600);

    // 9. Hidden on auth pages (/login)
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('floating-assistant-launcher')).toHaveCount(0);
    await expect(page.getByTestId('floating-assistant-window')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('supports mobile bottom-sheet, touch launcher above emergency CTA, and full-screen mobile view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

    const essentialBtn = page.getByRole('button', { name: 'Essential Only' });
    if (await essentialBtn.isVisible().catch(() => false)) {
      await essentialBtn.click();
    }

    const launcher = page.getByTestId('floating-assistant-launcher');
    await expect(launcher).toBeVisible();

    // Launcher must not overlap StickyMobileCta (1930 Help)
    const launcherBox = await launcher.boundingBox();
    const emergencyCta = page.getByRole('link', { name: '1930 Help' });
    await expect(emergencyCta).toBeVisible();
    const ctaBox = await emergencyCta.boundingBox();
    expect(launcherBox!.y + launcherBox!.height).toBeLessThanOrEqual(ctaBox!.y + 4);

    // Open mobile bottom-sheet
    await launcher.click();
    const mobileSheet = page.getByTestId('mobile-assistant-sheet');
    await expect(mobileSheet).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    // Expand full screen and minimize back to bubble
    await mobileSheet.getByRole('button', { name: 'Expand to full screen' }).click();
    await mobileSheet.getByRole('button', { name: 'Minimize assistant' }).click();
    await expect(launcher).toBeVisible();
  });
});
