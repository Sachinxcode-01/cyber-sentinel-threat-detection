'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Minimize2,
  PanelRight,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';
import { ChatComposer } from '@/features/ai-assistant/components/ChatComposer';
import { ChatMessageList } from '@/features/ai-assistant/components/ChatMessageList';
import { ContextSelector } from '@/features/ai-assistant/components/ContextSelector';
import { ConversationHistoryPanel } from '@/features/ai-assistant/components/ConversationHistoryPanel';
import { ModelSelector } from '@/features/ai-assistant/components/ModelSelector';
import { useViewportBounds } from '@/features/ai-assistant/hooks/useViewportBounds';
import { useAssistantConversationStore } from '@/features/ai-assistant/stores/assistant-conversation.store';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import { resolveAssistantPageContext } from '@/features/ai-assistant/utils/page-context';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

const QUICK_SCENARIOS = [
  {
    label: 'Digital Arrest Video Call',
    prompt:
      'Someone claiming to be from Cyber Crime Police is on a WhatsApp video call saying my Aadhaar was used in money laundering and wants me to stay on camera. What should I do?',
  },
  {
    label: 'Suspicious KYC SMS',
    prompt:
      'I received an SMS saying my bank KYC expires tonight with a shortened link asking for my debit card and OTP. How do I verify safely?',
  },
  {
    label: 'Unknown APK File',
    prompt:
      'A delivery agent asked me to install a .apk file on Android to update my address and also asked for AnyDesk. Is this safe?',
  },
  {
    label: 'Clicked Phishing Link',
    prompt:
      'I accidentally opened a suspicious link and entered my password. What immediate containment steps should I take?',
  },
] as const;

interface AssistantWorkspaceViewProps {
  variant?: 'page' | 'fullscreen';
}

