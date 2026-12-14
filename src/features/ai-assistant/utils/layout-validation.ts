import {
  ASSISTANT_WINDOW_DEFAULTS,
  DEFAULT_ASSISTANT_LAYOUT,
} from '@/features/ai-assistant/config/assistant-layout.config';
import type {
  AssistantDisplayMode,
  AssistantDockSide,
  AssistantLayoutPreferences,
  Point2D,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';
import { clampNumber } from '@/features/ai-assistant/utils/viewport-constraints';

const VALID_DISPLAY_MODES = new Set<AssistantDisplayMode>([
  'bubble',
  'compact',
  'expanded',
  'docked',
  'fullscreen',
]);

const VALID_OPEN_MODES = new Set<Exclude<AssistantDisplayMode, 'bubble'>>([
  'compact',
  'expanded',
  'docked',
  'fullscreen',
]);

const VALID_DOCK_SIDES = new Set<AssistantDockSide>(['left', 'right']);

function parseFinitePoint(raw: unknown): Point2D | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { x?: unknown; y?: unknown };
  if (
    typeof candidate.x !== 'number' ||
    typeof candidate.y !== 'number' ||
    !Number.isFinite(candidate.x) ||
    !Number.isFinite(candidate.y)
  ) {
    return null;
  }
  return {
    x: Math.round(clampNumber(candidate.x, 0, 10_000)),
    y: Math.round(clampNumber(candidate.y, 0, 10_000)),
  };
}

function parseWindowSize(raw: unknown): WindowSize {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ASSISTANT_LAYOUT.windowSize };
  }
  const candidate = raw as { width?: unknown; height?: unknown };
  const width =
    typeof candidate.width === 'number' && Number.isFinite(candidate.width)
      ? Math.round(
          clampNumber(
            candidate.width,
            ASSISTANT_WINDOW_DEFAULTS.minSize.width,
            ASSISTANT_WINDOW_DEFAULTS.maxDesktopWidth,
          ),
        )
      : DEFAULT_ASSISTANT_LAYOUT.windowSize.width;
  const height =
    typeof candidate.height === 'number' && Number.isFinite(candidate.height)
      ? Math.round(
          clampNumber(
            candidate.height,
            ASSISTANT_WINDOW_DEFAULTS.minSize.height,
            ASSISTANT_WINDOW_DEFAULTS.maxDesktopHeight,
          ),
        )
      : DEFAULT_ASSISTANT_LAYOUT.windowSize.height;

  return { width, height };
}

/**
 * Validates and sanitizes non-sensitive layout preferences loaded from storage.
 * Strips unknown keys so no private payload can ever be hydrated into layout state.
 */
export function validateAssistantLayoutPreferences(raw: unknown): AssistantLayoutPreferences {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_ASSISTANT_LAYOUT,
      windowSize: { ...DEFAULT_ASSISTANT_LAYOUT.windowSize },
    };
  }

  const obj = raw as Record<string, unknown>;

  const displayMode =
    typeof obj.displayMode === 'string' && VALID_DISPLAY_MODES.has(obj.displayMode as AssistantDisplayMode)
      ? (obj.displayMode as AssistantDisplayMode)
      : DEFAULT_ASSISTANT_LAYOUT.displayMode;

  const lastOpenMode =
    typeof obj.lastOpenMode === 'string' &&
    VALID_OPEN_MODES.has(obj.lastOpenMode as Exclude<AssistantDisplayMode, 'bubble'>)
      ? (obj.lastOpenMode as Exclude<AssistantDisplayMode, 'bubble'>)
      : DEFAULT_ASSISTANT_LAYOUT.lastOpenMode;

  const dockSide =
    typeof obj.dockSide === 'string' && VALID_DOCK_SIDES.has(obj.dockSide as AssistantDockSide)
      ? (obj.dockSide as AssistantDockSide)
      : DEFAULT_ASSISTANT_LAYOUT.dockSide;

  const dockedWidth =
    typeof obj.dockedWidth === 'number' && Number.isFinite(obj.dockedWidth)
      ? Math.round(
          clampNumber(
            obj.dockedWidth,
            ASSISTANT_WINDOW_DEFAULTS.dockedMinWidth,
            ASSISTANT_WINDOW_DEFAULTS.dockedMaxWidth,
          ),
        )
      : DEFAULT_ASSISTANT_LAYOUT.dockedWidth;

  return {
    displayMode,
    lastOpenMode,
    launcherPosition: parseFinitePoint(obj.launcherPosition),
    windowPosition: parseFinitePoint(obj.windowPosition),
    windowSize: parseWindowSize(obj.windowSize),
    dockSide,
    dockedWidth,
    dockedCollapsed: Boolean(obj.dockedCollapsed),
    edgeSnapEnabled:
      typeof obj.edgeSnapEnabled === 'boolean'
        ? obj.edgeSnapEnabled
        : DEFAULT_ASSISTANT_LAYOUT.edgeSnapEnabled,
    magneticDockEnabled:
      typeof obj.magneticDockEnabled === 'boolean'
        ? obj.magneticDockEnabled
        : DEFAULT_ASSISTANT_LAYOUT.magneticDockEnabled,
  };
}
