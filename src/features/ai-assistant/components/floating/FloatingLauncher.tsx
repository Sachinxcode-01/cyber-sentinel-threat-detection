'use client';

import { useRef } from 'react';
import { motion } from 'motion/react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { ASSISTANT_WINDOW_DEFAULTS } from '@/features/ai-assistant/config/assistant-layout.config';
import { useDraggable } from '@/features/ai-assistant/hooks/useDraggable';
import type { Point2D, ViewportSize } from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface FloatingLauncherProps {
  position: Point2D;
  viewport: ViewportSize;
  isStreaming: boolean;
  unreadCount: number;
  edgeSnapEnabled: boolean;
  reducedMotion: boolean;
  onCommitPosition: (pos: Point2D) => void;
  onOpen: () => void;
}

export function FloatingLauncher({
  position,
  viewport,
  isStreaming,
  unreadCount,
  edgeSnapEnabled,
  reducedMotion,
  onCommitPosition,
  onOpen,
}: FloatingLauncherProps) {
  const launcherRef = useRef<HTMLButtonElement>(null);
  const size = ASSISTANT_WINDOW_DEFAULTS.launcherSize;

  const { handlePointerDown, handleDragKeyDown, consumeDidDrag } = useDraggable({
    targetRef: launcherRef,
    position,
    elementSize: { width: size, height: size },
    viewport,
    reserveMobileBottom: true,
    edgeSnapEnabled,
    magneticDockEnabled: false,
    reducedMotion,
    onCommit: onCommitPosition,
  });

  return (
    <button
      ref={launcherRef}
      type="button"
      data-testid="floating-assistant-launcher"
      aria-label="Open CyberSentinel AI Assistant (drag to move or use arrow keys)"
      title="CyberSentinel AI Assistant — Click to open, drag to move"
      onPointerDown={handlePointerDown}
      onClick={() => {
        if (consumeDidDrag()) return;
        onOpen();
      }}
      onKeyDown={(e) => {
        if (
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown'
        ) {
          handleDragKeyDown(e);
        }
      }}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
      className={cn(
        'cs-grab-surface fixed top-0 left-0 z-45 flex touch-none items-center justify-center rounded-full border border-[#1E4749] bg-[#061114]/95 shadow-[0_0_24px_rgba(25,192,186,0.28),0_10px_28px_rgba(0,0,0,0.72)] backdrop-blur-md transition-[border-color,box-shadow] hover:border-[#37E5DB] hover:shadow-[0_0_32px_rgba(55,229,219,0.42)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB]',
      )}
    >
      {!reducedMotion && (
        <motion.span
          aria-hidden="true"
          animate={
            isStreaming
              ? { scale: [1, 1.32, 1], opacity: [0.45, 0.9, 0.45] }
              : { scale: [1, 1.18, 1], opacity: [0.22, 0.48, 0.22] }
          }
          transition={{ duration: isStreaming ? 1.2 : 3.0, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-1 rounded-full bg-[#19C0BA]/25 blur-sm"
        />
      )}

      <CyberSentinelLogo size={28} aria-hidden="true" className="relative z-10" />

      {isStreaming && (
        <span
          aria-label="Streaming response in progress"
          className="absolute -top-0.5 -right-0.5 z-20 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#020607] bg-[#37E5DB]"
        >
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#020607]" />
        </span>
      )}

      {!isStreaming && unreadCount > 0 && (
        <span
          aria-label={`${unreadCount} unread assistant reply`}
          className="absolute -top-1 -right-1 z-20 flex min-w-4.5 items-center justify-center rounded-full border border-[#020607] bg-[#37E5DB] px-1 text-[10px] font-bold text-[#020607]"
        >
          {unreadCount}
        </span>
      )}
    </button>
  );
}
