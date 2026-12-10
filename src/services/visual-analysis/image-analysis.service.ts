import type { DetectionFinding, ScanResult } from '@/core/detection/types';
import { analyzeThreat } from '@/core/detection/engine';
import { mapBoxToOriginal } from '@/core/image/coordinate-transform';
import {
  preprocessBitmap,
  DEFAULT_PREPROCESSING,
  type PreprocessingSettings,
} from '@/core/image/image-preprocessor';
import {
  checkDecodedDimensions,
  validateImageBytes,
  type SupportedImageMime,
} from '@/core/image/image-validator';
import { computePixelStats, assessImageQuality } from '@/core/image/image-quality';
import type {
  CoordinateTransform,
  ImageQualityAssessment,
  OCRBoundingBox,
  OCRResult,
} from '@/core/image/types';
import { getSharedOcrEngine, type OcrProgressEvent } from '@/core/ocr/ocr-engine';
import { findRegionForSpan } from '@/core/ocr/result-mapper';
import type { OCRTextRegion } from '@/core/image/types';
import { normalizeOcrText, mapSpanToOriginal } from '@/core/ocr/text-normalizer';
import { summarizeRecognitionQuality, type RecognitionQualityReport } from '@/core/ocr/recognition-quality';

export interface VisualEvidence {
  findingId: string;
  title: string;
  category: string;
  signalGroup: string;
  /** Original-image-space box, when reliably mappable. */
  box: OCRBoundingBox | null;
  regionText?: string;
  regionId?: string;
  /** False when evidence is textual-only (no invented boxes). */
  mapped: boolean;
}

export interface VisualImageAssessment {
  imageId: string;
  fileName: string;
  mimeType: SupportedImageMime;
  sizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  ocr: OCRResult;
  quality: ImageQualityAssessment;
  recognition: RecognitionQualityReport;
  /** Detection result over normalized OCR text, when text was extracted. */
  scan: ScanResult | null;
  evidence: VisualEvidence[];
  /** Processed canvas held in transient memory (revoked by caller on clear). */
  processedCanvas: HTMLCanvasElement | null;
  objectUrl: string | null;
  transform: CoordinateTransform | null;
  limitations: string[];
  error?: string;
}

export interface AnalyzeImageOptions {
  languages: string[];
  preprocessing?: PreprocessingSettings;
  signal?: AbortSignal;
  onProgress?: (event: OcrProgressEvent) => void;
  channelHint?: 'whatsapp' | 'sms' | 'email' | 'general-text' | 'unknown';
}

let imageCounter = 0;
function createImageId(): string {
  imageCounter += 1;
  return `img-${Date.now().toString(36)}-${imageCounter}`;
}

export async function decodeImageFile(file: File): Promise<{
  bitmap: ImageBitmap;
  mimeType: SupportedImageMime;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const validated = validateImageBytes(bytes, file.type);
  if (!validated.success) {
    throw new Error(validated.error.message);
  }
  const bitmap = await createImageBitmap(new Blob([bytes], { type: validated.data.mimeType }));
  const decodedCheck = checkDecodedDimensions(bitmap.width, bitmap.height, {
    mimeType: validated.data.mimeType,
    sizeBytes: bytes.length,
  });
  if (!decodedCheck.success) {
    bitmap.close();
    throw new Error(decodedCheck.error.message);
  }
  return {
    bitmap,
    mimeType: validated.data.mimeType,
    sizeBytes: bytes.length,
    width: bitmap.width,
    height: bitmap.height,
  };
}

/**
 * Maps detection findings (spans over normalized text) to OCR regions and
 * original-image boxes. Unmappable findings are returned as textual-only
 * evidence (§15) — boxes are never invented.
 */
export function buildVisualEvidence(
  scan: ScanResult,
  ocr: OCRResult,
  transform: CoordinateTransform | null,
  normalizedText: string,
  normalizedMap: ReturnType<typeof normalizeOcrText>,
): VisualEvidence[] {
  const evidence: VisualEvidence[] = [];
  for (const finding of scan.findings) {
    let box: OCRBoundingBox | null = null;
    let regionId: string | undefined;
    let regionText: string | undefined;
    if (
      typeof finding.startIndex === 'number' &&
      typeof finding.endIndex === 'number' &&
      ocr.regions.length > 0
    ) {
      const originalSpan = mapSpanToOriginal(
        normalizedMap,
        finding.startIndex,
        finding.endIndex,
      );
      const region: OCRTextRegion | null | undefined = findRegionForSpan(
        ocr.regions,
        ocr.text,
        originalSpan.start,
        originalSpan.end,
      );
      if (region) {
        regionId = region.id;
        regionText = region.text;
        box = transform ? mapBoxToOriginal(region.boundingBox, transform) : region.boundingBox;
      }
    }
    evidence.push({
      findingId: finding.id,
      title: finding.title,
      category: categoryLabel(finding),
      signalGroup: finding.signalGroup,
      box,
      regionText,
      regionId,
      mapped: box !== null,
    });
  }
  return evidence;
}

function categoryLabel(finding: DetectionFinding): string {
  const map: Record<string, string> = {
    'credential-solicitation': 'Credential Solicitation',
    'deceptive-domain': 'Suspicious URL',
    'dangerous-url-scheme': 'Dangerous URL Scheme',
    'authority-impersonation': 'Authority Impersonation',
    'financial-demand': 'Financial Coercion',
    'artificial-urgency': 'Urgency Pressure',
    'apk-installation': 'Suspicious Installation',
    'remote-access': 'Remote-Access Request',
  };
  return map[finding.signalGroup] ?? finding.signalGroup.replace(/-/g, ' ');
}

