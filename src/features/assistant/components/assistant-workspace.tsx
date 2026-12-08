'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bot,
  Loader2,
  PhoneCall,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AssistantProviderId, AssistantProviderPreference } from '@/config/assistant.config';
import { ASSISTANT_LIMITS } from '@/config/assistant.config';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { cn } from '@/lib/utils';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
}

type ProviderStatusMap = Record<AssistantProviderId, { configured: boolean; model: string }>;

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

export function AssistantWorkspace() {
  const scans = useSessionScanStore((s) => s.scans);
  const latestScan = scans[0]?.result ?? null;

  const [providerStatus, setProviderStatus] = useState<ProviderStatusMap | null>(null);
  const [preferredProvider, setPreferredProvider] = useState<AssistantProviderPreference>('auto');
  const [consent, setConsent] = useState(false);
  const [attachScanSummary, setAttachScanSummary] = useState(true);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const turnSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/assistant', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json: { success?: boolean; data?: { providers?: ProviderStatusMap } }) => {
        if (!cancelled && json.success && json.data?.providers) {
          setProviderStatus(json.data.providers);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const hasCloudConfigured = Boolean(
    providerStatus?.gemini.configured ||
    providerStatus?.openrouter.configured ||
    providerStatus?.openai.configured ||
    providerStatus?.ollama.configured,
  );

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    turnSeqRef.current += 1;
    const userTurn: ChatTurn = {
      id: `u-${turnSeqRef.current}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userTurn].slice(-ASSISTANT_LIMITS.maxMessagesPerRequest);
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const effectivePreference: AssistantProviderPreference =
        preferredProvider !== 'local' && !consent ? 'local' : preferredProvider;

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          preferredProvider: effectivePreference,
          consent: effectivePreference === 'local' ? false : consent,
          scanContext:
            attachScanSummary && latestScan
              ? {
                  riskScore: Math.round(latestScan.riskScore),
                  riskLevel: latestScan.riskLevel,
                  categories: latestScan.categories,
                  findingsCount: latestScan.findings.length,
                }
              : undefined,
        }),
      });

      const json = (await res.json()) as {
        success: boolean;
        data?: {
          reply: string;
          provider: string;
          model: string;
          fallbackUsed: boolean;
        };
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setErrorMsg(json.error?.message ?? 'Unable to retrieve security guidance right now.');
        return;
      }

      const metaLabel =
        json.data.provider === 'local-guidance'
          ? 'Local Deterministic Guidance'
          : `${json.data.provider.toUpperCase()} (${json.data.model})${json.data.fallbackUsed ? ' · fallback' : ''}`;

      turnSeqRef.current += 1;
      const assistantTurnId = `a-${turnSeqRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantTurnId,
          role: 'assistant',
          content: json.data!.reply,
          meta: metaLabel,
        },
      ]);
    } catch {
      setErrorMsg('Network error while contacting the Cybersecurity Assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">AI Security Assistant</h1>
          <p className="cs-subtitle-page mt-1">
            Step-by-step triage for suspicious calls, phishing lures, and deceptive links with
            automatic secret redaction.
          </p>
        </div>

        <Link
          href="/emergency"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Emergency Helpline 1930</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Controls & Privacy Card */}
        <aside className="space-y-3 lg:col-span-4">
          <section className="cs-card p-4" aria-label="AI provider and privacy controls">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <h2 className="cs-card-title text-[13.5px]">Provider &amp; Privacy</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="assistant-provider-select"
                  className="mb-1 block text-[11px] font-medium text-[#C5CDCE]"
                >
                  AI routing mode
                </label>
                <select
                  id="assistant-provider-select"
                  value={preferredProvider}
                  onChange={(e) =>
                    setPreferredProvider(e.target.value as AssistantProviderPreference)
                  }
                  className="cs-auth-input h-9 w-full rounded-lg border bg-[#070D0E] px-2.5 text-[12px] text-[#FBFBFB] focus:outline-none"
                >
                  <option value="auto">Auto (Gemini → OpenRouter → OpenAI → Ollama)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="openai">OpenAI</option>
                  <option value="ollama">Ollama (Local / Cloud)</option>
                  <option value="local">Local Deterministic Rules Only</option>
                </select>
              </div>

              {providerStatus && (
                <div className="space-y-1.5 rounded-lg border border-[#172628] bg-[#080F11] p-2.5 text-[11px]">
                  <p className="text-[10px] font-medium tracking-wider text-[#7D8587] uppercase">
                    Configured Server Providers
                  </p>
                  {(['gemini', 'openrouter', 'openai', 'ollama'] as const).map((id) => (
                    <div key={id} className="flex items-center justify-between">
                      <span className="text-[#C5CDCE] capitalize">{id}</span>
                      <span
                        className={cn(
                          'cs-mono-meta text-[10.5px]',
                          providerStatus[id].configured ? 'text-[#37E5DB]' : 'text-[#7D8587]',
                        )}
                      >
                        {providerStatus[id].configured
                          ? providerStatus[id].model
                          : 'Not configured'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-start gap-2 text-[11px] leading-snug text-[#9A9E9F]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
                />
                <span>
                  Allow sending <strong>redacted</strong> prompts to configured cloud AI providers.
                  Without consent (or keys), guidance stays 100% local.
                </span>
              </label>

              {latestScan && (
                <label className="flex items-start gap-2 text-[11px] leading-snug text-[#9A9E9F]">
                  <input
                    type="checkbox"
                    checked={attachScanSummary}
                    onChange={(e) => setAttachScanSummary(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
                  />
                  <span>
                    Attach latest redacted scan summary ({Math.round(latestScan.riskScore)}/100{' '}
                    {latestScan.riskLevel})
                  </span>
                </label>
              )}

              <div className="flex items-start gap-1.5 rounded-lg border border-[#172628] bg-[#080F11] p-2.5 text-[10.5px] text-[#8A9496]">
                <ShieldCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]"
                  aria-hidden="true"
                />
                <span>
                  OTPs, passwords, tokens, and email local parts are scrubbed automatically. Never
                  paste real secrets.
                </span>
              </div>
            </div>
          </section>

          <section className="cs-card p-4" aria-label="Quick security scenarios">
            <h2 className="cs-card-title mb-2.5 text-[13px]">Quick Scenarios</h2>
            <div className="flex flex-col gap-1.5">
              {QUICK_SCENARIOS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(item.prompt)}
                  className="rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-left text-[11.5px] text-[#D2DADB] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>
        </aside>

        {/* Right Chat Workspace */}
        <section className="cs-card flex min-h-130 flex-col justify-between p-4 lg:col-span-8">
          <div className="mb-3 flex items-center justify-between border-b border-[#162325] pb-2.5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span className="text-[12.5px] font-medium text-[#ECEFEF]">
                {consent && hasCloudConfigured
                  ? 'Redacted Cloud AI + Local Fallback'
                  : 'Local Deterministic Guidance Mode'}
              </span>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#1C292B] bg-[#0B1113] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:border-[#4A1C20] hover:text-[#FCA5A5]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-label="Assistant conversation"
            className="flex-1 space-y-3 overflow-y-auto pr-1"
          >
            {messages.length === 0 ? (
              <div className="flex h-full min-h-75 flex-col items-center justify-center text-center">
                <Bot className="mb-2 h-8 w-8 text-[#19C0BA]/70" aria-hidden="true" />
                <p className="text-[13px] font-medium text-[#E6EBEB]">
                  Describe a suspicious call, link, or message
                </p>
                <p className="mt-1 max-w-md text-[11.5px] leading-relaxed text-[#8A9496]">
                  Choose a quick scenario on the left or ask a question below. For deep URL or
                  header inspection, use{' '}
                  <Link href="/scan/url" className="text-[#19C0BA] hover:underline">
                    URL Scanner
                  </Link>{' '}
                  or{' '}
                  <Link href="/scan/email" className="text-[#19C0BA] hover:underline">
                    Email Security
                  </Link>
                  .
                </p>
              </div>
            ) : (
              messages.map((turn) => (
                <article
                  key={turn.id}
                  className={cn(
                    'rounded-lg border p-3 text-[12.5px] leading-relaxed whitespace-pre-wrap',
                    turn.role === 'user'
                      ? 'ml-6 border-[#1E3B3E] bg-[#0F2123] text-[#FBFBFB]'
                      : 'mr-6 border-[#182628] bg-[#081012] text-[#D5DDDD]',
                  )}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] text-[#7D8587]">
                    <span className="font-medium uppercase">
                      {turn.role === 'user' ? 'You' : 'CyberSentinel Assistant'}
                    </span>
                    {turn.meta && <span className="cs-mono-meta text-[#19C0BA]">{turn.meta}</span>}
                  </div>
                  <p>{turn.content}</p>
                </article>
              ))
            )}
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2 text-[11.5px] text-[#FCA5A5]"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </p>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-3 flex items-end gap-2 border-t border-[#162325] pt-3"
          >
            <div className="flex-1">
              <label htmlFor="assistant-prompt-input" className="sr-only">
                Ask CyberSentinel Assistant
              </label>
              <textarea
                id="assistant-prompt-input"
                rows={2}
                maxLength={ASSISTANT_LIMITS.maxMessageLength}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe what happened or paste a redacted suspicious message..."
                className="cs-auth-input w-full resize-none rounded-lg border bg-[#070D0E] px-3 py-2 text-[12.5px] text-[#FBFBFB] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-busy={sending}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#183B3E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{sending ? 'Analyzing...' : 'Ask'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
