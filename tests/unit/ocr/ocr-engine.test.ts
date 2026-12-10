import { describe, expect, it } from 'vitest';
import { normalizeOcrLanguages, getOcrLanguage, OCR_LANGUAGES } from '@/core/ocr/language-registry';
import { normalizeOcrText, mapSpanToOriginal } from '@/core/ocr/text-normalizer';
import {
  buildRegionsFromPage,
  findRegionForSpan,
  mapTesseractPageToResult,
} from '@/core/ocr/result-mapper';
import { summarizeRecognitionQuality } from '@/core/ocr/recognition-quality';
import { SUPPORTED_LANGUAGES } from '@/data/visual-security';

describe('OCR language registry', () => {
  it('normalizes language inputs safely', () => {
    expect(normalizeOcrLanguages(['eng', 'hin'])).toEqual(['eng', 'hin']);
    expect(normalizeOcrLanguages('eng+kan')).toEqual(['eng', 'kan']);
    expect(normalizeOcrLanguages('bogus')).toEqual(['eng']);
    expect(normalizeOcrLanguages(undefined)).toEqual(['eng']);
  });

  it('destinations detection support honestly', () => {
    expect(getOcrLanguage('eng')?.detectionSupport).toBe('full');
    expect(getOcrLanguage('hin')?.detectionSupport).toBe('partial');
    expect(getOcrLanguage('kan')?.detectionSupport).toBe('unsupported');
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['eng', 'hin', 'kan']);
  });
});

describe('OCR text normalizer', () => {
  it('rejoins URLs split by OCR whitespace', () => {
    const raw = 'Verify at https://sbi-kyc-verify .example/login now';
    const normalized = normalizeOcrText(raw);
    expect(normalized.text).toContain('https://sbi-kyc-verify.example/login');
    expect(normalized.notes.some((n) => n.includes('URL'))).toBe(true);
  });

  it('restores defanged schemes length-preservingly with aligned offset map', () => {
    const raw = 'Visit hxxps://bank.example/verify';
    const normalized = normalizeOcrText(raw);
    expect(normalized.text).toContain('https://bank.example/verify');
    expect(normalized.text.length).toBe(raw.length);
    expect(normalized.offsetMap.length).toBe(normalized.text.length);
  });

  it('maps normalized spans back to original indices', () => {
    const raw = 'Hello   world, verify your account';
    const normalized = normalizeOcrText(raw);
    const start = normalized.text.indexOf('verify');
    const span = mapSpanToOriginal(normalized, start, start + 6);
    expect(raw.slice(span.start, span.end)).toBe('verify');
  });

  it('joins hyphenated line breaks', () => {
    const normalized = normalizeOcrText('verifi-\ncation required');
    expect(normalized.text).toContain('verifi-');
    expect(normalized.text.toLowerCase()).toContain('cation');
  });
});

describe('OCR result mapper', () => {
  const page = {
    text: 'URGENT verify OTP now',
    confidence: 87.4,
    blocks: [
      {
        text: 'URGENT verify OTP now',
        confidence: 87.4,
        bbox: { x0: 10, y0: 20, x1: 400, y1: 120 },
        paragraphs: [
          {
            text: 'URGENT verify OTP now',
            confidence: 87.4,
            bbox: { x0: 10, y0: 20, x1: 400, y1: 120 },
            lines: [
              {
                text: 'URGENT verify OTP now',
                confidence: 87.4,
                bbox: { x0: 10, y0: 20, x1: 400, y1: 120 },
                words: [
                  { text: 'URGENT', confidence: 95, bbox: { x0: 10, y0: 20, x1: 90, y1: 45 } },
                  { text: 'verify', confidence: 90, bbox: { x0: 95, y0: 20, x1: 170, y1: 45 } },
                  { text: 'OTP', confidence: 42, bbox: { x0: 175, y0: 20, x1: 220, y1: 45 } },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  it('builds word regions with boxes and preserves confidence', () => {
    const regions = buildRegionsFromPage(page, 'img-1');
    expect(regions).toHaveLength(3);
    expect(regions[0]).toMatchObject({ text: 'URGENT', confidence: 95 });
    expect(regions[0]?.boundingBox).toEqual({ x: 10, y: 20, width: 80, height: 25 });
  });

  it('finds regions for text spans', () => {
    const regions = buildRegionsFromPage(page, 'img-1');
    const found = findRegionForSpan(regions, page.text, 7, 13);
    expect(found?.text).toBe('verify');
  });

  it('maps a full page to OCRResult and never fabricates confidence', () => {
    const result = mapTesseractPageToResult({
      page,
      imageId: 'img-1',
      languages: ['eng'],
      processingDurationMs: 1234,
      imageWidth: 800,
      imageHeight: 600,
      status: 'completed',
    });
    expect(result.status).toBe('completed');
    expect(result.confidence).toBe(87.4);
    const noConf = mapTesseractPageToResult({
      page: { text: 'hello', blocks: undefined },
      imageId: 'img-2',
      languages: ['eng'],
      processingDurationMs: 10,
      imageWidth: 100,
      imageHeight: 100,
      status: 'completed',
    });
    expect(noConf.confidence).toBeUndefined();
    expect(noConf.regions).toHaveLength(0);
  });
});

describe('recognition quality', () => {
  it('reports unavailable for empty text and never implies safety', () => {
    const report = summarizeRecognitionQuality({
      imageId: 'x',
      text: '',
      language: ['eng'],
      regions: [],
      processingDurationMs: 100,
      imageWidth: 800,
      imageHeight: 600,
      status: 'completed',
      limitations: [],
    });
    expect(report.level).toBe('unavailable');
    expect(report.limitations.join(' ')).toContain('not evidence of safety');
  });
});
