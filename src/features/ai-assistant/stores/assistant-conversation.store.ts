import { create } from 'zustand';
import {
  ASSISTANT_LIMITS,
  type AssistantProviderPreference,
} from '@/config/assistant.config';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangPreviewText, defangText } from '@/core/security/safe-url';
import { ASSISTANT_HISTORY_STORAGE_PREFIX } from '@/features/ai-assistant/config/assistant-layout.config';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import type {
  AssistantConversation,
  AssistantMessage,
  AssistantPageContextMeta,
  ProviderStatusMap,
} from '@/features/ai-assistant/types/assistant-window.types';
import type {
  AssistantAttachmentInput,
  AssistantContextScope,
} from '@/features/assistant/schemas/assistant.schema';
import type {
  AssistantAssessmentCard,
  AssistantCitation,
  AssistantToolCallRecord,
} from '@/services/assistant/assistant.service';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

let activeAbortController: AbortController | null = null;
let sequenceCounter = 0;

function nextId(prefix: string): string {
  sequenceCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequenceCounter}`;
}

function createEmptyConversation(temporary = false): AssistantConversation {
  const now = new Date().toISOString();
  return {
    id: nextId('conv'),
    title: temporary ? 'Temporary Chat' : 'New Security Session',
    createdAt: now,
    updatedAt: now,
    messages: [],
    temporary,
  };
}

function canPersistConversations(): boolean {
  if (typeof window === 'undefined') return false;
  const compliance = useComplianceStore.getState();
  if (!compliance.hydrated) {
    compliance.hydrate();
  }
  return Boolean(useComplianceStore.getState().cookiePreferences.preferences);
}

const MAX_PERSISTED_MESSAGE_CHARS = 8_000;

function sanitizeConversationForPersistence(conv: AssistantConversation): AssistantConversation {
  return {
    ...conv,
    messages: conv.messages
      .filter((m) => !m.streaming)
      .slice(-24)
      .map((m) => ({
        ...m,
        content: defangText(redactSensitiveText(m.content)).slice(0, MAX_PERSISTED_MESSAGE_CHARS),
        attachments: m.attachments?.map((a) => ({
          id: a.id,
          name: defangPreviewText(redactSensitiveText(a.name)),
          kind: a.kind,
          mimeType: a.mimeType,
          sizeBytes: a.sizeBytes,
        })),
      })),
  };
}

function saveAccountConversations(accountKey: string, conversations: AssistantConversation[]): void {
  if (typeof window === 'undefined') return;
  if (!canPersistConversations()) return;
  try {
    const persistable = conversations
      .filter((c) => !c.temporary && c.messages.length > 0)
      .slice(0, 15)
      .map(sanitizeConversationForPersistence);
    window.localStorage.setItem(
      `${ASSISTANT_HISTORY_STORAGE_PREFIX}${accountKey}`,
      JSON.stringify(persistable),
    );
  } catch {
    // Ignore storage errors safely.
  }
}

function loadAccountConversations(accountKey: string): AssistantConversation[] {
  if (typeof window === 'undefined') return [];
  if (!canPersistConversations()) return [];
  try {
    const raw = window.localStorage.getItem(`${ASSISTANT_HISTORY_STORAGE_PREFIX}${accountKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AssistantConversation =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as AssistantConversation).id === 'string' &&
          Array.isArray((item as AssistantConversation).messages),
      )
      .slice(0, 15);
  } catch {
    return [];
  }
}

function deriveConversationTitle(text: string): string {
  const clean = defangPreviewText(redactSensitiveText(text)).replace(/\s+/g, ' ').trim();
  if (!clean) return 'Security Session';
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
}

interface AssistantConversationState {
  accountKey: string;
  isAuthenticated: boolean;
  conversations: AssistantConversation[];
  activeConversationId: string;
  draftInput: string;
  attachments: AssistantAttachmentInput[];
  preferredProvider: AssistantProviderPreference;
  preferredModel: string;
  consent: boolean;
  contextScope: AssistantContextScope;
  temporaryChat: boolean;
  providerStatus: ProviderStatusMap | null;
  providerLoading: boolean;
  isStreaming: boolean;
  unreadCount: number;
  errorMsg: string | null;
  historyPanelOpen: boolean;

