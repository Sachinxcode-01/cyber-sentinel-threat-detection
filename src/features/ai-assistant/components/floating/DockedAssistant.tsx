'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { ChatComposer } from '@/features/ai-assistant/components/ChatComposer';
import { ChatMessageList } from '@/features/ai-assistant/components/ChatMessageList';
import { ContextSelector } from '@/features/ai-assistant/components/ContextSelector';
import { ConversationHistoryPanel } from '@/features/ai-assistant/components/ConversationHistoryPanel';
import { ModelSelector } from '@/features/ai-assistant/components/ModelSelector';
import { FloatingChatHeader } from '@/features/ai-assistant/components/floating/FloatingChatHeader';
import { ASSISTANT_WINDOW_DEFAULTS } from '@/features/ai-assistant/config/assistant-layout.config';
import type { useFloatingAssistant } from '@/features/ai-assistant/hooks/useFloatingAssistant';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

type FloatingAssistantHook = ReturnType<typeof useFloatingAssistant>;

export function DockedAssistant({ assistant }: { assistant: FloatingAssistantHook }) {
  const { bounds, layout, conversation, pageContext, activeConversation } = assistant;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const hasActiveScan = useSessionScanStore((s) => s.scans.length > 0);
  const panelRef = useRef<HTMLElement>(null);
  const resizingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(layout.dockedWidth);

  const isLeft = layout.dockSide === 'left';

  useEffect(() => {
    const onMove = (e: globalThis.PointerEvent) => {
      if (!resizingRef.current) return;
      const dx = e.clientX - startXRef.current;
      const nextWidth = isLeft ? startWidthRef.current + dx : startWidthRef.current - dx;
      const clamped = Math.max(
        ASSISTANT_WINDOW_DEFAULTS.dockedMinWidth,
        Math.min(
          Math.min(ASSISTANT_WINDOW_DEFAULTS.dockedMaxWidth, bounds.viewport.width - 40),
          Math.round(nextWidth),
        ),
      );
      if (panelRef.current) {
        panelRef.current.style.width = `${clamped}px`;
      }
      startWidthRef.current = startWidthRef.current; // keep start reference
    };

    const onUp = () => {
      if (!resizingRef.current) return;
      resizingRef.current = false;
      if (panelRef.current) {
        const w = parseInt(panelRef.current.style.width, 10);
        if (Number.isFinite(w)) {
          layout.setDockedWidth(w);
        }
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [bounds.viewport.width, isLeft, layout]);

  const handleEdgeResizeDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resizingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = layout.dockedWidth;
  };

  if (layout.dockedCollapsed) {
    return (
      <aside
        data-testid="docked-assistant-collapsed"
        aria-label="Collapsed docked CyberSentinel AI assistant"
        className={cn(
          'fixed top-1/2 z-45 -translate-y-1/2',
          isLeft ? 'left-0' : 'right-0',
        )}
      >
        <button
          type="button"
          onClick={layout.toggleDockedCollapsed}
          aria-label="Expand docked CyberSentinel AI panel"
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 border border-[#1E3B3E] bg-[#061114]/95 px-2 py-3 text-[#37E5DB] shadow-[0_8px_28px_rgba(0,0,0,0.75)] backdrop-blur-md hover:border-[#37E5DB]',
            isLeft ? 'rounded-r-xl border-l-0' : 'rounded-l-xl border-r-0',
          )}
        >
          <CyberSentinelLogo size={20} aria-hidden="true" />
          {isLeft ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </aside>
    );
  }

  return (
    <motion.aside
      ref={panelRef}
      data-testid="docked-assistant-panel"
      aria-label={`Docked CyberSentinel AI panel (${layout.dockSide})`}
      initial={
        bounds.reducedMotion
          ? false
          : { x: isLeft ? -40 : 40, opacity: 0.7 }
      }
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: bounds.reducedMotion ? 0 : 0.2 }}
      style={{
        width: `${Math.min(layout.dockedWidth, Math.max(320, bounds.viewport.width - 24))}px`,
      }}
      className={cn(
        'fixed inset-y-0 z-45 flex flex-col border-[#1B3336] bg-[#040A0C]/98 shadow-[0_0_48px_rgba(0,0,0,0.86)] backdrop-blur-md',
        isLeft ? 'left-0 border-r' : 'right-0 border-l',
      )}
    >
      {/* Inner-edge resize handle */}
      <div
        role="separator"
        aria-label="Resize docked assistant width"
        aria-orientation="vertical"
        tabIndex={0}
        onPointerDown={handleEdgeResizeDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            layout.setDockedWidth(layout.dockedWidth + (isLeft ? -20 : 20));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            layout.setDockedWidth(layout.dockedWidth + (isLeft ? 20 : -20));
          }
        }}
        className={cn(
          'absolute inset-y-0 z-20 w-1.5 cursor-ew-resize touch-none hover:bg-[#19C0BA]/35 focus-visible:bg-[#19C0BA]/60 focus-visible:outline-none',
          isLeft ? 'right-0' : 'left-0',
        )}
      />

      {/* Collapse tab on outer edge */}
      <button
        type="button"
        onClick={layout.toggleDockedCollapsed}
        aria-label="Collapse docked assistant panel"
        title="Collapse docked panel"
        className={cn(
          'absolute top-1/2 z-20 flex h-10 w-5 -translate-y-1/2 cursor-pointer items-center justify-center border border-[#1E3B3E] bg-[#071316] text-[#9A9E9F] hover:border-[#19C0BA] hover:text-[#37E5DB]',
          isLeft ? '-right-5 rounded-r-lg border-l-0' : '-left-5 rounded-l-lg border-r-0',
        )}
      >
        {isLeft ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>

      <FloatingChatHeader
        displayMode={layout.displayMode}
        dockSide={layout.dockSide}
        edgeSnapEnabled={layout.edgeSnapEnabled}
        magneticDockEnabled={layout.magneticDockEnabled}
        activeModel={conversation.preferredModel}
        preferredProvider={conversation.preferredProvider}
        consent={conversation.consent}
        providerStatus={conversation.providerStatus}
        isStreaming={conversation.isStreaming}
        historyOpen={conversation.historyPanelOpen}
        settingsOpen={settingsOpen}
        reducedMotion={bounds.reducedMotion}
        draggable={false}
        onNewConversation={conversation.createNewConversation}
        onToggleHistory={() => conversation.setHistoryPanelOpen(!conversation.historyPanelOpen)}
        onToggleSettings={() => setSettingsOpen((prev) => !prev)}
        onDock={(side) => layout.dockTo(side)}
        onUndock={() => layout.setDisplayMode('expanded', bounds.viewport)}
        onToggleEdgeSnap={() => layout.setEdgeSnapEnabled(!layout.edgeSnapEnabled)}
        onToggleMagneticDock={() => layout.setMagneticDockEnabled(!layout.magneticDockEnabled)}
        onMinimize={layout.minimizeToBubble}
        onToggleMaximize={() => layout.setDisplayMode('expanded', bounds.viewport)}
        onFullscreen={() => layout.setDisplayMode('fullscreen', bounds.viewport)}
        onResetPosition={() => layout.resetLayout(bounds.viewport)}
        onClose={layout.minimizeToBubble}
      />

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
            onChange={conversation.setDraftInput}
            onSend={() => void conversation.sendMessage(conversation.draftInput, { pageContext })}
            onStop={conversation.stopGeneration}
            onAddAttachment={conversation.addAttachment}
            onRemoveAttachment={conversation.removeAttachment}
            onToggleTemporary={conversation.setTemporaryChat}
          />
        </>
      )}
    </motion.aside>
  );
}
