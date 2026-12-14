'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  History,
  Maximize2,
  Minimize2,
  Minus,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import type {
  AssistantDisplayMode,
  AssistantDockSide,
} from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface AssistantWindowControlsProps {
  displayMode: AssistantDisplayMode;
  dockSide: AssistantDockSide;
  edgeSnapEnabled: boolean;
  magneticDockEnabled: boolean;
  historyOpen: boolean;
  settingsOpen: boolean;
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

const ICON_BTN_CLASS =
  'flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#9A9E9F] transition-colors hover:border-[#1E3B3E] hover:bg-[#0D1B1E] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]';

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] text-[#E6EBEB] transition-colors hover:bg-[#132728] hover:text-[#37E5DB] focus-visible:bg-[#132728] focus-visible:text-[#37E5DB] focus-visible:outline-none';

export function AssistantWindowControls({
  displayMode,
  dockSide,
  edgeSnapEnabled,
  magneticDockEnabled,
  historyOpen,
  settingsOpen,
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
}: AssistantWindowControlsProps) {
  const [dockMenuOpen, setDockMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dockMenuOpen) return;
    const handlePointerDown = (e: globalThis.PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setDockMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDockMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dockMenuOpen]);

  return (
    <div data-no-drag="true" className="relative flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={onNewConversation}
        aria-label="New conversation"
        title="New conversation"
        className={ICON_BTN_CLASS}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleHistory}
        aria-label="Conversation history"
        aria-pressed={historyOpen}
        title="Conversation history"
        className={cn(ICON_BTN_CLASS, historyOpen && 'border-[#1E3B3E] bg-[#102426] text-[#37E5DB]')}
      >
        <History className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleSettings}
        aria-label="Model and provider settings"
        aria-pressed={settingsOpen}
        title="Model & provider settings"
        className={cn(ICON_BTN_CLASS, settingsOpen && 'border-[#1E3B3E] bg-[#102426] text-[#37E5DB]')}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>

      <div ref={menuContainerRef} className="relative">
        <button
          type="button"
          onClick={() => setDockMenuOpen((prev) => !prev)}
          aria-label="Dock position and layout options"
          aria-haspopup="menu"
          aria-expanded={dockMenuOpen}
          title="Dock & layout options"
          className={cn(
            ICON_BTN_CLASS,
            'w-auto gap-0.5 px-1',
            (displayMode === 'docked' || dockMenuOpen) &&
              'border-[#1E3B3E] bg-[#102426] text-[#37E5DB]',
          )}
        >
          {displayMode === 'docked' && dockSide === 'left' ? (
            <PanelLeft className="h-3.5 w-3.5" />
          ) : (
            <PanelRight className="h-3.5 w-3.5" />
          )}
          <ChevronDown className="h-2.5 w-2.5" />
        </button>

        {dockMenuOpen && (
          <div
            role="menu"
            aria-label="Dock position and layout options"
            className="absolute top-full right-0 z-40 mt-1.5 w-54 rounded-lg border border-[#1C292B] bg-[#0B1113] p-1 shadow-[0_14px_34px_rgba(0,0,0,0.85)]"
          >
            <p className="px-2.5 py-1 text-[10px] font-medium tracking-wider text-[#8A9496] uppercase">
              Window &amp; Docking
            </p>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDockMenuOpen(false);
                onDock('left');
              }}
              className={MENU_ITEM_CLASS}
            >
              <span className="inline-flex items-center gap-2">
                <PanelLeft className="h-3.5 w-3.5 text-[#19C0BA]" />
                <span>Dock to Left Edge</span>
              </span>
              {displayMode === 'docked' && dockSide === 'left' && (
                <span className="text-[10px] text-[#37E5DB]">Active</span>
              )}
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDockMenuOpen(false);
                onDock('right');
              }}
              className={MENU_ITEM_CLASS}
            >
              <span className="inline-flex items-center gap-2">
                <PanelRight className="h-3.5 w-3.5 text-[#19C0BA]" />
                <span>Dock to Right Edge</span>
              </span>
              {displayMode === 'docked' && dockSide === 'right' && (
                <span className="text-[10px] text-[#37E5DB]">Active</span>
              )}
            </button>

            {displayMode === 'docked' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setDockMenuOpen(false);
                  onUndock();
                }}
                className={MENU_ITEM_CLASS}
              >
                <span className="inline-flex items-center gap-2">
                  <Square className="h-3.5 w-3.5 text-[#19C0BA]" />
                  <span>Undock to Floating Window</span>
                </span>
              </button>
            )}

            <div className="my-1 h-px bg-[#182426]" role="separator" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDockMenuOpen(false);
                onToggleEdgeSnap();
              }}
              className={MENU_ITEM_CLASS}
            >
              <span>Edge Snapping</span>
              <span className="text-[10px] text-[#37E5DB]">{edgeSnapEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDockMenuOpen(false);
                onToggleMagneticDock();
              }}
              className={MENU_ITEM_CLASS}
            >
              <span>Magnetic Docking</span>
              <span className="text-[10px] text-[#37E5DB]">
                {magneticDockEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <div className="my-1 h-px bg-[#182426]" role="separator" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDockMenuOpen(false);
                onResetPosition();
              }}
              className={MENU_ITEM_CLASS}
            >
              <span className="inline-flex items-center gap-2">
                <RotateCcw className="h-3.5 w-3.5 text-[#19C0BA]" />
                <span>Reset Chatbot Layout</span>
              </span>
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onResetPosition}
        aria-label="Reset position"
        title="Reset window position & size"
        className={ICON_BTN_CLASS}
      >
        <RotateCcw className="h-3 w-3" />
      </button>

      <button
        type="button"
        onClick={onMinimize}
        aria-label="Minimize assistant"
        title="Minimize to floating orb"
        className={ICON_BTN_CLASS}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleMaximize}
        aria-label={displayMode === 'expanded' ? 'Switch to compact size' : 'Maximize chat window'}
        title={displayMode === 'expanded' ? 'Compact chat' : 'Expanded chat'}
        className={ICON_BTN_CLASS}
      >
        {displayMode === 'expanded' ? (
          <Minimize2 className="h-3.5 w-3.5" />
        ) : (
          <Maximize2 className="h-3.5 w-3.5" />
        )}
      </button>

      <button
        type="button"
        onClick={onFullscreen}
        aria-label="Expand to full-screen workspace"
        title="Full-screen AI workspace"
        className={ICON_BTN_CLASS}
      >
        <Square className="h-3 w-3" />
      </button>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close assistant window"
        title="Close window"
        className="flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#9A9E9F] transition-colors hover:border-[#4A1C20] hover:bg-[#2B1215] hover:text-[#FCA5A5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
