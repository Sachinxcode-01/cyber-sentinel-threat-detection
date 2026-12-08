import type {
  CommunicationChannel,
  ExtractedUrlSpan,
  InputType,
  InputTypePreference,
  ScannerMode,
} from '@/core/detection/types';
import {
  EDUCATIONAL_CONTEXT_PHRASES,
  PROTECTIVE_GUIDANCE_PHRASES,
} from '@/data/scam-keywords';

const EMAIL_STRUCTURE_RE =
  /(?:^|\n)\s*(?:from|to|subject|reply-to|return-path|message-id|authentication-results|received|mime-version|content-type):/i;
const WHATSAPP_CUE_RE =
  /\b(?:whatsapp|wa\.me\/|forwarded\s+many\s+times|group\s+admin|whatsapp\s+(?:video|call|support|lottery|group))\b/i;
const SMS_CUE_RE =
  /(?:^(?:[A-Z]{2}-[A-Z0-9]{4,9}|[A-Z0-9]{6}):|\b(?:dear\s+customer|a\/c\s*[x*]{2,}\d{3,4}|sms\s+alert|stop\s+to\s+opt\s+out|reply\s+stop)\b)/i;
const NOTIFICATION_CUE_RE =
  /\b(?:push\s+notification|system\s+alert|app\s+notification|alert\s+notification)\b/i;

export interface ChannelClassificationResult {
  channel: CommunicationChannel;
  source: 'auto' | 'manual';
  confidence: 'high' | 'medium' | 'low';
  reason: string;
}

export function classifyCommunicationChannel(
  original: string,
  options: {
    manualChannel?: CommunicationChannel;
    mode?: ScannerMode;
    hasEmailFields?: boolean;
  } = {},
): ChannelClassificationResult {
  if (options.manualChannel && options.manualChannel !== 'unknown') {
    return {
      channel: options.manualChannel,
      source: 'manual',
      confidence: 'high',
      reason: `User selected communication channel: ${options.manualChannel}.`,
    };
  }

  if (options.hasEmailFields || options.mode === 'email') {
    return {
      channel: 'email',
      source: options.mode === 'email' ? 'manual' : 'auto',
      confidence: 'high',
      reason: 'Structured email fields or email analysis mode provided.',
    };
  }
  if (options.mode === 'sms') {
    return {
      channel: 'sms',
      source: 'manual',
      confidence: 'high',
      reason: 'Dedicated SMS fraud analysis workspace.',
    };
  }
  if (options.mode === 'whatsapp') {
    return {
      channel: 'whatsapp',
      source: 'manual',
      confidence: 'high',
      reason: 'Dedicated WhatsApp & messaging analysis workspace.',
    };
  }

  const trimmed = original.trim();
  if (EMAIL_STRUCTURE_RE.test(trimmed)) {
    return {
      channel: 'email',
      source: 'auto',
      confidence: 'high',
      reason: 'Detected standard RFC 5322 email header fields in submission.',
    };
  }

  if (WHATSAPP_CUE_RE.test(trimmed)) {
    return {
      channel: 'whatsapp',
      source: 'auto',
      confidence: 'medium',
      reason: 'Detected messaging/WhatsApp-specific cues in submission text.',
    };
  }

  if (SMS_CUE_RE.test(trimmed) && trimmed.length <= 480) {
    return {
      channel: 'sms',
      source: 'auto',
      confidence: 'medium',
      reason: 'Detected concise SMS alert / sender-ID pattern.',
    };
  }

  if (NOTIFICATION_CUE_RE.test(trimmed)) {
    return {
      channel: 'notification',
      source: 'auto',
      confidence: 'low',
      reason: 'Detected notification phrasing.',
    };
  }

  if (/\s/.test(trimmed) && trimmed.length >= 20) {
    return {
      channel: 'unknown',
      source: 'auto',
      confidence: 'low',
      reason:
        'Channel cannot be reliably inferred from pasted text alone — select Email, SMS, WhatsApp, or General Text if known.',
    };
  }

  return {
    channel: 'unknown',
    source: 'auto',
    confidence: 'low',
    reason: 'Insufficient channel provenance in raw input.',
  };
}

const APK_URL_OR_STORE_RE =
  /(?:\.apk(?:$|[?#\s])|apkpure\.|apkmirror\.|aptoide\.|happymod\.|uptodown\.|apkcombo\.)/i;
const APK_PERMISSION_OR_META_RE =
  /\b(?:BIND_ACCESSIBILITY_SERVICE|READ_SMS|RECEIVE_SMS|SYSTEM_ALERT_WINDOW|REQUEST_INSTALL_PACKAGES|BIND_DEVICE_ADMIN|android\.permission\.|sha256\s*:|package\s*:)\b/i;

export function classifyInputType(
  original: string,
  extractedUrls: ExtractedUrlSpan[],
  preference: InputTypePreference = 'auto',
  mode: ScannerMode = 'unified',
): InputType {
  if (preference !== 'auto') {
    return preference;
  }

  if (mode === 'application') {
    return 'apk';
  }

  const trimmed = original.trim();
  const hasApkUrl = extractedUrls.some((u) => APK_URL_OR_STORE_RE.test(u.raw));
  const hasApkMeta =
    APK_PERMISSION_OR_META_RE.test(trimmed) || /\b[a-z0-9_.-]+\.apk\b/i.test(trimmed);

  if (hasApkUrl || (hasApkMeta && (extractedUrls.length > 0 || !/\s/.test(trimmed) || /android|sideload|play\s+protect|apk/i.test(trimmed)))) {
    return 'apk';
  }

  if (extractedUrls.length === 0) {
    return mode === 'url' ? 'url' : 'text';
  }

  // If the submission consists solely (or >85%) of URL(s) with no surrounding prose
  const totalUrlChars = extractedUrls.reduce((sum, u) => sum + u.raw.length, 0);
  if (extractedUrls.length === 1 && totalUrlChars >= trimmed.length * 0.85 && !/\s/.test(trimmed)) {
    return 'url';
  }

  if (extractedUrls.length > 0 && totalUrlChars < trimmed.length * 0.85) {
    return 'mixed';
  }

  return mode === 'url' ? 'url' : 'mixed';
}

export function detectProtectiveGuidance(normalized: string): boolean {
  return PROTECTIVE_GUIDANCE_PHRASES.some((re) => re.test(normalized));
}

export function detectEducationalContext(normalized: string): boolean {
  return EDUCATIONAL_CONTEXT_PHRASES.some((re) => re.test(normalized));
}
