// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASSISTANT_LAYOUT_STORAGE_KEY,
  ASSISTANT_WINDOW_DEFAULTS,
} from '@/features/ai-assistant/config/assistant-layout.config';
import { useAssistantConversationStore } from '@/features/ai-assistant/stores/assistant-conversation.store';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import { validateAssistantLayoutPreferences } from '@/features/ai-assistant/utils/layout-validation';
import { resolveAssistantPageContext } from '@/features/ai-assistant/utils/page-context';
import {
  loadAssistantLayoutPreferences,
  saveAssistantLayoutPreferences,
} from '@/features/ai-assistant/utils/position-persistence';
import {
  clampPositionToViewport,
  clampWindowSize,
  computeResizedRect,
  detectMagneticDockZone,
  snapPositionToNearestEdge,
} from '@/features/ai-assistant/utils/viewport-constraints';
import { useComplianceStore } from '@/stores/compliance-store';

describe('Floating AI Assistant Layout, Constraints & Security', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useComplianceStore.getState().resetConsentPreferences();
    useAssistantConversationStore.getState().syncAccount(null);
    useAssistantConversationStore.getState().clearAllConversations();
    useAssistantLayoutStore.getState().resetLayout({ width: 1280, height: 800 });
  });

  it('clamps positions and dimensions strictly within viewport bounds', () => {
    const vp = { width: 1024, height: 768 };
    const clampedSize = clampWindowSize({ width: 200, height: 1200 }, vp);
    expect(clampedSize.width).toBeGreaterThanOrEqual(ASSISTANT_WINDOW_DEFAULTS.minSize.width);
    expect(clampedSize.height).toBeLessThanOrEqual(vp.height - 32);

    const clampedPos = clampPositionToViewport(
      { x: 9999, y: -500 },
      { width: 420, height: 600 },
      vp,
    );
    expect(clampedPos.x).toBe(vp.width - 420 - ASSISTANT_WINDOW_DEFAULTS.viewportPadding);
    expect(clampedPos.y).toBe(ASSISTANT_WINDOW_DEFAULTS.viewportPadding);
  });

  it('computes edge snapping, magnetic docking zones, and corner/edge resizing accurately', () => {
    const vp = { width: 1440, height: 900 };
    const snapLeft = snapPositionToNearestEdge(
      { x: 24, y: 200 },
      { width: 420, height: 600 },
      vp,
    );
    expect(snapLeft.snappedEdge).toBe('left');
    expect(snapLeft.position.x).toBe(ASSISTANT_WINDOW_DEFAULTS.viewportPadding);

    expect(detectMagneticDockZone({ x: 18, y: 100 }, { width: 420, height: 600 }, vp)).toBe('left');
    expect(
      detectMagneticDockZone({ x: vp.width - 420 - 18, y: 100 }, { width: 420, height: 600 }, vp),
    ).toBe('right');

    const resizedSE = computeResizedRect({
      direction: 'se',
      startRect: { x: 100, y: 100, width: 420, height: 600 },
      deltaX: 80,
      deltaY: -100,
      viewport: vp,
    });
    expect(resizedSE.size).toEqual({ width: 500, height: 500 });
    expect(resizedSE.position).toEqual({ x: 100, y: 100 });

    const resizedNW = computeResizedRect({
      direction: 'nw',
      startRect: { x: 200, y: 200, width: 420, height: 600 },
      deltaX: -40,
      deltaY: -50,
      viewport: vp,
    });
    expect(resizedNW.position).toEqual({ x: 160, y: 150 });
    expect(resizedNW.size).toEqual({ width: 460, height: 650 });
  });

  it('strips unknown or private keys when validating and persisting layout preferences', () => {
    const validated = validateAssistantLayoutPreferences({
      displayMode: 'docked',
      dockSide: 'left',
      windowSize: { width: 480, height: 620 },
      launcherPosition: { x: 80, y: 120 },
      secretToken: 'should-never-persist',
      conversations: [{ id: 'leak', messages: [] }],
    });

    expect(validated.displayMode).toBe('docked');
    expect(validated.dockSide).toBe('left');
    expect((validated as unknown as Record<string, unknown>).secretToken).toBeUndefined();
    expect((validated as unknown as Record<string, unknown>).conversations).toBeUndefined();

    saveAssistantLayoutPreferences(validated);
    const rawStored = window.localStorage.getItem(ASSISTANT_LAYOUT_STORAGE_KEY);
    expect(rawStored).not.toContain('should-never-persist');
    expect(loadAssistantLayoutPreferences()?.dockSide).toBe('left');
  });

  it('isolates conversations strictly by account and respects privacy preferences', async () => {
    useComplianceStore.getState().acceptAllCookies();
    const store = useAssistantConversationStore.getState();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            reply: 'Local guidance response',
            provider: 'local-guidance',
            model: 'deterministic-rules',
            fallbackUsed: false,
            toolCalls: [],
            citations: [],
            assessmentCards: [],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    store.syncAccount('user-a');
    await store.sendMessage('Check suspicious SMS from User A');
    expect(
      useAssistantConversationStore
        .getState()
        .conversations[0]?.messages.some((m) => m.content.includes('User A')),
    ).toBe(true);

    // Switching to User B clears User A's conversations and never leaks them
    store.syncAccount('user-b');
    const userBMessages = useAssistantConversationStore
      .getState()
      .conversations.flatMap((c) => c.messages);
    expect(userBMessages).toHaveLength(0);

    // Switching back to Guest clears personal context scopes
    store.syncAccount('user-a');
    useAssistantConversationStore.getState().setContextScope('saved-reports');
    expect(useAssistantConversationStore.getState().contextScope).toBe('saved-reports');

    store.syncAccount(null);
    expect(useAssistantConversationStore.getState().contextScope).toBe('current-page');
    vi.restoreAllMocks();
  });

  it('never persists temporary chat messages to localStorage', async () => {
    useComplianceStore.getState().acceptAllCookies();
    const store = useAssistantConversationStore.getState();
    store.syncAccount('user-temp');
    store.setTemporaryChat(true);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            reply: 'Ephemeral answer',
            provider: 'local-guidance',
            model: 'deterministic-rules',
            fallbackUsed: false,
            toolCalls: [],
            citations: [],
            assessmentCards: [],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await store.sendMessage('Ephemeral secret question');
    const stored = window.localStorage.getItem('cs_assistant_conversations_v1:user:user-temp');
    expect(stored ?? '').not.toContain('Ephemeral secret question');
    vi.restoreAllMocks();
  });

  it('maps routes to safe controlled page context metadata', () => {
    expect(resolveAssistantPageContext('/scan/url').pageTitle).toContain('URL');
    expect(resolveAssistantPageContext('/scan/application').summary).toContain('APK');
    expect(resolveAssistantPageContext('/emergency').section).toBe('Incident Response');
    expect(resolveAssistantPageContext('/dashboard').pageTitle).toContain('Dashboard');
  });
});
