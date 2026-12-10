import type { ImageQualityAssessment } from '@/core/image/types';

/**
 * Explainable image-quality assessment for OCR suitability (§17).
 *
 * Quality is reported separately from security risk — poor quality is never
 * evidence of fraud. Signals are derived from the decoded bitmap statistics
 * and OCR output where available.
 */

export interface ImagePixelStats {
  width: number;
  height: number;
  /** Mean luminance 0-255 across the sampled bitmap. */
  meanLuminance: number;
  /** Standard deviation of luminance (contrast proxy) 0-~128. */
  luminanceStdDev: number;
  /** Laplacian-variance based blur proxy, normalized 0-1 (higher = sharper). */
  sharpness: number;
}

export function assessImageQuality(params: {
  stats: ImagePixelStats;
  ocrTextLength: number;
  ocrConfidence?: number;
  rotationSuspected?: boolean;
}): ImageQualityAssessment {
  const { stats, ocrTextLength, ocrConfidence, rotationSuspected } = params;
  const recommendations: string[] = [];

  let score = 100;
  if (stats.sharpness < 0.25) score -= 30;
  else if (stats.sharpness < 0.5) score -= 15;

  if (stats.luminanceStdDev < 18) score -= 25;
  else if (stats.luminanceStdDev < 35) score -= 10;

  if (Math.min(stats.width, stats.height) < 400) score -= 20;

  if (ocrConfidence !== undefined) {
    if (ocrConfidence < 40) score -= 25;
    else if (ocrConfidence < 60) score -= 12;
  }

  if (rotationSuspected) {
    score -= 10;
    recommendations.push('The image may be rotated. Use the rotation control and re-run analysis.');
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let level: ImageQualityAssessment['level'];
  if (ocrTextLength === 0) {
    level = 'no-readable-text';
    recommendations.push(
      'No readable text was detected. Try a clearer screenshot, crop unnecessary areas, improve contrast, or check the selected OCR language.',
    );
  } else if (score >= 70) {
    level = 'suitable';
  } else if (score >= 45) {
    level = 'reduced-confidence';
    recommendations.push(
      'Recognition quality is reduced. Review the extracted text carefully and correct any errors before relying on the assessment.',
    );
  } else if (ocrTextLength > 0 && ocrConfidence !== undefined && ocrConfidence < 50) {
    level = 'partial-text';
    recommendations.push(
      'Only part of the text was recognized reliably. Correct the extracted text manually, then re-run analysis.',
    );
  } else {
    level = 'requires-correction';
    recommendations.push(
      'The image likely requires correction before reliable analysis. Try manual enhancement (brightness/contrast/rotation) or select a clearer screenshot.',
    );
  }

  if (stats.sharpness < 0.25) {
    recommendations.push('The image appears blurry. Select a sharper screenshot if possible.');
  }
  if (stats.luminanceStdDev < 18) {
    recommendations.push('Contrast appears very low. Increase contrast in manual enhancement.');
  }

  return {
    level,
    score,
    signals: {
      resolutionWidth: stats.width,
      resolutionHeight: stats.height,
      estimatedBlur: Math.round((1 - stats.sharpness) * 100),
      contrast: Math.round(stats.luminanceStdDev),
      ocrAvailableText: ocrTextLength > 0,
      ocrConfidence,
    },
    recommendations: Array.from(new Set(recommendations)),
  };
}

/** Computes luminance statistics and a sharpness proxy from ImageData. */
export function computePixelStats(imageData: ImageData): ImagePixelStats {
  const { width, height, data } = imageData;
  const step = Math.max(1, Math.floor((width * height) / 50_000));
  let count = 0;
  let sum = 0;
  let sumSq = 0;
  const lumAt = (x: number, y: number): number => {
    const i = (y * width + x) * 4;
    return 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (((y * width + x) % step) !== 0) continue;
      const lum = lumAt(x, y);
      sum += lum;
      sumSq += lum * lum;
      count += 1;
    }
  }
  const mean = count ? sum / count : 0;
  const variance = count ? Math.max(0, sumSq / count - mean * mean) : 0;
  const stdDev = Math.sqrt(variance);

  // Sharpness: mean absolute horizontal+vertical luminance gradient, normalized.
  let gradSum = 0;
  let gradCount = 0;
  const gStep = Math.max(1, Math.floor((width * height) / 30_000));
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (((y * width + x) % gStep) !== 0) continue;
      const lap =
        Math.abs(lumAt(x - 1, y) + lumAt(x + 1, y) - 2 * lumAt(x, y)) +
        Math.abs(lumAt(x, y - 1) + lumAt(x, y + 1) - 2 * lumAt(x, y));
      gradSum += lap;
      gradCount += 1;
    }
  }
  const meanGrad = gradCount ? gradSum / gradCount : 0;
  const sharpness = Math.max(0, Math.min(1, meanGrad / 90));

  return {
    width,
    height,
    meanLuminance: Math.round(mean),
    luminanceStdDev: Math.round(stdDev * 10) / 10,
    sharpness: Math.round(sharpness * 1000) / 1000,
  };
}
