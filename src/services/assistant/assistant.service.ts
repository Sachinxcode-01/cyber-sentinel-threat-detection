import {
  ASSISTANT_MODEL_CATALOG,
  getAssistantServerConfig,
  type AssistantProviderId,
  type AssistantProviderPreference,
} from '@/config/assistant.config';
import type { RiskLevel } from '@/core/detection/types';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangPreviewText, defangText } from '@/core/security/safe-url';
import type { AssistantRequest } from '@/features/assistant/schemas/assistant.schema';
import {
  AssistantProviderError,
  callGeminiProvider,
  callOllamaProvider,
  callOpenAIProvider,
  callOpenRouterProvider,
  streamProviderCompletion,
  type ProviderImageAttachment,
} from '@/services/assistant/providers.server';
import { executeLocalScan } from '@/services/scan/scan.service';

export interface AssistantToolCallRecord {
  id: string;
  toolName:
    | 'threat_scanner'
    | 'page_context_inspector'
    | 'authorized_history_reader'
    | 'emergency_protocol_lookup';
  status: 'completed' | 'skipped';
  summary: string;
}

export interface AssistantCitation {
  id: string;
  label: string;
  source: string;
  href?: string;
}

export interface AssistantAssessmentCard {
  scanId: string;
  riskScore: number;
  riskLevel: RiskLevel;
  categories: string[];
  findingsCount: number;
  topIndicators: string[];
  defangedUrls: string[];
  recommendations: string[];
  targetRoute: string;
}

export interface AssistantResponsePayload {
  reply: string;
  provider: AssistantProviderId | 'local-guidance';
  model: string;
  fallbackUsed: boolean;
  redactedApplied: boolean;
  toolCalls: AssistantToolCallRecord[];
  citations: AssistantCitation[];
  assessmentCards: AssistantAssessmentCard[];
}

function sanitizeConversation(messages: AssistantRequest['messages']) {
  return messages.map((m) => ({
    role: m.role,
    content: defangText(redactSensitiveText(m.content)),
  }));
}

function resolveScannerRoute(categories: string[], inputType: string): string {
  if (categories.includes('digital-arrest')) return '/scan/digital-arrest';
  if (inputType === 'apk') return '/scan/application';
  if (inputType === 'url') return '/scan/url';
  if (categories.includes('phishing')) return '/scan/phishing';
  return '/scan';
}

