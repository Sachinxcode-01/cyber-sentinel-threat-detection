import { describe, expect, it } from 'vitest';
import { classifyInputType } from '@/core/detection/classifier';
import {
  mapNormalizedRangeToOriginal,
  normalizeTextForDetection,
} from '@/core/detection/normalizer';
import { evaluateExtractedUrls } from '@/core/detection/rules/url.rules';
import { extractUrlsWithSpans } from '@/core/detection/url-extractor';
import suspiciousUrls from '../../fixtures/suspicious-urls.json';

describe('normalizer', () => {
  it('normalizes zero-width chars, Cyrillic homoglyphs, and HTML tags while preserving original offsets', () => {
    const original = '<b>URGENT</b>: Share \u200B\u043Etp via http://kyc.example/login';
    const norm = normalizeTextForDetection(original);

    expect(norm.normalized).toContain('urgent : share otp via');
    const idx = norm.normalized.indexOf('share otp');
    expect(idx).toBeGreaterThan(-1);

    const mapped = mapNormalizedRangeToOriginal(
      norm.offsetMap,
      idx,
      idx + 'share otp'.length,
      original.length,
    );
    expect(original.slice(mapped.startIndex, mapped.endIndex)).toContain('Share');
  });
});

describe('url-extractor & classifier', () => {
  it('extracts multiple URLs with exact character spans and classifies mixed vs url input', () => {
    const mixed = 'Check https://a.example/one and http://b.example/two now';
    const spans = extractUrlsWithSpans(mixed);
    expect(spans).toHaveLength(2);
    expect(mixed.slice(spans[0]!.startIndex, spans[0]!.endIndex)).toBe('https://a.example/one');
    expect(classifyInputType(mixed, spans, 'auto', 'unified')).toBe('mixed');

    const pureUrl = 'https://only-url.example/auth';
    const urlSpans = extractUrlsWithSpans(pureUrl);
    expect(classifyInputType(pureUrl, urlSpans, 'auto', 'unified')).toBe('url');
  });

  it('analyzes suspicious URL fixtures with tldts without fetching links', () => {
    for (const item of suspiciousUrls) {
      const spans = extractUrlsWithSpans(item.content);
      expect(spans.length).toBeGreaterThan(0);
      const { details } = evaluateExtractedUrls(spans);
      expect(details[0]?.rawDefanged).not.toMatch(/^https?:\/\//i);
    }

    const brandSub = evaluateExtractedUrls(
      extractUrlsWithSpans('https://sbi.login-verify.account-portal.example/kyc/update?token=secret123456'),
    );
    expect(brandSub.details[0]?.registrableDomain).toBe('account-portal.example');
    expect(brandSub.details[0]?.subdomain).toBe('sbi.login-verify');
    expect(brandSub.details[0]?.redactedQueryParams[0]).toEqual({
      key: 'token',
      value: '[REDACTED]',
      redacted: true,
    });
  });
});
