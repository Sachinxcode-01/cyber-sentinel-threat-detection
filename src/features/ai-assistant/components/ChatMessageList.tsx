'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  FileText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { MarkdownMessage } from '@/features/ai-assistant/components/MarkdownMessage';
import { ToolResultCard } from '@/features/ai-assistant/components/ToolResultCard';
import type {
  AssistantMessage,
  AssistantPageContextMeta,
} from '@/features/ai-assistant/types/assistant-window.types';
import { cn } from '@/lib/utils';

interface ChatMessageListProps {
  messages: AssistantMessage[];
  isStreaming: boolean;
  errorMsg: string | null;
  pageContext: AssistantPageContextMeta;
  temporaryChat?: boolean;
  reducedMotion?: boolean;
  compact?: boolean;
  onQuickPrompt: (prompt: string) => void;
  onRegenerate: () => void;
  onDismissError: () => void;
}

export function ChatMessageList({
  messages,
  isStreaming,
  errorMsg,
  pageContext,
  temporaryChat = false,
  reducedMotion = false,
  compact = false,
  onQuickPrompt,
  onRegenerate,
  onDismissError,
}: ChatMessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const lastMessageContent = messages[messages.length - 1]?.content ?? '';

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, lastMessageContent, isStreaming]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 64;
  };

  const handleCopy = (turn: AssistantMessage) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(turn.content);
    setCopiedId(turn.id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === turn.id ? null : prev));
    }, 1800);
  };

  const handleToggleSpeech = (turn: AssistantMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speakingId === turn.id) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
        return;
      }
      window.speechSynthesis.cancel();
      const plain = turn.content.replace(/[`*_#>|]/g, ' ').replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(plain.slice(0, 2000));
      utterance.rate = 1;
      utterance.onend = () => setSpeakingId((curr) => (curr === turn.id ? null : curr));
      utterance.onerror = () => setSpeakingId((curr) => (curr === turn.id ? null : curr));
      setSpeakingId(turn.id);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
    }
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      role="log"
      aria-live="polite"
      aria-label="CyberSentinel AI conversation messages"
      className={cn(
        'min-h-0 flex-1 space-y-3 overflow-y-auto select-text',
        compact ? 'px-3 py-2.5' : 'px-4 py-3.5',
      )}
    >
      {messages.length === 0 ? (
        <div className="flex min-h-full flex-col items-center justify-center py-4 text-center">
          <div className="relative mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#1E3B3E] bg-[#081517]">
            {!reducedMotion && (
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.7, 0.35] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-[#19C0BA]/20 blur-sm"
              />
            )}
            <CyberSentinelLogo size={26} aria-hidden="true" className="relative z-10" />
          </div>

          <p className="text-[13px] font-medium text-[#FBFBFB]">
            CyberSentinel AI · {pageContext.pageTitle}
          </p>
          <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-[#8A9496]">
            {pageContext.summary}
          </p>

          {temporaryChat && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#233B3E] bg-[#0B1719] px-2.5 py-0.5 text-[10px] text-[#37E5DB]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Temporary Chat Active — Not saved to history
            </span>
          )}

          <div className="mt-3.5 flex w-full max-w-md flex-col gap-1.5">
            {pageContext.suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isStreaming}
                onClick={() => onQuickPrompt(prompt)}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#1A2D30] bg-[#081214] px-3 py-2 text-left text-[11.5px] text-[#D2DADB] transition-colors hover:border-[#19C0BA] hover:bg-[#0D1C1F] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <span className="line-clamp-2">{prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        messages.map((turn) => {
          const isUser = turn.role === 'user';
          const isLatestAssistant = !isUser && turn.id === lastAssistantId;
          return (
            <motion.article
              key={turn.id}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.16 }}
              className={cn(
                'rounded-xl border p-3',
                isUser
                  ? 'ml-5 border-[#1E3B3E] bg-[#0E2022] text-[#FBFBFB]'
                  : 'mr-3 border-[#172628] bg-[#071012] text-[#D7E0E1]',
              )}
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#7D8587]">
                <div className="flex items-center gap-1.5">
                  {!isUser && <Bot className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />}
                  <span className="font-semibold tracking-wide uppercase text-[#9A9E9F]">
                    {isUser ? 'You' : 'CyberSentinel AI'}
                  </span>
                  {turn.meta && (
                    <span className="rounded border border-[#182B2E] bg-[#0A1618] px-1.5 py-0.5 font-mono text-[9.5px] text-[#19C0BA]">
                      {turn.meta}
                    </span>
                  )}
                  {turn.stopped && (
                    <span className="rounded border border-[#4A3219] bg-[#241A0C] px-1.5 py-0.5 text-[9.5px] text-[#FBBF24]">
                      Stopped
                    </span>
                  )}
                </div>

                {!isUser && !turn.streaming && turn.content && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleSpeech(turn)}
                      aria-label={speakingId === turn.id ? 'Stop read aloud' : 'Read response aloud'}
                      title={speakingId === turn.id ? 'Stop speaking' : 'Read aloud'}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#192B2D] bg-[#0A1416] px-1.5 py-0.5 text-[10px] text-[#9A9E9F] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                    >
                      {speakingId === turn.id ? (
                        <VolumeX className="h-2.5 w-2.5 text-[#37E5DB]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-2.5 w-2.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(turn)}
                      aria-label="Copy assistant response"
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#192B2D] bg-[#0A1416] px-1.5 py-0.5 text-[10px] text-[#9A9E9F] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                    >
                      {copiedId === turn.id ? (
                        <>
                          <Check className="h-2.5 w-2.5 text-[#37E5DB]" aria-hidden="true" />
                          <span className="text-[#37E5DB]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    {isLatestAssistant && !isStreaming && (
                      <button
                        type="button"
                        onClick={onRegenerate}
                        aria-label="Regenerate response"
                        title="Regenerate response"
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#192B2D] bg-[#0A1416] px-1.5 py-0.5 text-[10px] text-[#9A9E9F] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                      >
                        <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {turn.attachments && turn.attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {turn.attachments.map((att) =>
                    att.kind === 'image' && att.imageDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={att.id}
                        src={att.imageDataUrl}
                        alt={att.name}
                        className="h-14 w-14 rounded-md border border-[#1E3B3E] object-cover"
                      />
                    ) : (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1 rounded border border-[#1B2F32] bg-[#071214] px-2 py-1 text-[10.5px] text-[#B8C4C5]"
                      >
                        <FileText className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                        <span className="max-w-36 truncate">{att.name}</span>
                      </span>
                    ),
                  )}
                </div>
              )}

              {isUser ? (
                <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap">{turn.content}</p>
              ) : (
                <>
                  {turn.content ? (
                    <MarkdownMessage content={turn.content} />
                  ) : (
                    <div className="flex items-center gap-2 py-1 text-[11.5px] text-[#8A9496]">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#37E5DB]" />
                      <span>Analyzing security signals…</span>
                    </div>
                  )}

                  {turn.streaming && turn.content && (
                    <span
                      aria-hidden="true"
                      className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-[#37E5DB] align-middle"
                    />
                  )}

                  <ToolResultCard
                    toolCalls={turn.toolCalls}
                    assessmentCards={turn.assessmentCards}
                    citations={turn.citations}
                    reducedMotion={reducedMotion}
                  />
                </>
              )}
            </motion.article>
          );
        })
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2 text-[11.5px] text-[#FCA5A5]"
        >
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={onDismissError}
            className="cursor-pointer text-[10.5px] underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