function runAssistantSecurityTools(
  rawLatestPrompt: string,
  input: AssistantRequest,
): {
  toolCalls: AssistantToolCallRecord[];
  citations: AssistantCitation[];
  assessmentCards: AssistantAssessmentCard[];
  toolContextText: string;
} {
  const toolCalls: AssistantToolCallRecord[] = [];
  const citations: AssistantCitation[] = [];
  const assessmentCards: AssistantAssessmentCard[] = [];
  const contextLines: string[] = [];

  const lower = rawLatestPrompt.toLowerCase();
  const hasUrl = /https?:\/\/|hxxps?:\/\/|\b[a-z0-9-]+\.(?:com|in|org|net|xyz|top|tk|click|link|apk)\b/i.test(
    rawLatestPrompt,
  );
  const looksScannableText =
    hasUrl ||
    /\b(otp|kyc|anydesk|teamviewer|apk|arrest|warrant|cbi|customs|parcel|upi|verify|suspended|blocked|phish|scan|analyze|check this)\b/i.test(
      lower,
    );

  // 1. Deterministic Security Scanner Tool Call
  const docExcerpts = (input.attachments ?? [])
    .map((a) => a.textExcerpt?.trim())
    .filter((v): v is string => Boolean(v))
    .join('\n');
  const candidateForScan = [rawLatestPrompt, docExcerpts].filter(Boolean).join('\n').trim();

  if (looksScannableText && candidateForScan.length >= 8) {
    const scanOutcome = executeLocalScan({
      content: candidateForScan.slice(0, 4000),
      mode: 'unified',
      inputType: 'auto',
    });

    if (scanOutcome.status === 'success') {
      const r = scanOutcome.result;
      const topIndicators = r.findings.slice(0, 4).map((f) => `${f.title}: ${defangPreviewText(f.description)}`);
      const defangedUrls = r.urlDetails.slice(0, 4).map((u) => u.rawDefanged);
      const recommendations = r.recommendations.slice(0, 3).map((rec) => rec.title);
      const targetRoute = resolveScannerRoute(r.categories, r.inputType);

      assessmentCards.push({
        scanId: r.scanId,
        riskScore: Math.round(r.riskScore),
        riskLevel: r.riskLevel,
        categories: r.categories,
        findingsCount: r.findings.length,
        topIndicators,
        defangedUrls,
        recommendations,
        targetRoute,
      });

      toolCalls.push({
        id: `tool-scan-${r.scanId}`,
        toolName: 'threat_scanner',
        status: 'completed',
        summary: `Deterministic scan scored ${Math.round(r.riskScore)}/100 (${r.riskLevel}) with ${r.findings.length} indicator(s).`,
      });

      citations.push({
        id: 'cit-cs-engine',
        label: `CyberSentinel Rule Engine v${r.rulesVersion}`,
        source: 'Local Deterministic Detection Pipeline',
        href: targetRoute,
      });

      contextLines.push(
        `Tool threat_scanner result: riskScore=${Math.round(r.riskScore)}/100, riskLevel=${r.riskLevel}, categories=[${r.categories.join(', ')}], findings=${r.findings.length}, indicators=[${topIndicators.join(' | ')}].`,
      );
    }
  }

  // 2. Page Context Inspector Tool
  if (input.contextScope !== 'general' && input.pageContext) {
    const safePath = defangPreviewText(redactSensitiveText(input.pageContext.pathname));
    const safeTitle = defangPreviewText(redactSensitiveText(input.pageContext.pageTitle));
    const safeSummary = input.pageContext.summary
      ? defangPreviewText(redactSensitiveText(input.pageContext.summary))
      : '';
    toolCalls.push({
      id: 'tool-page-context',
      toolName: 'page_context_inspector',
      status: 'completed',
      summary: `Scoped to ${safeTitle} (${safePath}).`,
    });
    contextLines.push(
      `Active page context: route=${safePath}, title="${safeTitle}"${safeSummary ? `, summary="${safeSummary}"` : ''}.`,
    );
  }

  // 3. Current Assessment / History / Analytics Scopes
  if (input.scanContext && (input.contextScope === 'current-assessment' || input.contextScope === 'current-page')) {
    const categories = input.scanContext.categories.slice(0, 6).join(', ') || 'none';
    const indicators = (input.scanContext.topIndicators ?? [])
      .map((i) => defangPreviewText(redactSensitiveText(i)))
      .join(' | ');
    contextLines.push(
      `Attached redacted scan summary: riskScore=${input.scanContext.riskScore}/100, riskLevel=${input.scanContext.riskLevel}, categories=[${categories}], findingsCount=${input.scanContext.findingsCount}${indicators ? `, topIndicators=[${indicators}]` : ''}.`,
    );
  }

  if (
    (input.contextScope === 'scan-history' || input.contextScope === 'saved-reports') &&
    input.historySummaries?.length
  ) {
    const summaryText = input.historySummaries
      .slice(0, 6)
      .map(
        (item) =>
          `${item.inputType}:${item.riskScore}/100(${item.riskLevel}) [${item.categories.join(',')}] "${defangPreviewText(redactSensitiveText(item.preview))}"`,
      )
      .join(' ; ');
    toolCalls.push({
      id: 'tool-history-reader',
      toolName: 'authorized_history_reader',
      status: 'completed',
      summary: `Loaded ${input.historySummaries.length} redacted assessment summary record(s).`,
    });
    contextLines.push(`Authorized redacted history summaries: ${summaryText}`);
  }

  if (input.contextScope === 'personal-analytics' && input.analyticsSummary) {
    const a = input.analyticsSummary;
    contextLines.push(
      `Authorized analytics summary: mode=${a.dataMode}, totalScans=${a.totalScans}, highRiskCount=${a.highRiskCount}, averageRiskScore=${Math.round(a.averageRiskScore)}/100.`,
    );
  }

  // 4. Document attachments (redacted)
  const docNotes = (input.attachments ?? [])
    .filter((a) => a.kind === 'document' && a.textExcerpt)
    .map(
      (a) =>
        `Attachment "${defangPreviewText(redactSensitiveText(a.name))}" (${a.mimeType}): ${defangText(redactSensitiveText(a.textExcerpt ?? '')).slice(0, 1200)}`,
    );
  if (docNotes.length > 0) {
    contextLines.push(`Redacted document attachment excerpts:\n${docNotes.join('\n')}`);
  }

  // 5. Emergency citations if coercion / fraud / emergency page
  if (
    lower.includes('digital arrest') ||
    lower.includes('police') ||
    lower.includes('cbi') ||
    lower.includes('customs') ||
    lower.includes('1930') ||
    lower.includes('fraud') ||
    input.pageContext?.pathname === '/emergency'
  ) {
    toolCalls.push({
      id: 'tool-emergency-lookup',
      toolName: 'emergency_protocol_lookup',
      status: 'completed',
      summary: 'Attached official India Cybercrime Helpline 1930 & cybercrime.gov.in protocol.',
    });
    citations.push(
      {
        id: 'cit-1930',
        label: 'India National Cybercrime Helpline (1930)',
        source: 'I4C / Ministry of Home Affairs',
        href: '/emergency',
      },
      {
        id: 'cit-awareness',
        label: 'CyberSentinel Awareness & Defense Guides',
        source: 'CyberSentinel Knowledge Base',
        href: '/awareness',
      },
    );
  }

  return {
    toolCalls,
    citations,
    assessmentCards,
    toolContextText: contextLines.join('\n') || 'No additional workspace context attached.',
  };
}

