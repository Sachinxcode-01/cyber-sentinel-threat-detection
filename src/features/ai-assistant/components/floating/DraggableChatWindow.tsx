'use client';

import { useCallback, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChatComposer } from '@/features/ai-assistant/components/ChatComposer';
import { ChatMessageList } from '@/features/ai-assistant/components/ChatMessageList';
import { ContextSelector } from '@/features/ai-assistant/components/ContextSelector';
import { ConversationHistoryPanel } from '@/features/ai-assistant/components/ConversationHistoryPanel';
import { ModelSelector } from '@/features/ai-assistant/components/ModelSelector';
import { FloatingChatHeader } from '@/features/ai-assistant/components/floating/FloatingChatHeader';
import { ResizableChatWindow } from '@/features/ai-assistant/components/floating/ResizableChatWindow';
import { useDraggable } from '@/features/ai-assistant/hooks/useDraggable';
import { useResizable } from '@/features/ai-assistant/hooks/useResizable';
import type { useFloatingAssistant } from '@/features/ai-assistant/hooks/useFloatingAssistant';
import type { Point2D, WindowSize } from '@/features/ai-assistant/types/assistant-window.types';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

type FloatingAssistantHook = ReturnType<typeof useFloatingAssistant>;

interface DraggableChatWindowProps {
  assistant: FloatingAssistantHook;
}

export function DraggableChatWindow({ assistant }: DraggableChatWindowProps) {
  const windowRef = useRef<HTMLElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const hasActiveScan = useSessionScanStore((s) => s.scans.length > 0);

  const { bounds, layout, conversation, pageContext, activeConversation } = assistant;
  const { setWindowPosition, setWindowRect, setIsDragging, setIsResizing, setActiveMagneticZone, dockTo } =
    layout;
  const viewport = bounds.viewport;

  const position = layout.windowPosition ?? {
    x: Math.max(16, viewport.width - layout.windowSize.width - 20),
    y: Math.max(16, viewport.height - layout.windowSize.height - 28),
  };

  const commitPosition = useCallback(
    (pos: Point2D) => {
      setWindowPosition(pos, viewport);
    },
    [setWindowPosition, viewport],
  );

  const commitRect = useCallback(
    (nextPos: Point2D, nextSize: WindowSize) => {
      setWindowRect(nextPos, nextSize, viewport);
    },
    [setWindowRect, viewport],
  );

  const { handlePointerDown, handleDragKeyDown } = useDraggable({
    targetRef: windowRef,
    position,
    elementSize: layout.windowSize,
    viewport,
    edgeSnapEnabled: layout.edgeSnapEnabled,
    magneticDockEnabled: layout.magneticDockEnabled,
    reducedMotion: bounds.reducedMotion,
    onDragStateChange: setIsDragging,
    onMagneticZoneChange: setActiveMagneticZone,
    onMagneticDockCommit: dockTo,
    onCommit: commitPosition,
  });

  const { startResize, handleResizeKeyDown } = useResizable({
    targetRef: windowRef,
    position,
    size: layout.windowSize,
    viewport,
    onResizeStateChange: setIsResizing,
    onCommit: commitRect,
  });

  const isCompact = layout.displayMode === 'compact';

  return (
    <>
      {/* Magnetic dock drop-zone feedback */}
      {layout.activeMagneticZone && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed inset-y-3 z-44 w-24 rounded-xl border-2 border-dashed border-[#37E5DB]/80 bg-[#19C0BA]/12 backdrop-blur-xs transition-opacity',
            layout.activeMagneticZone === 'left' ? 'left-3' : 'right-3',
          )}
        />
      )}

      {/* Keep outer positioned element free of Motion transform props so drag/resize translate3d is never overwritten */}
      <section
        ref={windowRef}
        data-testid="floating-assistant-window"
        role="dialog"
        aria-modal="false"
        aria-label="CyberSentinel AI Floating Assistant"
        style={{
          width: `${layout.windowSize.width}px`,
          height: `${layout.windowSize.height}px`,
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        }}
        className="fixed top-0 left-0 z-45 flex flex-col"
      >
        <motion.div
          initial={bounds.reducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={bounds.reducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
          transition={{ duration: bounds.reducedMotion ? 0 : 0.18 }}
          className={cn(
            'flex h-full w-full flex-col rounded-2xl border bg-[#040A0C]/97 shadow-[0_22px_60px_rgba(0,0,0,0.86),0_0_0_1px_rgba(25,192,186,0.14)] backdrop-blur-md',
            layout.isDragging || layout.isResizing ? 'border-[#37E5DB]' : 'border-[#1B3336]',
          )}
        >
          <ResizableChatWindow
            size={layout.windowSize}
            isResizing={layout.isResizing}
            startResize={startResize}
            handleResizeKeyDown={handleResizeKeyDown}
          >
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
              draggable
              onPointerDown={handlePointerDown}
              onDragKeyDown={handleDragKeyDown}
              onNewConversation={conversation.createNewConversation}
              onToggleHistory={() =>
                conversation.setHistoryPanelOpen(!conversation.historyPanelOpen)
              }
              onToggleSettings={() => setSettingsOpen((prev) => !prev)}
              onDock={(side) => layout.dockTo(side)}
              onUndock={() => layout.setDisplayMode('expanded', viewport)}
              onToggleEdgeSnap={() => layout.setEdgeSnapEnabled(!layout.edgeSnapEnabled)}
              onToggleMagneticDock={() =>
                layout.setMagneticDockEnabled(!layout.magneticDockEnabled)
              }
              onMinimize={layout.minimizeToBubble}
              onToggleMaximize={() =>
                layout.setDisplayMode(
                  layout.displayMode === 'expanded' ? 'compact' : 'expanded',
                  viewport,
                )
              }
              onFullscreen={() => layout.setDisplayMode('fullscreen', viewport)}
              onResetPosition={() => layout.resetLayout(viewport)}
              onClose={layout.minimizeToBubble}
            />

            <div className="shrink-0 border-b border-[#142326] bg-[#060E10] px-3 py-1.5">
              <ContextSelector
                value={conversation.contextScope}
                isAuthenticated={conversation.isAuthenticated}
                pageContext={pageContext}
                hasActiveScan={hasActiveScan}
                compact={isCompact}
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
                  compact={isCompact}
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
                  compact={isCompact}
                  onQuickPrompt={(prompt) =>
                    void conversation.sendMessage(prompt, { pageContext })
                  }
                  onRegenerate={() => void conversation.regenerateLastResponse(pageContext)}
                  onDismissError={conversation.clearError}
                />

                <ChatComposer
                  value={conversation.draftInput}
                  attachments={conversation.attachments}
                  isStreaming={conversation.isStreaming}
                  temporaryChat={conversation.temporaryChat}
                  reducedMotion={bounds.reducedMotion}
                  compact={isCompact}
                  onChange={conversation.setDraftInput}
                  onSend={() =>
                    void conversation.sendMessage(conversation.draftInput, { pageContext })
                  }
                  onStop={conversation.stopGeneration}
                  onAddAttachment={conversation.addAttachment}
                  onRemoveAttachment={conversation.removeAttachment}
                  onToggleTemporary={conversation.setTemporaryChat}
                />
              </>
            )}
          </ResizableChatWindow>
        </motion.div>
      </section>
    </>
  );
}
