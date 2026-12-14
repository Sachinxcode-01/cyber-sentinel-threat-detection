'use client';

import { useCallback } from 'react';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import type { AssistantDockSide, ViewportSize } from '@/features/ai-assistant/types/assistant-window.types';

export function useAssistantDocking(viewport: ViewportSize) {
  const displayMode = useAssistantLayoutStore((s) => s.displayMode);
  const dockSide = useAssistantLayoutStore((s) => s.dockSide);
  const dockedWidth = useAssistantLayoutStore((s) => s.dockedWidth);
  const dockedCollapsed = useAssistantLayoutStore((s) => s.dockedCollapsed);
  const dockTo = useAssistantLayoutStore((s) => s.dockTo);
  const toggleDockedCollapsed = useAssistantLayoutStore((s) => s.toggleDockedCollapsed);
  const setDockedWidth = useAssistantLayoutStore((s) => s.setDockedWidth);
  const setDisplayMode = useAssistantLayoutStore((s) => s.setDisplayMode);

  const dock = useCallback(
    (side: AssistantDockSide) => {
      dockTo(side);
    },
    [dockTo],
  );

  const undock = useCallback(() => {
    setDisplayMode('expanded', viewport);
  }, [setDisplayMode, viewport]);

  return {
    isDocked: displayMode === 'docked',
    dockSide,
    dockedWidth,
    dockedCollapsed,
    dock,
    undock,
    toggleDockedCollapsed,
    setDockedWidth,
  };
}
