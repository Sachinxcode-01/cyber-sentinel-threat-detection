import type {
  AssistantLayoutPreferences,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';

export const ASSISTANT_LAYOUT_STORAGE_KEY = 'cs_assistant_layout_v1';
export const ASSISTANT_HISTORY_STORAGE_PREFIX = 'cs_assistant_conversations_v1:';

export const ASSISTANT_WINDOW_DEFAULTS = {
  desktopDefaultSize: { width: 420, height: 600 } satisfies WindowSize,
  compactDefaultSize: { width: 360, height: 480 } satisfies WindowSize,
  expandedDefaultSize: { width: 520, height: 640 } satisfies WindowSize,
  minSize: { width: 320, height: 400 } satisfies WindowSize,
  maxDesktopWidth: 820,
  maxDesktopHeight: 860,
  launcherSize: 56,
  viewportPadding: 16,
  mobileBottomReserved: 76,
  edgeSnapThreshold: 28,
  magneticDockThreshold: 28,
  dockedDefaultWidth: 400,
  dockedMinWidth: 320,
  dockedMaxWidth: 560,
  dragThresholdPx: 6,
} as const;

export const DEFAULT_ASSISTANT_LAYOUT: AssistantLayoutPreferences = {
  displayMode: 'bubble',
  lastOpenMode: 'expanded',
  launcherPosition: null,
  windowPosition: null,
  windowSize: { ...ASSISTANT_WINDOW_DEFAULTS.desktopDefaultSize },
  dockSide: 'right',
  dockedWidth: ASSISTANT_WINDOW_DEFAULTS.dockedDefaultWidth,
  dockedCollapsed: false,
  edgeSnapEnabled: true,
  magneticDockEnabled: true,
};

export const ASSISTANT_AUTH_EXCLUDED_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth-error',
  '/auth/',
] as const;

export function isAssistantHiddenRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return ASSISTANT_AUTH_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}