export function AssistantWorkspaceView({ variant = 'page' }: AssistantWorkspaceViewProps) {
  const pathname = usePathname();
  const bounds = useViewportBounds();
  const hasActiveScan = useSessionScanStore((s) => s.scans.length > 0);
  const pageContext = useMemo(() => resolveAssistantPageContext(pathname), [pathname]);

  const layout = useAssistantLayoutStore();
  const conversation = useAssistantConversationStore();

  const activeConversation = useMemo(
    () =>
      conversation.conversations.find((c) => c.id === conversation.activeConversationId) ??
      conversation.conversations[0],
    [conversation.conversations, conversation.activeConversationId],
  );

  const isOverlay = variant === 'fullscreen';

  useEffect(() => {
    if (!isOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        layout.setDisplayMode('expanded', bounds.viewport);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bounds.viewport, isOverlay, layout]);

  return (
    <div
      data-testid={isOverlay ? 'fullscreen-assistant-workspace' : 'dedicated-assistant-workspace'}
      role={isOverlay ? 'dialog' : undefined}
      aria-modal={isOverlay ? 'true' : undefined}
      aria-label={isOverlay ? 'CyberSentinel AI Full-Screen Workspace' : undefined}
      className={cn(
        'flex flex-col bg-[#020607] text-[#FBFBFB]',
        isOverlay ? 'fixed inset-0 z-65 h-dvh w-full overflow-hidden' : 'mx-auto w-full max-w-6xl px-4 py-6 md:px-6',
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3',
          isOverlay ? 'border-b border-[#162325] bg-[#050B0D] px-4 py-3 md:px-6' : 'mb-5',
        )}
      >
        <div className="flex items-center gap-3">
          <CyberSentinelLogo size={28} aria-hidden="true" />
          <div>
            <h1 className={cn(isOverlay ? 'text-[16px] font-semibold' : 'cs-title-page')}>
              CyberSentinel AI Security Workspace
            </h1>
            <p className="text-[11.5px] text-[#8A9496]">
              Unified multi-provider security triage, tool-assisted scanning, and automatic secret
              redaction.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/emergency"
            onClick={() => {
              if (isOverlay) layout.minimizeToBubble();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Helpline 1930</span>
          </Link>

          <button
            type="button"
            onClick={() => layout.resetLayout(bounds.viewport)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] text-[#B8C0C1] hover:border-[#19C0BA] hover:text-[#37E5DB]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Chatbot Layout</span>
          </button>

          {isOverlay && (
            <>
              <button
                type="button"
                onClick={() => layout.dockTo(layout.dockSide)}
                className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] text-[#B8C0C1] hover:border-[#19C0BA] hover:text-[#37E5DB] md:inline-flex"
              >
                <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dock Panel</span>
              </button>
              <button
                type="button"
                onClick={() => layout.setDisplayMode('expanded', bounds.viewport)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#102426] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:border-[#37E5DB]"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit Full Screen</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div
        className={cn(
          'grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12',
          isOverlay ? 'p-4 md:p-5' : '',
        )}
      >
        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto lg:col-span-4">
          <section className="cs-card h-64 overflow-hidden" aria-label="Conversation history">
            <ConversationHistoryPanel
              conversations={conversation.conversations}
              activeConversationId={conversation.activeConversationId}
              onSelect={conversation.selectConversation}
              onNew={conversation.createNewConversation}
              onDelete={conversation.deleteConversation}
              onClearAll={conversation.clearAllConversations}
            />
          </section>

          <section className="cs-card space-y-3 p-4" aria-label="Provider, model, and privacy controls">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <h2 className="cs-card-title text-[13.5px]">Provider, Model &amp; Privacy</h2>
            </div>

            <ModelSelector
              preferredProvider={conversation.preferredProvider}
              preferredModel={conversation.preferredModel}
              providerStatus={conversation.providerStatus}
              consent={conversation.consent}
              onProviderChange={conversation.setPreferredProvider}
              onModelChange={conversation.setPreferredModel}
              onConsentChange={conversation.setConsent}
            />

            <div className="flex items-start gap-1.5 rounded-lg border border-[#172628] bg-[#080F11] p-2.5 text-[10.5px] text-[#8A9496]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
              <span>
                OTPs, passwords, tokens, and email local parts are scrubbed automatically before any
                provider call.
              </span>
            </div>
          </section>

          <section className="cs-card p-4" aria-label="Quick security scenarios">
            <h2 className="cs-card-title mb-2.5 text-[13px]">Quick Scenarios</h2>
            <div className="flex flex-col gap-1.5">
              {QUICK_SCENARIOS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={conversation.isStreaming}
                  onClick={() => void conversation.sendMessage(item.prompt, { pageContext })}
                  className="cursor-pointer rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-left text-[11.5px] text-[#D2DADB] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>
        </aside>

        <section
          className={cn(
            'cs-card flex min-h-0 flex-col overflow-hidden lg:col-span-8',
            isOverlay ? 'h-full' : 'h-[72vh] min-h-135',
          )}
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#162325] bg-[#060E10] px-4 py-2.5">
            <ContextSelector
              value={conversation.contextScope}
              isAuthenticated={conversation.isAuthenticated}
              pageContext={pageContext}
              hasActiveScan={hasActiveScan}
              onChange={conversation.setContextScope}
            />

            {(activeConversation?.messages.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={conversation.clearCurrentConversation}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#1C292B] bg-[#0B1113] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:border-[#4A1C20] hover:text-[#FCA5A5]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear Thread</span>
              </button>
            )}
          </div>

          <ChatMessageList
            messages={activeConversation?.messages ?? []}
            isStreaming={conversation.isStreaming}
            errorMsg={conversation.errorMsg}
            pageContext={pageContext}
            temporaryChat={conversation.temporaryChat}
            reducedMotion={bounds.reducedMotion}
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
            keyboardInset={bounds.keyboardInset}
            onChange={conversation.setDraftInput}
            onSend={() => void conversation.sendMessage(conversation.draftInput, { pageContext })}
            onStop={conversation.stopGeneration}
            onAddAttachment={conversation.addAttachment}
            onRemoveAttachment={conversation.removeAttachment}
            onToggleTemporary={conversation.setTemporaryChat}
          />
        </section>
      </div>
    </div>
  );
}
