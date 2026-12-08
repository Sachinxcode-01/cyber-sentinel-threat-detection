import {
  getAssistantServerConfig,
  type AssistantProviderId,
  type AssistantProviderPreference,
} from '@/config/assistant.config';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangPreviewText } from '@/core/security/safe-url';
import type { AssistantRequest } from '@/features/assistant/schemas/assistant.schema';
import {
  callGeminiProvider,
  callOllamaProvider,
  callOpenAIProvider,
  callOpenRouterProvider,
} from '@/services/assistant/providers.server';

export interface AssistantResponsePayload {
  reply: string;
  provider: AssistantProviderId | 'local-guidance';
  model: string;
  fallbackUsed: boolean;
  redactedApplied: boolean;
}

function sanitizeConversation(messages: AssistantRequest['messages']) {
  return messages.map((m) => ({
    role: m.role,
    content: defangPreviewText(redactSensitiveText(m.content)),
  }));
}

function buildScanSystemContext(scanContext: AssistantRequest['scanContext']): string {
  if (!scanContext) {
    return 'No active scan summary attached.';
  }
  const categories = scanContext.categories.slice(0, 6).join(', ') || 'none';
  return `Attached redacted scan summary: riskScore=${scanContext.riskScore}/100, riskLevel=${scanContext.riskLevel}, categories=[${categories}], findingsCount=${scanContext.findingsCount}.`;
}

function buildLocalDeterministicGuidance(userPrompt: string): string {
  const lower = userPrompt.toLowerCase();

  if (lower.includes('digital arrest') || lower.includes('police') || lower.includes('cbi') || lower.includes('customs')) {
    return [
      'Digital Arrest / Authority Impersonation Guidance (Local Mode):',
      '- Disconnect the call or video session immediately. Law enforcement agencies do not conduct arrests, issue warrants, or demand "verification transfers" over WhatsApp, Skype, or phone calls.',
      '- Do not transfer money, share Aadhaar/PAN photos, or install screen-sharing apps.',
      '- Call India Cybercrime Helpline 1930 immediately if money or sensitive documents were shared, and file a report at cybercrime.gov.in.',
      '- You can paste the message transcript into /scan/digital-arrest for offline indicator scoring.',
    ].join('\n');
  }

  if (lower.includes('apk') || lower.includes('app') || lower.includes('install') || lower.includes('anydesk')) {
    return [
      'Suspicious Application / APK Guidance (Local Mode):',
      '- Do not install APK files sent over WhatsApp, Telegram, or SMS, and revoke "Install unknown apps" permission.',
      '- Uninstall remote-access tools (AnyDesk, TeamViewer, QuickSupport) if an unknown caller asked you to install them.',
      '- Inspect the APK metadata or lure text in /scan/application without executing the file.',
    ].join('\n');
  }

  if (lower.includes('url') || lower.includes('link') || lower.includes('http') || lower.includes('kyc') || lower.includes('otp')) {
    return [
      'Suspicious Link / Phishing Guidance (Local Mode):',
      '- Do not open the link, enter credentials, or share any OTP/PIN/UPI approval.',
      '- Inspect the link structure safely without visiting it using the URL Scanner at /scan/url or the Phishing Scanner at /scan/phishing.',
      '- Contact your bank or service provider directly using the official number on the back of your card or official app.',
    ].join('\n');
  }

  return [
    'CyberSentinel Local Guidance (No external AI provider active):',
    '- Verify unexpected urgent requests independently using official apps or websites rather than links or numbers inside the message.',
    '- Never share OTPs, banking PINs, passwords, or remote screen control.',
    '- Run suspicious messages or links through /scan for deterministic risk scoring, and report active financial fraud on Helpline 1930 or cybercrime.gov.in.',
  ].join('\n');
}

function resolveProviderOrder(
  preference: AssistantProviderPreference,
): AssistantProviderId[] {
  const cfg = getAssistantServerConfig();
  const ordered: AssistantProviderId[] = [];

  if (preference === 'local') return [];
  if (preference !== 'auto') {
    if (cfg[preference].configured) ordered.push(preference);
    return ordered;
  }

  if (cfg.gemini.configured) ordered.push('gemini');
  if (cfg.openrouter.configured) ordered.push('openrouter');
  if (cfg.openai.configured) ordered.push('openai');
  if (cfg.ollama.configured) ordered.push('ollama');
  return ordered;
}

async function invokeProvider(
  provider: AssistantProviderId,
  messages: AssistantRequest['messages'],
  systemContext: string,
  signal?: AbortSignal,
) {
  if (provider === 'gemini') return callGeminiProvider(messages, systemContext, signal);
  if (provider === 'openrouter') return callOpenRouterProvider(messages, systemContext, signal);
  if (provider === 'openai') return callOpenAIProvider(messages, systemContext, signal);
  return callOllamaProvider(messages, systemContext, signal);
}

export async function generateAssistantGuidance(
  input: AssistantRequest,
  signal?: AbortSignal,
): Promise<AssistantResponsePayload> {
  const sanitizedMessages = sanitizeConversation(input.messages);
  const latestUserText = sanitizedMessages[sanitizedMessages.length - 1]?.content ?? '';
  const systemContext = buildScanSystemContext(input.scanContext);

  if (input.preferredProvider === 'local' || !input.consent) {
    return {
      reply: buildLocalDeterministicGuidance(latestUserText),
      provider: 'local-guidance',
      model: 'deterministic-rules',
      fallbackUsed: false,
      redactedApplied: true,
    };
  }

  const order = resolveProviderOrder(input.preferredProvider);
  if (order.length === 0) {
    return {
      reply: buildLocalDeterministicGuidance(latestUserText),
      provider: 'local-guidance',
      model: 'deterministic-rules',
      fallbackUsed: true,
      redactedApplied: true,
    };
  }

  for (let i = 0; i < order.length; i += 1) {
    const provider = order[i];
    if (!provider) continue;
    try {
      const result = await invokeProvider(provider, sanitizedMessages, systemContext, signal);
      return {
        reply: result.reply,
        provider: result.provider,
        model: result.model,
        fallbackUsed: i > 0,
        redactedApplied: true,
      };
    } catch {
      // Fall through cleanly to next configured provider or local deterministic guidance.
    }
  }

  return {
    reply: buildLocalDeterministicGuidance(latestUserText),
    provider: 'local-guidance',
    model: 'deterministic-rules',
    fallbackUsed: true,
    redactedApplied: true,
  };
}
