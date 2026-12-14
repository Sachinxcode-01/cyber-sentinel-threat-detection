'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import {
  EyeOff,
  FileText,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Square,
  X,
} from 'lucide-react';
import { ASSISTANT_LIMITS } from '@/config/assistant.config';
import { redactSensitiveText } from '@/core/security/redaction';
import type { AssistantAttachmentInput } from '@/features/assistant/schemas/assistant.schema';
import { cn } from '@/lib/utils';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface ChatComposerProps {
  value: string;
  attachments: AssistantAttachmentInput[];
  isStreaming: boolean;
  temporaryChat: boolean;
  reducedMotion?: boolean;
  compact?: boolean;
  keyboardInset?: number;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onAddAttachment: (attachment: AssistantAttachmentInput) => void;
  onRemoveAttachment: (id: string) => void;
  onToggleTemporary: (next: boolean) => void;
}

const ACCEPTED_FILE_TYPES =
  'image/png,image/jpeg,image/webp,.txt,.eml,.json,.csv,.md,.log';

const ALLOWED_DOC_MIMES = new Set([
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'message/rfc822',
]);

function inferDocumentMime(
  file: File,
): 'text/plain' | 'text/csv' | 'text/markdown' | 'application/json' | 'message/rfc822' {
  if (ALLOWED_DOC_MIMES.has(file.type)) {
    return file.type as
      | 'text/plain'
      | 'text/csv'
      | 'text/markdown'
      | 'application/json'
      | 'message/rfc822';
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.eml')) return 'message/rfc822';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.md')) return 'text/markdown';
  return 'text/plain';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image attachment.'));
    reader.readAsDataURL(file);
  });
}

