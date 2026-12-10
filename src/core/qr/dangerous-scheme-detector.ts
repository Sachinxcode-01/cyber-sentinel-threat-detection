/**
 * Dangerous URI scheme detection for QR payloads (§21, §38).
 *
 * Decoded payloads are inert data. Schemes that can execute code, exfiltrate
 * data, or trigger device actions are flagged and never launched.
 */

export interface DangerousSchemeAssessment {
  scheme: string | null;
  isDangerous: boolean;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'none';
  reason: string;
}

const CRITICAL_SCHEMES = new Set([
  'javascript',
  'data',
  'vbscript',
  'file',
  'blob',
]);

const HIGH_RISK_SCHEMES = new Set([
  'intent',
  'android-app',
  'intent-filter',
]);

const ACTION_SCHEMES = new Set([
  'tel',
  'sms',
  'smsto',
  'mailto',
  'upi',
  'payto',
  'bitcoin',
  'ethereum',
  'wifi',
  'market',
  'geo',
  'maps',
  'facetime',
  'skype',
  'whatsapp',
  'tg',
  'ssh',
  'ftp',
  'magnet',
]);

export function extractScheme(payload: string): string | null {
  const match = payload.trim().match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
  return match ? match[1]!.toLowerCase() : null;
}

export function assessScheme(payload: string): DangerousSchemeAssessment {
  const scheme = extractScheme(payload);
  if (!scheme) {
    return { scheme: null, isDangerous: false, severity: 'none', reason: 'No URI scheme present; treated as plain text.' };
  }
  if (CRITICAL_SCHEMES.has(scheme)) {
    return {
      scheme,
      isDangerous: true,
      severity: 'critical',
      reason: `Payload uses the "${scheme}:" scheme which can execute script or load local resources. Never open this code's destination automatically.`,
    };
  }
  if (HIGH_RISK_SCHEMES.has(scheme)) {
    return {
      scheme,
      isDangerous: true,
      severity: 'high',
      reason: `Payload uses the "${scheme}:" scheme which can launch Android intents/apps. CyberSentinel will not launch it.`,
    };
  }
  if (scheme === 'http' || scheme === 'https') {
    return { scheme, isDangerous: false, severity: 'none', reason: 'Standard web scheme; destination is still analyzed, never auto-opened.' };
  }
  if (ACTION_SCHEMES.has(scheme)) {
    return {
      scheme,
      isDangerous: false,
      severity: 'medium',
      reason: `Payload uses the "${scheme}:" action scheme. CyberSentinel shows it as inert text and will not perform the action.`,
    };
  }
  return {
    scheme,
    isDangerous: true,
    severity: 'high',
    reason: `Payload uses the unsupported "${scheme}:" scheme. CyberSentinel treats it as inert data and will not launch it.`,
  };
}

export function isSafeWebUrl(payload: string): boolean {
  const scheme = extractScheme(payload);
  return scheme === 'http' || scheme === 'https';
}
