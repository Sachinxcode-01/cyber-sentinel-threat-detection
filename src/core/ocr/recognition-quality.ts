import type { OCRResult } from '@/core/image/types';
import { assessImageQuality, type ImagePixelStats } from '@/core/image/image-quality';

/**
 * Recognition-quality reporting for OCR results (§11, §17).
 * OCR confidence is engine output only — never detection accuracy.
 */

export interface RecognitionQualityReport {
  level: 'high' | 'medium' | 'low' | 'unavailable';
  confidence?: number;
  wordCount: number;
  regionCount: number;
  lowConfidenceWordShare?: number;
  summary: string;
  limitations: string[];
}

export function summarizeRecognitionQuality(
  result: OCRResult,
  pixelStats?: ImagePixelStats,
): RecognitionQualityReport {
  const wordCount = result.text.trim() ? result.text.trim().split(/\s+/).length : 0;
  const lowConfWords = result.regions.filter(
    (r) => r.confidence !== undefined && r.confidence < 60,
  ).length;
  const lowShare =
    result.regions.length > 0
      ? Math.round((lowConfWords / result.regions.length) * 100) / 100
      : undefined;

  const limitations: string[] = [...result.limitations];
  if (result.confidence === undefined) {
    limitations.push('OCR engine did not report an overall confidence value.');
  }
  if (lowShare !== undefined && lowShare > 0.3) {
    limitations.push(
      'A large share of recognized words had low engine confidence; review extracted text before relying on findings.',
    );
  }

  let level: RecognitionQualityReport['level'];
  let summary: string;
  if (result.status === 'failed' || result.status === 'cancelled') {
    level = 'unavailable';
    summary = 'Recognition did not complete.';
  } else if (result.text.trim().length === 0) {
    level = 'unavailable';
    summary = 'No readable text was detected in this image.';
    limitations.push('No readable text detected — this is not evidence of safety.');
  } else if (
    result.confidence !== undefined &&
    result.confidence >= 75 &&
    (lowShare === undefined || lowShare <= 0.15)
  ) {
    level = 'high';
    summary = 'High engine confidence across most recognized text.';
  } else if (result.confidence !== undefined && result.confidence >= 50) {
    level = 'medium';
    summary = 'Moderate engine confidence. Spot-check extracted text for errors.';
  } else {
    level = 'low';
    summary = 'Low engine confidence. Correct the extracted text manually before analysis.';
  }

  if (pixelStats) {
    const quality = assessImageQuality({
      stats: pixelStats,
      ocrTextLength: result.text.length,
      ocrConfidence: result.confidence,
    });
    for (const rec of quality.recommendations) {
      if (!limitations.includes(rec)) limitations.push(rec);
    }
  }

  return {
    level,
    confidence: result.confidence,
    wordCount,
    regionCount: result.regions.length,
    lowConfidenceWordShare: lowShare,
    summary,
    limitations: Array.from(new Set(limitations)),
  };
}
