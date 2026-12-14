'use client';

import type { KeyboardEvent, PointerEvent } from 'react';
import { motion } from 'motion/react';
import { GripHorizontal } from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { AssistantWindowControls } from '@/features/ai-assistant/components/floating/AssistantWindowControls';
import type {
  AssistantDisplayMode,
  AssistantDockSide,
  ProviderStatusMap,
} from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface FloatingChatHeaderProps {
  displayMode: AssistantDisplayMode;
  dockSide: AssistantDockSide;
  edgeSnapEnabled: boolean;
  magneticDockEnabled: boolean;
  activeModel: string;
  preferredProvider: string;
  consent: boolean;
  providerStatus: ProviderStatusMap | null;
  isStreaming: boolean;
  historyOpen: boolean;
  settingsOpen: boolean;
  reducedMotion?: boolean;
  draggable?: boolean;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onDragKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  onNewConversation: () => void;
  onToggleHistory: () => void;
  onToggleSettings: () => void;
  onDock: (side: AssistantDockSide) => void;
  onUndock: () => void;
  onToggleEdgeSnap: () => void;
  onToggleMagneticDock: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onFullscreen: () => void;
  onResetPosition: () => void;
  onClose: () => void;
}

export function FloatingChatHeader({
  displayMode,
  dockSide,
  edgeSnapEnabled,
  magneticDockEnabled,
  activeModel,
  preferredProvider,
  consent,
  providerStatus,
  isStreaming,
  historyOpen,
  settingsOpen,
  reducedMotion = false,
  draggable = true,
  onPointerDown,
  onDragKeyDown,
  onNewConversation,
  onToggleHistory,
  onToggleSettings,
  onDock,
  onUndock,
  onToggleEdgeSnap,
  onToggleMagneticDock,
  onMinimize,
  onToggleMaximize,
  onFullscreen,
  onResetPosition,
  onClose,
}: FloatingChatHeaderProps) {
  const hasCloud = providerStatus
    ? Object.values(providerStatus).some((p) => p.configured)
    : false;
  const cloudActive = preferredProvider !== 'local' && consent && hasCloud;
  const displayModelLabel = cloudActive ? activeModel : 'Local Rules';

  return (
    <header
      onPointerDown={draggable ? onPointerDown : undefined}
      className={cn(
        'flex shrink-0 items-center justify-between gap-2 border-b border-[#17282A] bg-[#060E10]/98 px-2.5 py-2 select-none',
        draggable && 'cs-grab-surface touch-none',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1E3B3E] bg-[#081517]">
          {!reducedMotion && (
            <motion.span
              aria-hidden="true"
              animate={
                isStreaming
                  ? { scale: [1, 1.25, 1], opacity: [0.45, 0.9, 0.45] }
                  : { opacity: [0.25, 0.55, 0.25] }
              }
              transition={{ duration: isStreaming ? 1.1 : 2.6, repeat: Infinity }}
              className="absolute inset-0 rounded-lg bg-[#19C0BA]/25"
            />
          )}
          <CyberSentinelLogo size={18} aria-hidden="true" className="relative z-10" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12px] font-semibold tracking-tight text-[#FBFBFB]">
              CyberSentinel AI
            </span>
            <span
              title={
                cloudActive
                  ? 'Redacted cloud AI provider active'
                  : 'Local deterministic guidance mode'
              }
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                cloudActive ? 'bg-[#37E5DB] shadow-[0_0_6px_#37E5DB]' : 'bg-[#19C0BA]',
              )}
              aria-label={cloudActive ? 'Cloud provider available' : 'Local guidance active'}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="truncate font-mono text-[9.5px] text-[#37E5DB]">
              {displayModelLabel}
            </span>
            {isStreaming && (
              <span className="text-[9.5px] text-[#9A9E9F]">· streaming</span>
            )}
          </div>
        </div>

        {draggable && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Drag handle: use pointer or arrow keys to move assistant window"
            title="Drag window or press Arrow keys to move"
            onKeyDown={onDragKeyDown}
            className="cs-drag-handle hidden h-6 w-6 shrink-0 items-center justify-center rounded border focus-visible:outline-none sm:flex"
          >
            <GripHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        )}
      </div>

      <AssistantWindowControls
        displayMode={displayMode}
        dockSide={dockSide}
        edgeSnapEnabled={edgeSnapEnabled}
        magneticDockEnabled={magneticDockEnabled}
        historyOpen={historyOpen}
        settingsOpen={settingsOpen}
        onNewConversation={onNewConversation}
        onToggleHistory={onToggleHistory}
        onToggleSettings={onToggleSettings}
        onDock={onDock}
        onUndock={onUndock}
        onToggleEdgeSnap={onToggleEdgeSnap}
        onToggleMagneticDock={onToggleMagneticDock}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onFullscreen={onFullscreen}
        onResetPosition={onResetPosition}
        onClose={onClose}
      />
    </header>
  );
}
