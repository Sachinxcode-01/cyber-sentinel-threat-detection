'use client';

import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import type { ResizeDirection, WindowSize } from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface ResizableChatWindowProps {
  size: WindowSize;
  isResizing: boolean;
  startResize: (dir: ResizeDirection) => (e: PointerEvent<HTMLElement>) => void;
  handleResizeKeyDown: (dir: ResizeDirection) => (e: KeyboardEvent<HTMLElement>) => void;
  children: ReactNode;
}

const EDGE_HANDLES: Array<{
  dir: ResizeDirection;
  label: string;
  className: string;
  keyboard?: boolean;
}> = [
  {
    dir: 'n',
    label: 'Resize top edge',
    className: 'top-0 right-3 left-3 h-1.5 cursor-ns-resize',
  },
  {
    dir: 's',
    label: 'Resize bottom edge',
    className: 'right-3 bottom-0 left-3 h-1.5 cursor-ns-resize',
    keyboard: true,
  },
  {
    dir: 'e',
    label: 'Resize right edge',
    className: 'top-3 right-0 bottom-3 w-1.5 cursor-ew-resize',
    keyboard: true,
  },
  {
    dir: 'w',
    label: 'Resize left edge',
    className: 'top-3 bottom-3 left-0 w-1.5 cursor-ew-resize',
  },
  {
    dir: 'nw',
    label: 'Resize top-left corner',
    className: 'top-0 left-0 h-3 w-3 cursor-nwse-resize',
  },
  {
    dir: 'ne',
    label: 'Resize top-right corner',
    className: 'top-0 right-0 h-3 w-3 cursor-nesw-resize',
  },
  {
    dir: 'sw',
    label: 'Resize bottom-left corner',
    className: 'bottom-0 left-0 h-3 w-3 cursor-nesw-resize',
  },
  {
    dir: 'se',
    label: 'Resize bottom-right corner',
    className: 'right-0 bottom-0 h-3.5 w-3.5 cursor-nwse-resize',
    keyboard: true,
  },
];

export function ResizableChatWindow({
  size,
  isResizing,
  startResize,
  handleResizeKeyDown,
  children,
}: ResizableChatWindowProps) {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl">
      {children}

      {EDGE_HANDLES.map((h) => (
        <div
          key={h.dir}
          data-no-drag="true"
          data-resize-handle={h.dir}
          role="separator"
          aria-label={h.label}
          aria-orientation={h.dir === 'e' || h.dir === 'w' ? 'vertical' : 'horizontal'}
          tabIndex={h.keyboard ? 0 : -1}
          onPointerDown={startResize(h.dir)}
          onKeyDown={h.keyboard ? handleResizeKeyDown(h.dir) : undefined}
          className={cn(
            'absolute z-20 touch-none transition-colors hover:bg-[#19C0BA]/30 focus-visible:bg-[#19C0BA]/50 focus-visible:outline-none',
            h.className,
          )}
        />
      ))}

      {/* Subtle corner resize indicator */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1 bottom-1 z-10 h-2 w-2 border-r-2 border-b-2 border-[#19C0BA]/55"
      />

      {isResizing && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute top-2 right-2 z-30 rounded border border-[#1E4749] bg-[#061114]/95 px-2 py-0.5 font-mono text-[10px] text-[#37E5DB] shadow"
        >
          {size.width} × {size.height}
        </div>
      )}
    </div>
  );
}
