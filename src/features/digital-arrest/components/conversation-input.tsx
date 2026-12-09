'use client';

import { Sparkles } from 'lucide-react';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';

interface ConversationInputProps {
  showMessage: boolean;
  showTranscript: boolean;
  messageText: string;
  onMessageChange: (val: string) => void;
  transcriptText: string;
  onTranscriptChange: (val: string) => void;
  hasError?: boolean;
}

export function ConversationInput({
  showMessage,
  showTranscript,
  messageText,
  onMessageChange,
  transcriptText,
  onTranscriptChange,
  hasError = false,
}: ConversationInputProps) {
  return (
    <div className="space-y-3">
      {showMessage && (
        <div className="px-3.5 py-3">
          <label
            htmlFor="da-message-input"
            className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#C5CDCE]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2FE3DA]" aria-hidden="true" />
            <span>Suspicious Notice, Call Script, or Message</span>
          </label>
          <textarea
            id="da-message-input"
            rows={4}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={messageText}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Paste suspicious notice, warrant text, TRAI/CBI/Customs message, or threat script..."
            aria-invalid={hasError}
            className="cs-scanner-textarea min-h-24 w-full resize-y rounded-lg border border-[#142629] bg-[#060C0E] p-2.5 text-[12.5px] leading-relaxed text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          />
        </div>
      )}

      {showTranscript && (
        <div className="border-t border-[#142629] px-3.5 py-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="da-transcript-input"
              className="text-[11px] font-medium text-[#C5CDCE]"
            >
              Conversation Transcript (one line per turn, e.g.{' '}
              <span className="cs-mono-meta text-[#37E5DB]">Caller:</span> /{' '}
              <span className="cs-mono-meta text-[#37E5DB]">Recipient:</span>)
            </label>
            <span className="cs-mono-meta text-[10px] text-[#7D8587]">
              Analyzed locally · Never logged
            </span>
          </div>
          <textarea
            id="da-transcript-input"
            rows={5}
            dir="auto"
            maxLength={SCANNER_MAX_LENGTH}
            value={transcriptText}
            onChange={(e) => onTranscriptChange(e.target.value)}
            placeholder={
              'Caller: This is TRAI & CBI Crime Branch. Your Aadhaar is linked to an illegal parcel.\nCaller: Stay on Skype video call and do not inform anyone.\nRecipient: Can I verify this at my local police station?\nCaller: No, transfer Rs. 50,000 for RBI verification now or arrest warrant will execute.'
            }
            aria-invalid={hasError}
            className="cs-scanner-textarea min-h-28 w-full resize-y rounded-lg border border-[#142629] bg-[#060C0E] p-2.5 text-[12px] leading-relaxed text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          />
        </div>
      )}
    </div>
  );
}
