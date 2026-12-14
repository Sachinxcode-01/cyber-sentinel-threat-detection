// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { ASSISTANT_LAYOUT_STORAGE_KEY } from '@/features/ai-assistant/config/assistant-layout.config';
import { useAssistantConversationStore } from '@/features/ai-assistant/stores/assistant-conversation.store';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import { validateAssistantLayoutPreferences } from '@/features/ai-assistant/utils/layout-validation';
import { resolveAssistantPageContext } from '@/features/ai-assistant/utils/page-context';
import {
  clampPositionToViewport,
  clampWindowSize,
  computeResizedRect,
  detectMagneticDockZone,
  snapPositionToNearestEdge,
} from '@/features/ai-assistant/utils/viewport-constraints';
import { useComplianceStore } from '@/stores/compliance-store';

describe('Floating AI Assistant utilities and stores', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAssistantLayoutStore.getState().resetLayout({ width: 1440, height: 900 });
    useAssistantConversationStore.getState().syncAccount(null);
    useAssistantConversationStore.getState().clearAllConversations();
  });

  it('clamps launcher and window positions strictly within viewport bounds', () => {
    const vp = { width: 1280, height: 800 };
    const size = { width: 420, height: 600 };

    const tooNegative = clampPositionToViewport({ x: -200, y: -150 }, size, vp);
    expect(tooNegative).toEqual({ x: 16, y: 16 });

    const tooFar = clampPositionToViewport({ x: 5000, y: 5000 }, size, vp);
    expect(tooFar).toEqual({ x: 1280 - 420 - 16, y: 800 - 600 - 16 });
  });

  it('enforces minimum and maximum window size and computes bounded corner resizing', () => {
    const vp = { width: 1440, height: 900 };
    expect(clampWindowSize({ width: 120, height: 150 }, vp)).toEqual({ width: 320, height: 400 });

    const resized = computeResizedRect({
      direction: 'se',
      startRect: { x: 400, y: 200, width: 420, height: 600 },
      deltaX: 120,
      deltaY: 60,
      viewport: vp,
    });
    expect(resized.size).toEqual({ width: 540, height: 660 });

    const shrunk = computeResizedRect({
      direction: 'nw',
      startRect: { x: 400, y: 200, width: 420, height: 600 },
      deltaX: 300,
      deltaY: 300,
      viewport: vp,
    });
    expect(shrunk.size.width).toBeGreaterThanOrEqual(320);
    expect(shrunk.size.height).toBeGreaterThanOrEqual(400);
  });

  it('detects edge snapping and magnetic docking zones on left and right edges', () => {
    const vp = { width: 1440, height: 900 };
    const size = { width: 420, height: 600 };

    const leftSnap = snapPositionToNearestEdge({ x: 24, y: 120 }, size, vp);
    expect(leftSnap.snappedEdge).toBe('left');
    expect(leftSnap.position.x).toBe(16);

    const rightZone = detectMagneticDockZone({ x: 1440 - 420 - 20, y: 100 }, size, vp);
    expect(rightZone).toBe('right');
  });

  it('strips unknown/sensitive keys during layout preference validation', () => {
    const validated = validateAssistantLayoutPreferences({
      displayMode: 'docked',
      dockSide: 'left',
      windowSize: { width: 480, height: 620 },
      messages: [{ role: 'user', content: 'SECRET_TOKEN' }],
      accessToken: 'should-be-stripped',
    });

    expect(validated.displayMode).toBe('docked');
    expect(validated.dockSide).toBe('left');
    expect(validated.windowSize).toEqual({ width: 480, height: 620 });
    expect('messages' in validated).toBe(false);
    expect('accessToken' in validated).toBe(false);

    useAssistantLayoutStore.getState().dockTo('left');
    const rawSaved = window.localStorage.getItem(ASSISTANT_LAYOUT_STORAGE_KEY);
    expect(rawSaved).toBeTruthy();
    expect(rawSaved).not.toContain('SECRET_TOKEN');
  });

  it('resolves controlled page-aware context across CyberSentinel routes', () => {
    expect(resolveAssistantPageContext('/').pageTitle).toContain('Landing');
    expect(resolveAssistantPageContext('/scan/url').pageTitle).toContain('URL');
    expect(resolveAssistantPageContext('/scan/application').pageTitle).toContain('Application');
    expect(resolveAssistantPageContext('/emergency').pageTitle).toContain('Emergency');
    expect(resolveAssistantPageContext('/history').pageTitle).toContain('History');
  });

  it('isolates conversations per account and blocks saved-reports context when signed out', () => {
    useComplianceStore.getState().acceptAllCookies();
    const store = useAssistantConversationStore.getState();

    store.syncAccount('user-alpha');
    expect(useAssistantConversationStore.getState().accountKey).toBe('user:user-alpha');

    store.setContextScope('saved-reports');
    expect(useAssistantConversationStore.getState().contextScope).toBe('saved-reports');

    store.setDraftInput('Alpha private question');
    store.syncAccount('user-beta');
    expect(useAssistantConversationStore.getState().accountKey).toBe('user:user-beta');
    expect(useAssistantConversationStore.getState().draftInput).toBe('');

    store.syncAccount(null);
    expect(useAssistantConversationStore.getState().isAuthenticated).toBe(false);
    store.setContextScope('saved-reports');
    expect(useAssistantConversationStore.getState().contextScope).toBe('current-page');
    expect(useAssistantConversationStore.getState().errorMsg).toContain('Sign in');
  });
});
