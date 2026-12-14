'use client';

import { useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { AssistantWorkspaceView } from '@/features/ai-assistant/components/AssistantWorkspaceView';
import { DockedAssistant } from '@/features/ai-assistant/components/floating/DockedAssistant';
import { DraggableChatWindow } from '@/features/ai-assistant/components/floating/DraggableChatWindow';
import { FloatingLauncher } from '@/features/ai-assistant/components/floating/FloatingLauncher';
import { MobileAssistant } from '@/features/ai-assistant/components/floating/MobileAssistant';
import { useFloatingAssistant } from '@/features/ai-assistant/hooks/useFloatingAssistant';
import { getDefaultLauncherPosition } from '@/features/ai-assistant/utils/viewport-constraints';

export function FloatingAssistant() {
  const assistant = useFloatingAssistant();
  const { bounds, layout, conversation, isDedicatedAssistantRoute, isHiddenRoute } = assistant;

  useEffect(() => {
    if (layout.displayMode !== 'bubble' && conversation.unreadCount > 0) {
      conversation.clearUnread();
    }
  }, [conversation, layout.displayMode]);

  if (!layout.hydrated || isHiddenRoute) {
    return null;
  }

  // Dedicated /assistant route already renders the full workspace directly inside the page.
  if (isDedicatedAssistantRoute) {
    return null;
  }

  if (layout.displayMode === 'fullscreen') {
    return <AssistantWorkspaceView variant="fullscreen" />;
  }

  if (layout.displayMode === 'bubble') {
    const launcherPos =
      layout.launcherPosition ?? getDefaultLauncherPosition(bounds.viewport);
    return (
      <FloatingLauncher
        position={launcherPos}
        viewport={bounds.viewport}
        isStreaming={conversation.isStreaming}
        unreadCount={conversation.unreadCount}
        edgeSnapEnabled={layout.edgeSnapEnabled}
        reducedMotion={bounds.reducedMotion}
        onCommitPosition={(pos) => layout.setLauncherPosition(pos, bounds.viewport)}
        onOpen={() => layout.openAssistant(bounds.viewport)}
      />
    );
  }

  if (bounds.isMobile) {
    return <MobileAssistant assistant={assistant} />;
  }

  if (layout.displayMode === 'docked') {
    return <DockedAssistant assistant={assistant} />;
  }

  return (
    <AnimatePresence>
      <DraggableChatWindow assistant={assistant} />
    </AnimatePresence>
  );
}
