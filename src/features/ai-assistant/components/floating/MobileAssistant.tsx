'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import {
  History,
  Maximize2,
  Minimize2,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { ChatComposer } from '@/features/ai-assistant/components/ChatComposer';
import { ChatMessageList } from '@/features/ai-assistant/components/ChatMessageList';
import { ContextSelector } from '@/features/ai-assistant/components/ContextSelector';
import { ConversationHistoryPanel } from '@/features/ai-assistant/components/ConversationHistoryPanel';
import { ModelSelector } from '@/features/ai-assistant/components/ModelSelector';
import type { useFloatingAssistant } from '@/features/ai-assistant/hooks/useFloatingAssistant';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

type FloatingAssistantHook = ReturnType<typeof useFloatingAssistant>;

export function MobileAssistant({ assistant }: { assistant: FloatingAssistantHook }) {
  const { bounds, layout, conversation, pageContext, activeConversation } = assistant;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isMobileFullscreen, setIsMobileFullscreen] = useState(
    layout.displayMode === 'fullscreen',
  );
  const hasActiveScan = useSessionScanStore((s) => s.scans.length > 0);
  const swipeStartYRef = useRef<number | null>(null);

  const handleSheetPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStartYRef.current = e.clientY;
  };

  const handleSheetPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (swipeStartYRef.current === null) return;
    const dy = e.clientY - swipeStartYRef.current;
    swipeStartYRef.current = null;
    if (dy > 68) {
      if (isMobileFullscreen) {
        setIsMobileFullscreen(false);
      } else {
        layout.minimizeToBubble();
      }
    } else if (dy < -60 && !isMobileFullscreen) {
      setIsMobileFullscreen(true);
    }
  };

  return (
    <div
      data-testid="mobile-assistant-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="CyberSentinel AI Mobile Assistant"
      className="fixed inset-0 z-58 flex flex-col justify-end bg-black/60 backdrop-blur-xs md:hidden"
    >
      <div
        className="flex-1"
        aria-hidden="true"
        onClick={layout.minimizeToBubble}
      />

      <motion.section
        initial={bounds.reducedMotion ? false : { y: 48, opacity: 0.85 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: bounds.reducedMotion ? 0 : 0.2 }}
        className={cn(
          'flex w-full flex-col overflow-hidden border-t border-[#1D393C] bg-[#040A0C] pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_48px_rgba(0,0,0,0.88)]',
          isMobileFullscreen
            ? 'h-dvh rounded-none border-t-0'
            : 'max-h-[82dvh] min-h-[62dvh] rounded-t-2xl',
        )}
      >
        {/* Swipe-to-minimize / expand grab handle */}
        <div
          onPointerDown={handleSheetPointerDown}
          onPointerUp={handleSheetPointerUp}
          className="flex shrink-0 cursor-grab touch-none items-center justify-center py-2"
          aria-label="Swipe down to minimize or up to expand full screen"
        >
          <span className="h-1 w-10 rounded-full bg-[#244447]" aria-hidden="true" />
        </div>

        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#162628] px-3 pb-2">
          <div className="flex min-w-0 items-center gap-2">
            <CyberSentinelLogo size={22} aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-[#FBFBFB]">
                CyberSentinel AI
              </p>
              <p className="truncate font-mono text-[9.5px] text-[#37E5DB]">
                {conversation.preferredProvider !== 'local' && conversation.consent
                  ? conversation.preferredModel
                  : 'Local Guidance'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={conversation.createNewConversation}
              aria-label="New conversation"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B2C2F] bg-[#091315] text-[#9A9E9F] hover:text-[#37E5DB]"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => conversation.setHistoryPanelOpen(!conversation.historyPanelOpen)}
              aria-label="Conversation history"
              aria-pressed={conversation.historyPanelOpen}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border bg-[#091315]',
                conversation.historyPanelOpen
                  ? 'border-[#19C0BA] text-[#37E5DB]'
                  : 'border-[#1B2C2F] text-[#9A9E9F]',
              )}
            >
              <History className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Model and provider settings"
              aria-pressed={settingsOpen}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border bg-[#091315]',
                settingsOpen
                  ? 'border-[#19C0BA] text-[#37E5DB]'
                  : 'border-[#1B2C2F] text-[#9A9E9F]',
              )}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileFullscreen((prev) => !prev)}
              aria-label={isMobileFullscreen ? 'Exit full screen' : 'Expand to full screen'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B2C2F] bg-[#091315] text-[#9A9E9F] hover:text-[#37E5DB]"
            >
              {isMobileFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={layout.minimizeToBubble}
              aria-label="Minimize assistant"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B2C2F] bg-[#091315] text-[#9A9E9F] hover:text-[#FCA5A5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="shrink-0 border-b border-[#142326] bg-[#060E10] px-3 py-1.5">
          <ContextSelector
            value={conversation.contextScope}
            isAuthenticated={conversation.isAuthenticated}
            pageContext={pageContext}
            hasActiveScan={hasActiveScan}
            compact
            onChange={conversation.setContextScope}
          />
        </div>

        {settingsOpen && (
          <div className="shrink-0 border-b border-[#162528] bg-[#050C0E] p-3">
            <ModelSelector
              preferredProvider={conversation.preferredProvider}
              preferredModel={conversation.preferredModel}
              providerStatus={conversation.providerStatus}
              consent={conversation.consent}
              compact
              onProviderChange={conversation.setPreferredProvider}
              onModelChange={conversation.setPreferredModel}
              onConsentChange={conversation.setConsent}
            />
          </div>
        )}

        {conversation.historyPanelOpen ? (
          <div className="min-h-0 flex-1 overflow-hidden">
            <ConversationHistoryPanel
              conversations={conversation.conversations}
              activeConversationId={conversation.activeConversationId}
              onSelect={conversation.selectConversation}
              onNew={conversation.createNewConversation}
              onDelete={conversation.deleteConversation}
              onClearAll={conversation.clearAllConversations}
              onClose={() => conversation.setHistoryPanelOpen(false)}
            />
          </div>
        ) : (
          <>
            <ChatMessageList
              messages={activeConversation?.messages ?? []}
              isStreaming={conversation.isStreaming}
              errorMsg={conversation.errorMsg}
              pageContext={pageContext}
              temporaryChat={conversation.temporaryChat}
              reducedMotion={bounds.reducedMotion}
              compact
              onQuickPrompt={(prompt) => void conversation.sendMessage(prompt, { pageContext })}
              onRegenerate={() => void conversation.regenerateLastResponse(pageContext)}
              onDismissError={conversation.clearError}
            />

            <ChatComposer
              value={conversation.draftInput}
              attachments={conversation.attachments}
              isStreaming={conversation.isStreaming}
              temporaryChat={conversation.temporaryChat}
              reducedMotion={bounds.reducedMotion}
              compact
              keyboardInset={bounds.keyboardInset}
              onChange={conversation.setDraftInput}
              onSend={() => void conversation.sendMessage(conversation.draftInput, { pageContext })}
              onStop={conversation.stopGeneration}
              onAddAttachment={conversation.addAttachment}
              onRemoveAttachment={conversation.removeAttachment}
              onToggleTemporary={conversation.setTemporaryChat}
            />
          </>
        )}
      </motion.section>
    </div>
  );
}