/**
 * Single-image pipeline: validate → preprocess → OCR → normalize → existing
 * detection engine → evidence mapping. OCR failure never produces a low-risk
 * score; it produces an inconclusive assessment (§28).
 */
export async function analyzeSingleImage(
  file: File,
  options: AnalyzeImageOptions,
): Promise<VisualImageAssessment> {
  const imageId = createImageId();
  const languages = options.languages.length > 0 ? options.languages : ['eng'];
  const settings: PreprocessingSettings = options.preprocessing ?? DEFAULT_PREPROCESSING;
  const limitations: string[] = [];

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;
  try {
    const decoded = await decodeImageFile(file);
    bitmap = decoded.bitmap;
    objectUrl = URL.createObjectURL(file);

    const { canvas, transform } = preprocessBitmap(bitmap, settings);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pixelStats = ctx ? computePixelStats(ctx.getImageData(0, 0, canvas.width, canvas.height)) : null;

    const engine = getSharedOcrEngine();
    const ocr = await engine.recognize({
      image: canvas,
      imageId,
      languages,
      imageWidth: transform.originalWidth,
      imageHeight: transform.originalHeight,
      signal: options.signal,
      onProgress: options.onProgress,
    });

    // OCR regions are in processed-canvas space; keep them there for the
    // evidence transform, and record original dimensions on the result.
    const quality = pixelStats
      ? assessImageQuality({
          stats: pixelStats,
          ocrTextLength: ocr.text.length,
          ocrConfidence: ocr.confidence,
        })
      : assessImageQuality({
          stats: {
            width: transform.originalWidth,
            height: transform.originalHeight,
            meanLuminance: 128,
            luminanceStdDev: 40,
            sharpness: 0.5,
          },
          ocrTextLength: ocr.text.length,
          ocrConfidence: ocr.confidence,
        });
    const recognition = summarizeRecognitionQuality(ocr, pixelStats ?? undefined);

    let scan: ScanResult | null = null;
    let evidence: VisualEvidence[] = [];
    const normalized = normalizeOcrText(ocr.text);
    if (normalized.text.trim().length >= 4 && ocr.status !== 'cancelled') {
      const outcome = analyzeThreat(normalized.text, {
        mode: 'unified',
        channel: options.channelHint ?? 'unknown',
      });
      if (outcome.success) {
        scan = outcome.data;
        evidence = buildVisualEvidence(scan, ocr, transform, normalized.text, normalized);
      } else {
        limitations.push(`Text analysis was unavailable: ${outcome.error}`);
      }
    } else if (ocr.text.trim().length === 0) {
      limitations.push(
        'No readable text was extracted, so no security assessment could be produced. This is an inconclusive result — not evidence of safety.',
      );
    }

    if (normalized.notes.length) limitations.push(...normalized.notes);
    limitations.push(...ocr.limitations);

    return {
      imageId,
      fileName: file.name.slice(0, 120),
      mimeType: decoded.mimeType,
      sizeBytes: decoded.sizeBytes,
      originalWidth: decoded.width,
      originalHeight: decoded.height,
      ocr,
      quality,
      recognition,
      scan,
      evidence,
      processedCanvas: canvas,
      objectUrl,
      transform,
      limitations: Array.from(new Set(limitations)),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Image analysis could not be completed.';
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    return {
      imageId,
      fileName: file.name.slice(0, 120),
      mimeType: 'image/png',
      sizeBytes: file.size,
      originalWidth: 0,
      originalHeight: 0,
      ocr: emptyOcr(imageId, languages, 'failed'),
      quality: emptyQuality(),
      recognition: emptyRecognition(message),
      scan: null,
      evidence: [],
      processedCanvas: null,
      objectUrl: null,
      transform: null,
      limitations: [message],
      error: message,
    };
  } finally {
    bitmap?.close();
  }
}

function emptyOcr(imageId: string, languages: string[], status: OCRResult['status']): OCRResult {
  return {
    imageId,
    text: '',
    language: languages,
    regions: [],
    processingDurationMs: 0,
    imageWidth: 0,
    imageHeight: 0,
    status,
    limitations: ['OCR did not complete.'],
  };
}

function emptyQuality(): ImageQualityAssessment {
  return {
    level: 'no-readable-text',
    score: 0,
    signals: {
      resolutionWidth: 0,
      resolutionHeight: 0,
      estimatedBlur: 100,
      contrast: 0,
      ocrAvailableText: false,
    },
    recommendations: ['Select a clearer screenshot and try again.'],
  };
}

function emptyRecognition(message: string): RecognitionQualityReport {
  return {
    level: 'unavailable',
    wordCount: 0,
    regionCount: 0,
    summary: 'Recognition unavailable.',
    limitations: [message],
  };
}

/** Releases transient image resources for an assessment (object URL + canvas). */
export function disposeVisualAssessment(assessment: VisualImageAssessment): void {
  if (assessment.objectUrl) {
    URL.revokeObjectURL(assessment.objectUrl);
    assessment.objectUrl = null;
  }
  if (assessment.processedCanvas) {
    assessment.processedCanvas.width = 0;
    assessment.processedCanvas.height = 0;
    assessment.processedCanvas = null;
  }
}
