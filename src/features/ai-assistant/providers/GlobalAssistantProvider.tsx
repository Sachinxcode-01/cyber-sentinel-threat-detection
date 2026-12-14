'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useAssistantConversationStore } from '@/features/ai-assistant/stores/assistant-conversation.store';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useComplianceStore } from '@/stores/compliance-store';

interface GlobalAssistantContextValue {
  isMounted: boolean;
}

const GlobalAssistantContext = createContext<GlobalAssistantContextValue>({
  isMounted: false,
});

export function GlobalAssistantProvider({ children }: { children: ReactNode }) {
  const { user } = useSupabaseAuth();
  const hydrateCompliance = useComplianceStore((s) => s.hydrate);
  const fetchProviderStatus = useAssistantConversationStore((s) => s.fetchProviderStatus);
  const syncAccount = useAssistantConversationStore((s) => s.syncAccount);
  const hydrateLayout = useAssistantLayoutStore((s) => s.hydrate);

  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    hydrateCompliance();
    if (typeof window !== 'undefined') {
      hydrateLayout({ width: window.innerWidth, height: window.innerHeight });
    }
    void fetchProviderStatus();
  }, [fetchProviderStatus, hydrateCompliance, hydrateLayout]);

  useEffect(() => {
    const nextUserId = user?.id ?? null;
    if (prevUserIdRef.current !== nextUserId) {
      prevUserIdRef.current = nextUserId;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech synthesis cancellation errors.
        }
      }
      syncAccount(nextUserId);
    }
  }, [syncAccount, user?.id]);

  // Global keyboard shortcut: Alt+Shift+A toggles assistant open/bubble
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const layout = useAssistantLayoutStore.getState();
        const vp = { width: window.innerWidth, height: window.innerHeight };
        if (layout.displayMode === 'bubble') {
          layout.openAssistant(vp);
        } else {
          layout.minimizeToBubble();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <GlobalAssistantContext.Provider value={{ isMounted: true }}>
      {children}
    </GlobalAssistantContext.Provider>
  );
}

export function useGlobalAssistantContext(): GlobalAssistantContextValue {
  return useContext(GlobalAssistantContext);
}
