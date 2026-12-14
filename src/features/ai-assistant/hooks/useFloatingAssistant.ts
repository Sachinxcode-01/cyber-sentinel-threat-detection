'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { isAssistantHiddenRoute } from '@/features/ai-assistant/config/assistant-layout.config';
import { useViewportBounds } from '@/features/ai-assistant/hooks/useViewportBounds';
import { useAssistantConversationStore } from '@/features/ai-assistant/stores/assistant-conversation.store';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import { resolveAssistantPageContext } from '@/features/ai-assistant/utils/page-context';

export function useFloatingAssistant() {
  const pathname = usePathname();
  const bounds = useViewportBounds();

  const layout = useAssistantLayoutStore();
  const conversation = useAssistantConversationStore();

  const pageContext = useMemo(() => resolveAssistantPageContext(pathname), [pathname]);

  const activeConversation = useMemo(
    () =>
      conversation.conversations.find((c) => c.id === conversation.activeConversationId) ??
      conversation.conversations[0],
    [conversation.conversations, conversation.activeConversationId],
  );

  const isDedicatedAssistantRoute = pathname === '/assistant';
  const isHiddenRoute = isAssistantHiddenRoute(pathname);

  return {
    pathname,
    pageContext,
    isDedicatedAssistantRoute,
    isHiddenRoute,
    activeConversation,
    bounds,
    layout,
    conversation,
  };
}