export function ChatComposer({
  value,
  attachments,
  isStreaming,
  temporaryChat,
  reducedMotion = false,
  compact = false,
  keyboardInset = 0,
  onChange,
  onSend,
  onStop,
  onAddAttachment,
  onRemoveAttachment,
  onToggleTemporary,
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore speech recognition stop errors.
      }
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isStreaming) return;
    onSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      if (value.trim() && !isStreaming) {
        e.preventDefault();
        onSend();
      }
    }
  };

  const handleFilePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    for (const file of files.slice(0, ASSISTANT_LIMITS.maxAttachmentsPerRequest)) {
      if (file.size > 4 * 1024 * 1024) {
        setVoiceNotice(`"${file.name}" exceeds 4 MB limit.`);
        continue;
      }
      const id = `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      if (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp') {
        try {
          const dataUrl = await readFileAsDataUrl(file);
          if (dataUrl.length > ASSISTANT_LIMITS.maxImageAttachmentDataUrlLength) {
            setVoiceNotice(`Image "${file.name}" is too large after encoding (max ~230 KB).`);
            continue;
          }
          onAddAttachment({
            id,
            name: file.name,
            kind: 'image',
            mimeType: file.type,
            sizeBytes: file.size,
            imageDataUrl: dataUrl,
          });
        } catch {
          setVoiceNotice(`Could not read "${file.name}".`);
        }
      } else {
        try {
          const rawText = await file.text();
          const redacted = redactSensitiveText(rawText).slice(
            0,
            ASSISTANT_LIMITS.maxTextAttachmentLength,
          );
          onAddAttachment({
            id,
            name: file.name,
            kind: 'document',
            mimeType: inferDocumentMime(file),
            sizeBytes: file.size,
            textExcerpt: redacted,
          });
        } catch {
          setVoiceNotice(`Could not read "${file.name}".`);
        }
      }
    }
  };

  const toggleVoiceInput = () => {
    setVoiceNotice(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors.
      }
      setIsListening(false);
      return;
    }

    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNotice('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN';
      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const transcript = event.results[i]?.[0]?.transcript;
          if (transcript) parts.push(transcript);
        }
        const spoken = parts.join(' ').trim();
        if (spoken) {
          onChange(value ? `${value.trim()} ${spoken}` : spoken);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNotice('Voice capture interrupted or microphone permission denied.');
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Unable to start microphone capture.');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={keyboardInset > 0 ? { paddingBottom: `${keyboardInset}px` } : undefined}
      className={cn(
        'shrink-0 border-t border-[#162325] bg-[#050B0D]/95',
        compact ? 'px-3 py-2' : 'px-4 py-3',
      )}
    >
      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {attachments.map((att) => (
            <span
              key={att.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1C3235] bg-[#091517] px-2 py-1 text-[10.5px] text-[#D2DADB]"
            >
              {att.kind === 'image' && att.imageDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={att.imageDataUrl}
                  alt={att.name}
                  className="h-4 w-4 rounded-xs object-cover"
                />
              ) : (
                <FileText className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
              )}
              <span className="max-w-28 truncate">{att.name}</span>
              <button
                type="button"
                onClick={() => onRemoveAttachment(att.id)}
                aria-label={`Remove ${att.name}`}
                className="cursor-pointer text-[#8A9496] hover:text-[#FCA5A5]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="mb-2 flex items-center justify-between rounded-lg border border-[#19C0BA]/50 bg-[#081A1C] px-2.5 py-1.5 text-[11px] text-[#37E5DB]"
        >
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#37E5DB]" />
            <span>Listening for voice input…</span>
          </span>
          <div className="flex items-end gap-0.5" aria-hidden="true">
            {[0.4, 0.9, 0.6, 1, 0.5].map((scale, idx) => (
              <motion.span
                key={idx}
                animate={
                  reducedMotion
                    ? { scaleY: scale }
                    : { scaleY: [0.35, scale, 0.4, 0.95, 0.35] }
                }
                transition={{
                  duration: 0.75,
                  repeat: Infinity,
                  delay: idx * 0.1,
                }}
                className="h-3.5 w-1 origin-bottom rounded-full bg-[#37E5DB]"
              />
            ))}
          </div>
        </div>
      )}

      {voiceNotice && (
        <p role="status" className="mb-1.5 text-[10.5px] text-[#FBBF24]">
          {voiceNotice}
        </p>
      )}

      <div className="cs-composer-form rounded-xl border bg-[#070E10] p-1.5">
        <label htmlFor={compact ? 'floating-assistant-input' : 'workspace-assistant-input'} className="sr-only">
          Ask CyberSentinel AI
        </label>
        <textarea
          id={compact ? 'floating-assistant-input' : 'workspace-assistant-input'}
          rows={compact ? 2 : 2}
          maxLength={ASSISTANT_LIMITS.maxMessageLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about suspicious links, messages, APK permissions, or analytics..."
          className="cs-composer-input w-full resize-none bg-transparent px-2 py-1 text-[12.5px] text-[#FBFBFB] focus:outline-none"
        />

        <div className="mt-1 flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              multiple
              onChange={(e) => void handleFilePick(e)}
              className="hidden"
              aria-label="Upload security attachment"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              aria-label="Attach image or document"
              title="Attach image or document (.txt, .eml, .json, .png, .jpg)"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#1A2B2E] bg-[#0B1416] text-[#9A9E9F] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-40"
            >
              <Paperclip className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isStreaming}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              aria-pressed={isListening}
              title={isListening ? 'Stop voice input' : 'Voice input'}
              className={cn(
                'flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-40',
                isListening
                  ? 'border-[#19C0BA] bg-[#10292B] text-[#37E5DB]'
                  : 'border-[#1A2B2E] bg-[#0B1416] text-[#9A9E9F] hover:border-[#19C0BA] hover:text-[#37E5DB]',
              )}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => onToggleTemporary(!temporaryChat)}
              aria-pressed={temporaryChat}
              title="Temporary chat (never saved to local conversation history)"
              className={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-[10.5px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                temporaryChat
                  ? 'border-[#19C0BA] bg-[#10292B] text-[#37E5DB]'
                  : 'border-[#1A2B2E] bg-[#0B1416] text-[#8A9496] hover:border-[#19C0BA] hover:text-[#D2DADB]',
              )}
            >
              <EyeOff className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Temp</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[10px] text-[#6B7577] sm:inline">
              {value.length}/{ASSISTANT_LIMITS.maxMessageLength}
            </span>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating response"
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-[#5B2227] bg-[#2B1215] px-2.5 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444]"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!value.trim()}
                aria-label="Send message"
                className="cs-send-btn inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 text-[11.5px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB] disabled:opacity-45"
              >
                <Send className="h-3 w-3" aria-hidden="true" />
                <span>Send</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