function buildLocalDeterministicGuidance(
  userPrompt: string,
  input: AssistantRequest,
  assessmentCards: AssistantAssessmentCard[],
): string {
  const lower = userPrompt.toLowerCase();
  const lines: string[] = [];

  const card = assessmentCards[0];
  if (card) {
    lines.push(
      `### CyberSentinel Local Assessment (${card.riskScore}/100 · ${card.riskLevel.toUpperCase()})`,
      '',
      `- **Categories:** ${card.categories.join(', ') || 'general'}`,
      `- **Indicators detected:** ${card.findingsCount}`,
    );
    if (card.defangedUrls.length > 0) {
      lines.push(`- **Defanged URLs:** \`${card.defangedUrls.join('`, `')}\``);
    }
    if (card.topIndicators.length > 0) {
      lines.push('', '**Key Findings:**', ...card.topIndicators.map((i) => `- ${i}`));
    }
    if (card.recommendations.length > 0) {
      lines.push('', '**Recommended Actions:**', ...card.recommendations.map((r) => `- ${r}`));
    }
    lines.push('');
  }

  if (
    lower.includes('digital arrest') ||
    lower.includes('police') ||
    lower.includes('cbi') ||
    lower.includes('customs') ||
    input.pageContext?.pathname === '/scan/digital-arrest'
  ) {
    lines.push(
      '### Digital Arrest / Authority Impersonation Guidance (Local Mode)',
      '- Disconnect the call or video session immediately. Law enforcement agencies do not conduct arrests, issue warrants, or demand "verification transfers" over WhatsApp, Skype, or phone calls.',
      '- Do not transfer money, share Aadhaar/PAN photos, or install screen-sharing apps.',
      '- Call India Cybercrime Helpline **1930** immediately if money or sensitive documents were shared, and file a report at `cybercrime.gov.in`.',
      '- Use `/scan/digital-arrest` for structured coercion indicator scoring.',
    );
    return lines.join('\n');
  }

  if (
    lower.includes('apk') ||
    lower.includes('permission') ||
    lower.includes('android') ||
    lower.includes('anydesk') ||
    input.pageContext?.pathname.startsWith('/scan/application')
  ) {
    lines.push(
      '### Suspicious Application / Android Permission Guidance (Local Mode)',
      '- Do not install `.apk` files shared over WhatsApp, Telegram, or SMS, and disable "Install unknown apps".',
      '- High-risk combinations include `BIND_ACCESSIBILITY_SERVICE`, `READ_SMS`, `RECEIVE_SMS`, `SYSTEM_ALERT_WINDOW`, and `REQUEST_INSTALL_PACKAGES`.',
      '- Uninstall remote-access tools (AnyDesk, TeamViewer, QuickSupport) if an unknown caller requested them.',
      '- Inspect APK manifests locally in `/scan/application` without executing the binary.',
    );
    return lines.join('\n');
  }

  if (
    lower.includes('url') ||
    lower.includes('link') ||
    lower.includes('http') ||
    lower.includes('kyc') ||
    lower.includes('otp') ||
    input.pageContext?.pathname === '/scan/url' ||
    input.pageContext?.pathname === '/scan/phishing'
  ) {
    lines.push(
      '### Suspicious Link / Phishing Guidance (Local Mode)',
      '- Do not open the link, enter credentials, or share any OTP, PIN, or UPI approval.',
      '- Check for lookalike domains, Punycode (`xn--`), shortened URLs, or urgent credential prompts.',
      '- Inspect the link structure safely using `/scan/url` or `/scan/phishing` (links remain defanged and zero-fetch).',
      '- Contact your bank directly through the official app or number on the back of your card.',
    );
    return lines.join('\n');
  }

  if (input.contextScope === 'personal-analytics' && input.analyticsSummary) {
    const a = input.analyticsSummary;
    lines.push(
      '### Personal Analytics Summary (Local Mode)',
      `- **Data Mode:** ${a.dataMode === 'sample' ? 'Illustrative Sample Mode' : 'Live In-Memory Session'}`,
      `- **Total Scans:** ${a.totalScans}`,
      `- **High / Critical Findings:** ${a.highRiskCount}`,
      `- **Average Risk Score:** ${Math.round(a.averageRiskScore)}/100`,
    );
    return lines.join('\n');
  }

  if (
    (input.contextScope === 'scan-history' || input.contextScope === 'saved-reports') &&
    input.historySummaries?.length
  ) {
    lines.push(
      '### Authorized Scan History Overview (Local Mode)',
      '| Type | Risk Score | Level | Categories |',
      '| --- | --- | --- | --- |',
      ...input.historySummaries
        .slice(0, 6)
        .map(
          (h) =>
            `| ${h.inputType.toUpperCase()} | ${Math.round(h.riskScore)}/100 | ${h.riskLevel} | ${h.categories.join(', ') || 'general'} |`,
        ),
    );
    return lines.join('\n');
  }

  lines.push(
    '### CyberSentinel Local Guidance (No external AI provider active)',
    '- Verify unexpected urgent requests independently using official apps or websites rather than links or numbers inside the message.',
    '- Never share OTPs, banking PINs, passwords, or remote screen control.',
    '- Run suspicious messages, URLs, or APKs through `/scan` for deterministic risk scoring, and report active financial fraud on Helpline **1930** or `cybercrime.gov.in`.',
  );
  return lines.join('\n');
}

