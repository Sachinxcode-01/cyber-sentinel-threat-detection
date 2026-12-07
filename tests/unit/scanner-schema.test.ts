import { describe, expect, it } from 'vitest';
import {
  classifyInputFormat,
  SCANNER_MAX_LENGTH,
  validateScannerSubmission,
} from '@/core/detection/scanner-schema';
import {
  defangPreviewText,
  isSafeExternalHttpUrl,
  sanitizeUserText,
} from '@/core/security/input-sanitizer';

describe('input-sanitizer', () => {
  it('strips control and bidirectional override characters', () => {
    const dirty = 'hello\u0000\u202Eworld\u2066!';
    expect(sanitizeUserText(dirty)).toBe('helloworld!');
  });

  it('defangs http and https schemes safely', () => {
    expect(defangPreviewText('https://phish.example/login')).toBe('hxxps://phish.example/login');
    expect(defangPreviewText('http://phish.example/login')).toBe('hxxp://phish.example/login');
  });

  it('accepts only http/https URLs in isSafeExternalHttpUrl', () => {
    expect(isSafeExternalHttpUrl('https://example.com')).toBe(true);
    expect(isSafeExternalHttpUrl('http://example.com')).toBe(true);
    expect(isSafeExternalHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalHttpUrl('data:text/html,<script>')).toBe(false);
    expect(isSafeExternalHttpUrl('not-a-url')).toBe(false);
  });
});

describe('scanner-schema', () => {
  it('rejects empty or too-short input', () => {
    const res = validateScannerSubmission('  a ');
    expect(res.success).toBe(false);
  });

  it('rejects oversized input above SCANNER_MAX_LENGTH', () => {
    const oversized = 'a'.repeat(SCANNER_MAX_LENGTH + 1);
    const res = validateScannerSubmission(oversized);
    expect(res.success).toBe(false);
  });

  it('classifies URLs, messages, and application info cleanly', () => {
    expect(classifyInputFormat('https://bank-login.example/verify', 'unified')).toBe('url');
    expect(classifyInputFormat('com.loan.app.apk', 'unified')).toBe('application-info');
    expect(classifyInputFormat('Call cyber cell immediately', 'unified')).toBe('message');
  });

  it('returns an honest Phase 01 notice with defanged preview on valid submit', () => {
    const res = validateScannerSubmission('https://fake-kyc.example/update', 'unified');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.detectedFormat).toBe('url');
      expect(res.data.normalizedPreview).toContain('hxxps://');
      expect(res.data.phaseNotice.toLowerCase()).toContain('pending');
    }
  });
});
