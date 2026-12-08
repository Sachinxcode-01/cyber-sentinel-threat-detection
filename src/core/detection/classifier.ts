import type {
  ExtractedUrlSpan,
  InputType,
  InputTypePreference,
  ScannerMode,
} from '@/core/detection/types';
import {
  EDUCATIONAL_CONTEXT_PHRASES,
  PROTECTIVE_GUIDANCE_PHRASES,
} from '@/data/scam-keywords';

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