const BILLING_COOLDOWN_MS = 10 * 60_000;
const TRANSIENT_COOLDOWN_MS = 60_000;
const providerCooldownUntil = new Map<AssistantProviderId, number>();

export function resetAssistantProviderCooldowns(): void {
  providerCooldownUntil.clear();
}

function isAssistantProviderCoolingDown(provider: AssistantProviderId): boolean {
  const until = providerCooldownUntil.get(provider);
  if (!until) return false;
  if (Date.now() >= until) {
    providerCooldownUntil.delete(provider);
    return false;
  }
  return true;
}

function recordAssistantProviderFailure(provider: AssistantProviderId, err: unknown): void {
  if (err instanceof AssistantProviderError) {
    if (err.httpStatus === 402 || err.httpStatus === 429) {
      providerCooldownUntil.set(provider, Date.now() + BILLING_COOLDOWN_MS);
      return;
    }
    if (err.isTimeout || (err.httpStatus !== undefined && err.httpStatus >= 500)) {
      providerCooldownUntil.set(provider, Date.now() + TRANSIENT_COOLDOWN_MS);
    }
    return;
  }
  if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
    providerCooldownUntil.set(provider, Date.now() + TRANSIENT_COOLDOWN_MS);
  }
}

function resolveProviderOrder(preference: AssistantProviderPreference): AssistantProviderId[] {
  const cfg = getAssistantServerConfig();
  const ordered: AssistantProviderId[] = [];

  if (preference === 'local') return [];
  if (preference !== 'auto') {
    if (cfg[preference].configured) ordered.push(preference);
    return ordered;
  }

  for (const id of ['gemini', 'openrouter', 'openai', 'ollama'] as const) {
    if (cfg[id].configured && !isAssistantProviderCoolingDown(id)) {
      ordered.push(id);
    }
  }
  return ordered;
}

