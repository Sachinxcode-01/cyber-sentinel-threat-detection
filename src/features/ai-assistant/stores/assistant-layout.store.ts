import { create } from 'zustand';
import {
  ASSISTANT_WINDOW_DEFAULTS,
  DEFAULT_ASSISTANT_LAYOUT,
} from '@/features/ai-assistant/config/assistant-layout.config';
import type {
  AssistantDisplayMode,
  AssistantDockSide,
  AssistantLayoutPreferences,
  Point2D,
  ViewportSize,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';
import {
  clearAssistantLayoutPreferences,
  loadAssistantLayoutPreferences,
  saveAssistantLayoutPreferences,
} from '@/features/ai-assistant/utils/position-persistence';
import {
  clampNumber,
  clampPositionToViewport,
  clampWindowSize,
  getDefaultLauncherPosition,
  getDefaultWindowPosition,
} from '@/features/ai-assistant/utils/viewport-constraints';

interface AssistantLayoutStore extends AssistantLayoutPreferences {
  hydrated: boolean;
  isDragging: boolean;
  isResizing: boolean;
  activeMagneticZone: AssistantDockSide | null;
  hydrate: (viewport: ViewportSize) => void;
  setDisplayMode: (mode: AssistantDisplayMode, viewport?: ViewportSize) => void;
  openAssistant: (viewport?: ViewportSize) => void;
  minimizeToBubble: () => void;
  setLauncherPosition: (pos: Point2D, viewport: ViewportSize) => void;
  setWindowPosition: (pos: Point2D, viewport: ViewportSize) => void;
  setWindowSize: (size: WindowSize, viewport: ViewportSize) => void;
  setWindowRect: (pos: Point2D, size: WindowSize, viewport: ViewportSize) => void;
  dockTo: (side: AssistantDockSide) => void;
  toggleDockedCollapsed: () => void;
  setDockedWidth: (width: number) => void;
  setEdgeSnapEnabled: (enabled: boolean) => void;
  setMagneticDockEnabled: (enabled: boolean) => void;
  setIsDragging: (dragging: boolean) => void;
  setIsResizing: (resizing: boolean) => void;
  setActiveMagneticZone: (zone: AssistantDockSide | null) => void;
  reclampToViewport: (viewport: ViewportSize) => void;
  resetLayout: (viewport?: ViewportSize) => void;
}

function extractPersistable(state: AssistantLayoutStore): AssistantLayoutPreferences {
  return {
    displayMode: state.displayMode,
    lastOpenMode: state.lastOpenMode,
    launcherPosition: state.launcherPosition,
    windowPosition: state.windowPosition,
    windowSize: state.windowSize,
    dockSide: state.dockSide,
    dockedWidth: state.dockedWidth,
    dockedCollapsed: state.dockedCollapsed,
    edgeSnapEnabled: state.edgeSnapEnabled,
    magneticDockEnabled: state.magneticDockEnabled,
  };
}

export const useAssistantLayoutStore = create<AssistantLayoutStore>((set, get) => ({
  ...DEFAULT_ASSISTANT_LAYOUT,
  hydrated: false,
  isDragging: false,
  isResizing: false,
  activeMagneticZone: null,

  hydrate: (viewport) => {
    if (get().hydrated) return;
    const saved = loadAssistantLayoutPreferences();
    if (!saved) {
      const defaultSize = clampWindowSize(ASSISTANT_WINDOW_DEFAULTS.desktopDefaultSize, viewport);
      set({
        ...DEFAULT_ASSISTANT_LAYOUT,
        windowSize: defaultSize,
        launcherPosition: getDefaultLauncherPosition(viewport),
        windowPosition: getDefaultWindowPosition(defaultSize, viewport),
        hydrated: true,
      });
      return;
    }

    const clampedSize = clampWindowSize(saved.windowSize, viewport);
    const clampedLauncher = saved.launcherPosition
      ? clampPositionToViewport(
          saved.launcherPosition,
          {
            width: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
            height: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
          },
          viewport,
          { reserveMobileBottom: true },
        )
      : getDefaultLauncherPosition(viewport);

    const clampedWindow = saved.windowPosition
      ? clampPositionToViewport(saved.windowPosition, clampedSize, viewport)
      : getDefaultWindowPosition(clampedSize, viewport);

    set({
      ...saved,
      windowSize: clampedSize,
      launcherPosition: clampedLauncher,
      windowPosition: clampedWindow,
      hydrated: true,
    });
  },

  setDisplayMode: (mode, viewport) => {
    set((state) => {
      let nextSize = state.windowSize;
      let nextPos = state.windowPosition;

      if (mode === 'compact' && viewport) {
        nextSize = clampWindowSize(ASSISTANT_WINDOW_DEFAULTS.compactDefaultSize, viewport);
        if (nextPos) {
          nextPos = clampPositionToViewport(nextPos, nextSize, viewport);
        }
      } else if (mode === 'expanded' && viewport) {
        const targetSize = {
          width: Math.max(state.windowSize.width, ASSISTANT_WINDOW_DEFAULTS.desktopDefaultSize.width),
          height: Math.max(state.windowSize.height, ASSISTANT_WINDOW_DEFAULTS.desktopDefaultSize.height),
        };
        nextSize = clampWindowSize(targetSize, viewport);
        if (nextPos) {
          nextPos = clampPositionToViewport(nextPos, nextSize, viewport);
        }
      }

      const nextState: Partial<AssistantLayoutStore> = {
        displayMode: mode,
        lastOpenMode: mode === 'bubble' ? state.lastOpenMode : mode,
        windowSize: nextSize,
        windowPosition: nextPos,
        dockedCollapsed: mode === 'docked' ? false : state.dockedCollapsed,
      };
      const merged = { ...state, ...nextState } as AssistantLayoutStore;
      saveAssistantLayoutPreferences(extractPersistable(merged));
      return nextState;
    });
  },

  openAssistant: (viewport) => {
    const state = get();
    const targetMode = state.lastOpenMode || 'expanded';
    state.setDisplayMode(targetMode, viewport);
  },

  minimizeToBubble: () => {
    set((state) => {
      const next: Partial<AssistantLayoutStore> = {
        displayMode: 'bubble',
        activeMagneticZone: null,
      };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setLauncherPosition: (pos, viewport) => {
    const clamped = clampPositionToViewport(
      pos,
      {
        width: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
        height: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
      },
      viewport,
      { reserveMobileBottom: true },
    );
    set((state) => {
      const next = { launcherPosition: clamped };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setWindowPosition: (pos, viewport) => {
    set((state) => {
      const clamped = clampPositionToViewport(pos, state.windowSize, viewport);
      const next = { windowPosition: clamped };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setWindowSize: (size, viewport) => {
    set((state) => {
      const clampedSize = clampWindowSize(size, viewport);
      const clampedPos = state.windowPosition
        ? clampPositionToViewport(state.windowPosition, clampedSize, viewport)
        : getDefaultWindowPosition(clampedSize, viewport);
      const next = { windowSize: clampedSize, windowPosition: clampedPos };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setWindowRect: (pos, size, viewport) => {
    const clampedSize = clampWindowSize(size, viewport);
    const clampedPos = clampPositionToViewport(pos, clampedSize, viewport);
    set((state) => {
      const next = { windowSize: clampedSize, windowPosition: clampedPos };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  dockTo: (side) => {
    set((state) => {
      const next: Partial<AssistantLayoutStore> = {
        dockSide: side,
        displayMode: 'docked',
        lastOpenMode: 'docked',
        dockedCollapsed: false,
        activeMagneticZone: null,
      };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  toggleDockedCollapsed: () => {
    set((state) => {
      const next = { dockedCollapsed: !state.dockedCollapsed };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setDockedWidth: (width) => {
    const clamped = Math.round(
      clampNumber(
        width,
        ASSISTANT_WINDOW_DEFAULTS.dockedMinWidth,
        ASSISTANT_WINDOW_DEFAULTS.dockedMaxWidth,
      ),
    );
    set((state) => {
      const next = { dockedWidth: clamped };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setEdgeSnapEnabled: (edgeSnapEnabled) => {
    set((state) => {
      const next = { edgeSnapEnabled };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setMagneticDockEnabled: (magneticDockEnabled) => {
    set((state) => {
      const next = { magneticDockEnabled };
      saveAssistantLayoutPreferences(extractPersistable({ ...state, ...next } as AssistantLayoutStore));
      return next;
    });
  },

  setIsDragging: (isDragging) => set({ isDragging }),
  setIsResizing: (isResizing) => set({ isResizing }),
  setActiveMagneticZone: (activeMagneticZone) => set({ activeMagneticZone }),

  reclampToViewport: (viewport) => {
    set((state) => {
      const clampedSize = clampWindowSize(state.windowSize, viewport);
      const clampedLauncher = state.launcherPosition
        ? clampPositionToViewport(
            state.launcherPosition,
            {
              width: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
              height: ASSISTANT_WINDOW_DEFAULTS.launcherSize,
            },
            viewport,
            { reserveMobileBottom: true },
          )
        : getDefaultLauncherPosition(viewport);

      const clampedWindow = state.windowPosition
        ? clampPositionToViewport(state.windowPosition, clampedSize, viewport)
        : getDefaultWindowPosition(clampedSize, viewport);

      return {
        windowSize: clampedSize,
        launcherPosition: clampedLauncher,
        windowPosition: clampedWindow,
      };
    });
  },

  resetLayout: (viewport) => {
    clearAssistantLayoutPreferences();
    const vp = viewport ?? { width: 1280, height: 800 };
    const defaultSize = clampWindowSize(ASSISTANT_WINDOW_DEFAULTS.desktopDefaultSize, vp);
    const nextState: AssistantLayoutPreferences = {
      ...DEFAULT_ASSISTANT_LAYOUT,
      displayMode: get().displayMode === 'fullscreen' ? 'expanded' : get().displayMode,
      windowSize: defaultSize,
      launcherPosition: getDefaultLauncherPosition(vp),
      windowPosition: getDefaultWindowPosition(defaultSize, vp),
    };
    saveAssistantLayoutPreferences(nextState);
    set({
      ...nextState,
      activeMagneticZone: null,
      isDragging: false,
      isResizing: false,
    });
  },
}));
