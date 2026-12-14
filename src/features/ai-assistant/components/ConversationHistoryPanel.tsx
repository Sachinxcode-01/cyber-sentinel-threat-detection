'use client';

import { useState } from 'react';
import { EyeOff, MessageSquare, Plus, Search, Trash2, X } from 'lucide-react';
import type { AssistantConversation } from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface ConversationHistoryPanelProps {
  conversations: AssistantConversation[];
  activeConversationId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onClose?: () => void;
}

export function ConversationHistoryPanel({
  conversations,
  activeConversationId,
  onSelect,
  onNew,
  onDelete,
  onClearAll,
  onClose,
}: ConversationHistoryPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = conversations.filter((conv) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      conv.title.toLowerCase().includes(q) ||
      conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex h-full flex-col border-b border-[#162325] bg-[#060D0F]">
      <div className="flex items-center justify-between gap-2 border-b border-[#142224] px-3 py-2">
        <span className="text-[11px] font-semibold tracking-wider text-[#9A9E9F] uppercase">
          Conversations ({conversations.length})
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onNew}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#1E3B3E] bg-[#0D1E20] px-2 py-1 text-[10.5px] font-medium text-[#37E5DB] hover:border-[#19C0BA]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>New</span>
          </button>
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              title="Clear all conversations"
              aria-label="Clear all conversations"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#1B2C2F] text-[#8A9496] hover:border-[#4A1C20] hover:text-[#FCA5A5]"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close conversation history"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#1B2C2F] text-[#8A9496] hover:text-[#FBFBFB]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-[#142224] px-3 py-2">
        <div className="flex items-center gap-1.5 rounded-md border border-[#19292B] bg-[#04090A] px-2 py-1">
          <Search className="h-3 w-3 text-[#7D8587]" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter threads..."
            aria-label="Filter conversation threads"
            className="cs-thread-filter w-full bg-transparent text-[11px] text-[#FBFBFB] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="py-4 text-center text-[11px] text-[#7D8587]">No matching conversations.</p>
        ) : (
          filtered.map((conv) => {
            const active = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                className={cn(
                  'group flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors',
                  active
                    ? 'border-[#1E3B3E] bg-[#102426] text-[#FBFBFB]'
                    : 'border-transparent bg-[#081012] text-[#B8C0C1] hover:border-[#192B2E]',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(conv.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 text-left"
                >
                  {conv.temporary ? (
                    <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#37E5DB]" aria-hidden="true" />
                  ) : (
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium">{conv.title}</p>
                    <p className="text-[10px] text-[#7D8587]">
                      {conv.messages.length} message{conv.messages.length === 1 ? '' : 's'}
                      {conv.temporary ? ' · Temp' : ''}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(conv.id)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="cursor-pointer rounded p-1 text-[#7D8587] opacity-75 hover:text-[#FCA5A5] hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