function extractImageAttachments(input: AssistantRequest): ProviderImageAttachment[] {
  if (!input.attachments?.length) return [];
  const images: ProviderImageAttachment[] = [];
  for (const att of input.attachments) {
    if (att.kind !== 'image' || !att.imageDataUrl) continue;
    const commaIdx = att.imageDataUrl.indexOf(',');
    if (commaIdx === -1) continue;
    const base64Data = att.imageDataUrl.slice(commaIdx + 1);
    if (
      att.mimeType === 'image/png' ||
      att.mimeType === 'image/jpeg' ||
      att.mimeType === 'image/webp'
    ) {
      images.push({ mimeType: att.mimeType, base64Data });
    }
  }
  return images;
}

async function invokeProvider(
  provider: AssistantProviderId,
  messages: AssistantRequest['messages'],
  systemContext: string,
  signal?: AbortSignal,
  modelOverride?: string,
  images?: ProviderImageAttachment[],
) {
  const options = { modelOverride, images };
  if (provider === 'gemini') return callGeminiProvider(messages, systemContext, signal, options);
  if (provider === 'openrouter')
    return callOpenRouterProvider(messages, systemContext, signal, options);
  if (provider === 'openai') return callOpenAIProvider(messages, systemContext, signal, options);
  return callOllamaProvider(messages, systemContext, signal, options);
}

export async function generateAssistantGuidance(
  input: AssistantRequest,
  signal?: AbortSignal,
): Promise<AssistantResponsePayload> {
  const sanitizedMessages = sanitizeConversation(input.messages);
  const latestUserText = sanitizedMessages[sanitizedMessages.length - 1]?.content ?? '';
  const rawLatest = input.messages[input.messages.length - 1]?.content ?? latestUserText;

  const toolBundle = runAssistantSecurityTools(rawLatest, input);
  const systemContext = toolBundle.toolContextText;

  if (input.preferredProvider === 'local' || !input.consent) {
    return {
      reply: buildLocalDeterministicGuidance(latestUserText, input, toolBundle.assessmentCards),
      provider: 'local-guidance',
      model: 'deterministic-rules',
      fallbackUsed: false,
      redactedApplied: true,
      toolCalls: toolBundle.toolCalls,
      citations: toolBundle.citations,
      assessmentCards: toolBundle.assessmentCards,
    };
  }

  const order = resolveProviderOrder(input.preferredProvider);
  if (order.length === 0) {
    return {
      reply: buildLocalDeterministicGuidance(latestUserText, input, toolBundle.assessmentCards),
      provider: 'local-guidance',
      model: 'deterministic-rules',
      fallbackUsed: true,
      redactedApplied: true,
      toolCalls: toolBundle.toolCalls,
      citations: toolBundle.citations,
      assessmentCards: toolBundle.assessmentCards,
    };
  }

  const images = extractImageAttachments(input);

  for (let i = 0; i < order.length; i += 1) {
    const provider = order[i];
    if (!provider) continue;
    try {
      const catalogMatch =
        i === 0 &&
        input.preferredModel &&
        ASSISTANT_MODEL_CATALOG.some(
          (m) => m.provider === provider && m.id === input.preferredModel,
        )
          ? input.preferredModel
          : undefined;
      const result = await invokeProvider(
        provider,
        sanitizedMessages,
        systemContext,
        signal,
        catalogMatch,
        images,
      );
      return {
        reply: defangText(result.reply),
        provider: result.provider,
        model: result.model,
        fallbackUsed: i > 0,
        redactedApplied: true,
        toolCalls: toolBundle.toolCalls,
        citations: toolBundle.citations,
        assessmentCards: toolBundle.assessmentCards,
      };
    } catch (err) {
      recordAssistantProviderFailure(provider, err);
      // Fall through cleanly to next configured provider or local deterministic guidance.
    }
  }

  return {
    reply: buildLocalDeterministicGuidance(latestUserText, input, toolBundle.assessmentCards),
    provider: 'local-guidance',
    model: 'deterministic-rules',
    fallbackUsed: true,
    redactedApplied: true,
    toolCalls: toolBundle.toolCalls,
    citations: toolBundle.citations,
    assessmentCards: toolBundle.assessmentCards,
  };
}