  setDraftInput: (value: string) => void;
  addAttachment: (attachment: AssistantAttachmentInput) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  setPreferredProvider: (provider: AssistantProviderPreference) => void;
  setPreferredModel: (model: string) => void;
  setConsent: (consent: boolean) => void;
  setContextScope: (scope: AssistantContextScope) => void;
  setTemporaryChat: (temporary: boolean) => void;
  setHistoryPanelOpen: (open: boolean) => void;
  clearUnread: () => void;
  clearError: () => void;
  fetchProviderStatus: () => Promise<void>;
  syncAccount: (userId: string | null) => void;

  createNewConversation: () => void;
  selectConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  clearCurrentConversation: () => void;
  clearAllConversations: () => void;

  sendMessage: (
    textToSend: string,
    options?: {
      pageContext?: AssistantPageContextMeta;
      contextOverride?: AssistantContextScope;
    },
  ) => Promise<void>;
  stopGeneration: () => void;
  regenerateLastResponse: (pageContext?: AssistantPageContextMeta) => Promise<void>;
}

const initialConv = createEmptyConversation(false);

export const useAssistantConversationStore = create<AssistantConversationState>((set, get) => ({
  accountKey: 'guest',
  isAuthenticated: false,
  conversations: [initialConv],
  activeConversationId: initialConv.id,
  draftInput: '',
  attachments: [],
  preferredProvider: 'auto',
  preferredModel: 'gemini-3.5-flash-lite',
  consent: false,
  contextScope: 'current-page',
  temporaryChat: false,
  providerStatus: null,
  providerLoading: false,
  isStreaming: false,
  unreadCount: 0,
  errorMsg: null,
  historyPanelOpen: false,

  setDraftInput: (draftInput) => set({ draftInput }),

  addAttachment: (attachment) =>
    set((state) => {
      if (state.attachments.length >= ASSISTANT_LIMITS.maxAttachmentsPerRequest) {
        return {
          errorMsg: `Maximum ${ASSISTANT_LIMITS.maxAttachmentsPerRequest} attachments allowed per message.`,
        };
      }
      return {
        attachments: [...state.attachments, attachment],
        errorMsg: null,
      };
    }),

  removeAttachment: (id) =>
    set((state) => ({
      attachments: state.attachments.filter((a) => a.id !== id),
    })),

  clearAttachments: () => set({ attachments: [] }),

  setPreferredProvider: (preferredProvider) => set({ preferredProvider }),
  setPreferredModel: (preferredModel) => set({ preferredModel }),
  setConsent: (consent) => set({ consent }),

  setContextScope: (contextScope) => {
    if (!get().isAuthenticated && contextScope === 'saved-reports') {
      set({
        contextScope: 'current-page',
        errorMsg: 'Sign in to attach saved cloud reports as context.',
      });
      return;
    }
    set({ contextScope, errorMsg: null });
  },

  setTemporaryChat: (temporaryChat) => {
    const fresh = createEmptyConversation(temporaryChat);
    set((state) => ({
      temporaryChat,
      conversations: [fresh, ...state.conversations.filter((c) => !c.temporary || c.messages.length > 0)],
      activeConversationId: fresh.id,
      errorMsg: null,
    }));
  },

  setHistoryPanelOpen: (historyPanelOpen) => set({ historyPanelOpen }),
  clearUnread: () => set({ unreadCount: 0 }),
  clearError: () => set({ errorMsg: null }),

  fetchProviderStatus: async () => {
    if (get().providerLoading) return;
    set({ providerLoading: true });
    try {
      const res = await fetch('/api/assistant', { cache: 'no-store' });
      const json = (await res.json()) as {
        success?: boolean;
        data?: { providers?: ProviderStatusMap };
      };
      if (json.success && json.data?.providers) {
        set({ providerStatus: json.data.providers });
      }
    } catch {
      // Fail quietly; local guidance always remains available.
    } finally {
      set({ providerLoading: false });
    }
  },

  syncAccount: (userId) => {
    const nextKey = userId ? `user:${userId}` : 'guest';
    const currentKey = get().accountKey;
    const isAuthenticated = Boolean(userId);

    if (nextKey === currentKey && get().isAuthenticated === isAuthenticated) {
      return;
    }

    // Cancel any active request immediately on sign-out or account switch.
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }

    const loaded = loadAccountConversations(nextKey);
    const fresh = createEmptyConversation(false);
    const nextConversations = loaded.length > 0 ? loaded : [fresh];

    set((state) => ({
      accountKey: nextKey,
      isAuthenticated,
      conversations: nextConversations,
      activeConversationId: nextConversations[0]!.id,
      draftInput: '',
      attachments: [],
      isStreaming: false,
      unreadCount: 0,
      errorMsg: null,
      contextScope:
        !isAuthenticated &&
        (state.contextScope === 'saved-reports' ||
          state.contextScope === 'scan-history' ||
          state.contextScope === 'personal-analytics')
          ? 'current-page'
          : state.contextScope,
    }));
  },

  createNewConversation: () => {
    const fresh = createEmptyConversation(get().temporaryChat);
    set((state) => ({
      conversations: [fresh, ...state.conversations],
      activeConversationId: fresh.id,
      errorMsg: null,
      historyPanelOpen: false,
    }));
  },

  selectConversation: (conversationId) => {
    const found = get().conversations.find((c) => c.id === conversationId);
    if (!found) return;
    set({
      activeConversationId: conversationId,
      errorMsg: null,
      historyPanelOpen: false,
    });
  },

  deleteConversation: (conversationId) => {
    set((state) => {
      const remaining = state.conversations.filter((c) => c.id !== conversationId);
      const nextList = remaining.length > 0 ? remaining : [createEmptyConversation(state.temporaryChat)];
      const nextActive =
        state.activeConversationId === conversationId ? nextList[0]!.id : state.activeConversationId;
      saveAccountConversations(state.accountKey, nextList);
      return {
        conversations: nextList,
        activeConversationId: nextActive,
      };
    });
  },

  clearCurrentConversation: () => {
    set((state) => {
      const updated = state.conversations.map((c) =>
        c.id === state.activeConversationId
          ? {
              ...c,
              title: c.temporary ? 'Temporary Chat' : 'New Security Session',
              messages: [],
              updatedAt: new Date().toISOString(),
            }
          : c,
      );
      saveAccountConversations(state.accountKey, updated);
      return {
        conversations: updated,
        errorMsg: null,
      };
    });
  },

  clearAllConversations: () => {
    const fresh = createEmptyConversation(get().temporaryChat);
    const key = get().accountKey;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(`${ASSISTANT_HISTORY_STORAGE_PREFIX}${key}`);
      } catch {
        // Ignore safely.
      }
    }
    set({
      conversations: [fresh],
      activeConversationId: fresh.id,
      errorMsg: null,
    });
  },

  stopGeneration: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    set((state) => {
      const updated = state.conversations.map((conv) => {
        if (conv.id !== state.activeConversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.map((m) =>
            m.streaming ? { ...m, streaming: false, stopped: true } : m,
          ),
        };
      });
      return {
        isStreaming: false,
        conversations: updated,
      };
    });
  },

  sendMessage: async (textToSend, options) => {
    const trimmed = textToSend.trim();
    if (!trimmed || get().isStreaming) return;

    const state = get();
    const activeConv =
      state.conversations.find((c) => c.id === state.activeConversationId) ??
      state.conversations[0];
    if (!activeConv) return;

    const userMsg: AssistantMessage = {
      id: nextId('u'),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
      attachments: state.attachments.map((a) => ({
        id: a.id,
        name: a.name,
        kind: a.kind,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        imageDataUrl: a.imageDataUrl,
      })),
    };

    const assistantMsgId = nextId('a');
    const placeholderAssistant: AssistantMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      streaming: true,
    };

    const nextHistoryForApi = [...activeConv.messages, userMsg]
      .filter((m) => m.content.trim().length > 0)
      .slice(-ASSISTANT_LIMITS.maxMessagesPerRequest);

    const requestAttachments = [...state.attachments];
    const targetConvId = activeConv.id;
    const isFirstTurn = activeConv.messages.length === 0;

    set((prev) => ({
      draftInput: '',
      attachments: [],
      errorMsg: null,
      isStreaming: true,
      conversations: prev.conversations.map((c) =>
        c.id === targetConvId
          ? {
              ...c,
              title: isFirstTurn ? deriveConversationTitle(trimmed) : c.title,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, userMsg, placeholderAssistant],
            }
          : c,
      ),
    }));

    const controller = new AbortController();
    activeAbortController = controller;

    try {
      const scanState = useSessionScanStore.getState();
      const workspaceState = useWorkspaceStore.getState();
      const latestScan =
        scanState.scans.find((s) => s.result.scanId === scanState.latestScanId)?.result ??
        scanState.scans[0]?.result ??
        null;

      const scope = options?.contextOverride ?? state.contextScope;
      const effectivePreference: AssistantProviderPreference =
        state.preferredProvider !== 'local' && !state.consent ? 'local' : state.preferredProvider;

      const bodyPayload: Record<string, unknown> = {
        messages: nextHistoryForApi.map((m) => ({ role: m.role, content: m.content })),
        preferredProvider: effectivePreference,
        preferredModel: state.preferredModel,
        consent: effectivePreference === 'local' ? false : state.consent,
        stream: true,
        temporaryChat: state.temporaryChat,
        contextScope: scope,
        pageContext: options?.pageContext
          ? {
              pathname: options.pageContext.pathname,
              pageTitle: options.pageContext.pageTitle,
              section: options.pageContext.section,
              summary: options.pageContext.summary,
            }
          : undefined,
        attachments: requestAttachments.length > 0 ? requestAttachments : undefined,
      };

      if (
        latestScan &&
        (scope === 'current-assessment' || scope === 'current-page')
      ) {
        bodyPayload.scanContext = {
          scanId: latestScan.scanId,
          inputType: latestScan.inputType,
          riskScore: Math.round(latestScan.riskScore),
          riskLevel: latestScan.riskLevel,
          categories: latestScan.categories.slice(0, 8),
          findingsCount: latestScan.findings.length,
          topIndicators: latestScan.findings
            .slice(0, 4)
            .map((f) => `${f.title}: ${f.description}`.slice(0, 150)),
          defangedUrls: latestScan.urlDetails.slice(0, 4).map((u) => u.rawDefanged.slice(0, 220)),
        };
      }

      if ((scope === 'scan-history' || scope === 'saved-reports') && scanState.scans.length > 0) {
        bodyPayload.historySummaries = scanState.scans.slice(0, 6).map((s) => ({
          scanId: s.result.scanId,
          inputType: s.result.inputType,
          riskScore: Math.round(s.result.riskScore),
          riskLevel: s.result.riskLevel,
          categories: s.result.categories.slice(0, 5),
          preview: s.result.analyzedContentPreview.slice(0, 150),
        }));
      }

      if (scope === 'personal-analytics') {
        const total = scanState.scans.length;
        const highRiskCount = scanState.scans.filter(
          (s) => s.result.riskLevel === 'high' || s.result.riskLevel === 'critical',
        ).length;
        const avg =
          total > 0
            ? scanState.scans.reduce((acc, s) => acc + s.result.riskScore, 0) / total
            : 0;
        bodyPayload.analyticsSummary = {
          totalScans: total,
          highRiskCount,
          averageRiskScore: Math.round(avg),
          dataMode: workspaceState.dataMode,
        };
      }

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(bodyPayload),
      });

      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          errJson?.error?.message ?? 'Unable to retrieve security guidance right now.',
        );
      }

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let finalMeta = '';
        let finalProvider = '';
        let finalModel = '';
        let finalTools: AssistantToolCallRecord[] = [];
        let finalCitations: AssistantCitation[] = [];
        let finalCards: AssistantAssessmentCard[] = [];

        const applyUpdate = (patch: Partial<AssistantMessage>) => {
          set((prev) => ({
            conversations: prev.conversations.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    updatedAt: new Date().toISOString(),
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, ...patch } : m,
                    ),
                  }
                : c,
            ),
          }));
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvt of events) {
            const lines = rawEvt.split('\n');
            let evtName = 'message';
            let dataLine = '';
            for (const line of lines) {
              if (line.startsWith('event:')) {
                evtName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;

            try {
              const payload = JSON.parse(dataLine) as Record<string, unknown>;
              if (evtName === 'tools') {
                finalTools = (payload.toolCalls as AssistantToolCallRecord[]) ?? [];
                finalCitations = (payload.citations as AssistantCitation[]) ?? [];
                finalCards = (payload.assessmentCards as AssistantAssessmentCard[]) ?? [];
                applyUpdate({
                  toolCalls: finalTools,
                  citations: finalCitations,
                  assessmentCards: finalCards,
                });
              } else if (evtName === 'delta') {
                accumulated += String(payload.text ?? '');
                applyUpdate({ content: accumulated, streaming: true });
              } else if (evtName === 'done') {
                const prov = String(payload.provider ?? 'local-guidance');
                const mod = String(payload.model ?? 'deterministic-rules');
                const fb = Boolean(payload.fallbackUsed);
                finalProvider = prov;
                finalModel = mod;
                finalMeta =
                  prov === 'local-guidance'
                    ? 'Local Deterministic Guidance'
                    : `${prov.toUpperCase()} (${mod})${fb ? ' · fallback' : ''}`;
                finalTools = (payload.toolCalls as AssistantToolCallRecord[]) ?? finalTools;
                finalCitations = (payload.citations as AssistantCitation[]) ?? finalCitations;
                finalCards = (payload.assessmentCards as AssistantAssessmentCard[]) ?? finalCards;
                applyUpdate({
                  content: accumulated,
                  meta: finalMeta,
                  provider: finalProvider,
                  model: finalModel,
                  fallbackUsed: fb,
                  toolCalls: finalTools,
                  citations: finalCitations,
                  assessmentCards: finalCards,
                  streaming: false,
                });
              } else if (evtName === 'error') {
                throw new Error(String(payload.message ?? 'Stream interrupted.'));
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && evtName === 'error') {
                throw parseErr;
              }
            }
          }
        }

        // Ensure streaming flag cleared if stream closed cleanly without explicit done event
        applyUpdate({
          content: accumulated || 'Guidance completed.',
          meta: finalMeta || undefined,
          streaming: false,
        });
      } else {
        const json = (await res.json()) as {
          success: boolean;
          data?: {
            reply: string;
            provider: string;
            model: string;
            fallbackUsed: boolean;
            toolCalls?: AssistantToolCallRecord[];
            citations?: AssistantCitation[];
            assessmentCards?: AssistantAssessmentCard[];
          };
          error?: { message?: string };
        };
        if (!json.success || !json.data) {
          throw new Error(
            json.error?.message ?? 'Unable to retrieve security guidance right now.',
          );
        }
        const metaLabel =
          json.data.provider === 'local-guidance'
            ? 'Local Deterministic Guidance'
            : `${json.data.provider.toUpperCase()} (${json.data.model})${json.data.fallbackUsed ? ' · fallback' : ''}`;

        set((prev) => ({
          conversations: prev.conversations.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content: json.data!.reply,
                          meta: metaLabel,
                          provider: json.data!.provider,
                          model: json.data!.model,
                          fallbackUsed: json.data!.fallbackUsed,
                          toolCalls: json.data!.toolCalls,
                          citations: json.data!.citations,
                          assessmentCards: json.data!.assessmentCards,
                          streaming: false,
                        }
                      : m,
                  ),
                }
              : c,
          ),
        }));
      }

      if (useAssistantLayoutStore.getState().displayMode === 'bubble') {
        set((prev) => ({ unreadCount: prev.unreadCount + 1 }));
      }
      saveAccountConversations(get().accountKey, get().conversations);
    } catch (err) {
      if (
        (err instanceof DOMException || err instanceof Error) &&
        err.name === 'AbortError'
      ) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the Cybersecurity Assistant.';
      set((prev) => ({
        errorMsg: message,
        conversations: prev.conversations.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: c.messages.filter((m) => m.id !== assistantMsgId || m.content.length > 0),
              }
            : c,
        ),
      }));
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      set({ isStreaming: false });
    }
  },

  regenerateLastResponse: async (pageContext) => {
    const state = get();
    if (state.isStreaming) return;
    const activeConv = state.conversations.find((c) => c.id === state.activeConversationId);
    if (!activeConv || activeConv.messages.length === 0) return;

    const lastUserIdx = [...activeConv.messages]
      .reverse()
      .findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualUserIdx = activeConv.messages.length - 1 - lastUserIdx;
    const lastUserMessage = activeConv.messages[actualUserIdx];
    if (!lastUserMessage) return;

    set((prev) => ({
      conversations: prev.conversations.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              messages: c.messages.slice(0, actualUserIdx),
            }
          : c,
      ),
    }));

    await get().sendMessage(lastUserMessage.content, { pageContext });
  },
}));