/**
 * Streams assistant tokens in real time from the first healthy configured provider,
 * falling back cleanly before any token is emitted if a provider fails or is cooling down.
 */
export async function streamAssistantGuidance(
  input: AssistantRequest,
  callbacks: {
    onTools?: (meta: {
      toolCalls: AssistantToolCallRecord[];
      citations: AssistantCitation[];
      assessmentCards: AssistantAssessmentCard[];
    }) => void;
    onDelta: (chunk: string) => void;
  },
  signal?: AbortSignal,
): Promise<Omit<AssistantResponsePayload, 'reply'> & { reply: string }> {
  const sanitizedMessages = sanitizeConversation(input.messages);
  const latestUserText = sanitizedMessages[sanitizedMessages.length - 1]?.content ?? '';
  const rawLatest = input.messages[input.messages.length - 1]?.content ?? latestUserText;

  const toolBundle = runAssistantSecurityTools(rawLatest, input);
  callbacks.onTools?.({
    toolCalls: toolBundle.toolCalls,
    citations: toolBundle.citations,
    assessmentCards: toolBundle.assessmentCards,
  });

  const emitLocal = (fallbackUsed: boolean): AssistantResponsePayload => {
    const reply = buildLocalDeterministicGuidance(
      latestUserText,
      input,
      toolBundle.assessmentCards,
    );
    callbacks.onDelta(reply);
    return {
      reply,
      provider: 'local-guidance',
      model: 'deterministic-rules',
      fallbackUsed,
      redactedApplied: true,
      toolCalls: toolBundle.toolCalls,
      citations: toolBundle.citations,
      assessmentCards: toolBundle.assessmentCards,
    };
  };

  if (input.preferredProvider === 'local' || !input.consent) {
    return emitLocal(false);
  }

  const order = resolveProviderOrder(input.preferredProvider);
  if (order.length === 0) {
    return emitLocal(true);
  }

  const images = extractImageAttachments(input);

  for (let i = 0; i < order.length; i += 1) {
    const provider = order[i];
    if (!provider) continue;
    let emittedAny = false;
    let pendingTail = '';
    const flushChunk = (text: string, final = false) => {
      const combined = pendingTail + text;
      if (!combined) return;
      if (final) {
        pendingTail = '';
        emittedAny = true;
        callbacks.onDelta(defangText(combined));
        return;
      }
      // Hold back trailing non-whitespace token so URLs split across SSE chunks are still defanged.
      const lastBreak = Math.max(
        combined.lastIndexOf(' '),
        combined.lastIndexOf('\n'),
        combined.lastIndexOf('\t'),
      );
      if (lastBreak === -1) {
        pendingTail = combined;
        return;
      }
      const ready = combined.slice(0, lastBreak + 1);
      pendingTail = combined.slice(lastBreak + 1);
      if (ready) {
        emittedAny = true;
        callbacks.onDelta(defangText(ready));
      }
    };
    try {
      const catalogMatch =
        i === 0 &&
        input.preferredModel &&
        ASSISTANT_MODEL_CATALOG.some(
          (m) => m.provider === provider && m.id === input.preferredModel,
        )
          ? input.preferredModel
          : undefined;
      const result = await streamProviderCompletion(
        provider,
        sanitizedMessages,
        toolBundle.toolContextText,
        (chunk) => flushChunk(chunk, false),
        signal,
        { modelOverride: catalogMatch, images },
      );
      flushChunk('', true);
      return {
        reply: defangText(result.reply),
        provider: result.provider,
        model: result.model,
        fallbackUsed: i > 0,
        redactedApplied: true,
        toolCalls: toolBundle.toolCalls,
        citations: toolBundle.citations,
        assessmentCards: toolBundle.assessmentCards,
      };
    } catch (err) {
      recordAssistantProviderFailure(provider, err);
      if (emittedAny) {
        if (pendingTail) {
          callbacks.onDelta(defangText(pendingTail));
          pendingTail = '';
        }
        return {
          reply: '',
          provider,
          model: input.preferredModel ?? 'stream-interrupted',
          fallbackUsed: i > 0,
          redactedApplied: true,
          toolCalls: toolBundle.toolCalls,
          citations: toolBundle.citations,
          assessmentCards: toolBundle.assessmentCards,
        };
      }
    }
  }

  return emitLocal(true);
}
