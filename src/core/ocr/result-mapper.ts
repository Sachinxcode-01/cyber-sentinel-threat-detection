import type { OCRResult, OCRTextRegion } from '@/core/image/types';

/**
 * Maps raw Tesseract.js Page output to the Phase 08 OCRResult contract (§13).
 * Never fabricates confidence values: missing values stay undefined.
 */

interface TesseractBbox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface TesseractWord {
  text: string;
  confidence?: number;
  bbox: TesseractBbox;
}

interface TesseractLine {
  text: string;
  confidence?: number;
  bbox: TesseractBbox;
  words?: TesseractWord[];
}

interface TesseractParagraph {
  text: string;
  confidence?: number;
  bbox: TesseractBbox;
  lines?: TesseractLine[];
}

interface TesseractBlock {
  text: string;
  confidence?: number;
  bbox: TesseractBbox;
  paragraphs?: TesseractParagraph[];
}

export interface TesseractPageLike {
  text: string;
  confidence?: number;
  blocks?: TesseractBlock[] | null;
}

export function bboxToBox(b: TesseractBbox) {
  return {
    x: Math.max(0, Math.round(b.x0)),
    y: Math.max(0, Math.round(b.y0)),
    width: Math.max(1, Math.round(b.x1 - b.x0)),
    height: Math.max(1, Math.round(b.y1 - b.y0)),
  };
}

/**
 * Builds word-level regions when blocks output is available; falls back to
 * line-level regions; returns [] when neither is present (text-only mode).
 * Region ids are deterministic within an image.
 */
export function buildRegionsFromPage(page: TesseractPageLike, imageId: string): OCRTextRegion[] {
  const regions: OCRTextRegion[] = [];
  if (!page.blocks) return regions;
  let wordIndex = 0;
  let lineIndex = 0;
  for (const block of page.blocks) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        if (line.words && line.words.length > 0) {
          for (const word of line.words) {
            const text = (word.text ?? '').trim();
            if (!text) continue;
            regions.push({
              id: `${imageId}-w-${wordIndex++}`,
              text,
              confidence:
                typeof word.confidence === 'number' && Number.isFinite(word.confidence)
                  ? Math.round(word.confidence * 10) / 10
                  : undefined,
              boundingBox: bboxToBox(word.bbox),
            });
          }
        } else if ((line.text ?? '').trim()) {
          regions.push({
            id: `${imageId}-l-${lineIndex++}`,
            text: line.text.trim(),
            confidence:
              typeof line.confidence === 'number' && Number.isFinite(line.confidence)
                ? Math.round(line.confidence * 10) / 10
                : undefined,
            boundingBox: bboxToBox(line.bbox),
          });
        }
      }
    }
  }
  return regions;
}

export function mapTesseractPageToResult(params: {
  page: TesseractPageLike;
  imageId: string;
  languages: string[];
  processingDurationMs: number;
  imageWidth: number;
  imageHeight: number;
  status: OCRResult['status'];
  limitations?: string[];
}): OCRResult {
  const { page, imageId, languages, processingDurationMs, imageWidth, imageHeight, status } =
    params;
  const text = page.text ?? '';
  const regions = buildRegionsFromPage(page, imageId);
  const limitations = [...(params.limitations ?? [])];
  if (regions.length === 0 && text.trim().length > 0) {
    limitations.push('Word-level bounding boxes were unavailable; evidence is shown textually without image annotations.');
  }
  return {
    imageId,
    text,
    language: languages,
    confidence:
      typeof page.confidence === 'number' && Number.isFinite(page.confidence)
        ? Math.round(page.confidence * 10) / 10
        : undefined,
    regions,
    processingDurationMs: Math.max(0, Math.round(processingDurationMs)),
    imageWidth,
    imageHeight,
    status,
    limitations: Array.from(new Set(limitations)),
  };
}

/** Locates the nearest region for a [start,end) span in the extracted text. */
export function findRegionForSpan(
  regions: OCRTextRegion[],
  fullText: string,
  startIndex: number,
  endIndex: number,
): OCRTextRegion | null {
  if (regions.length === 0) return null;
  const needle = fullText.slice(startIndex, endIndex).trim();
  if (!needle) return null;
  // Exact word match first.
  for (const r of regions) {
    if (r.text === needle) return r;
  }
  // Containment match (region text inside the span or vice-versa).
  for (const r of regions) {
    if (needle.includes(r.text) || r.text.includes(needle)) return r;
  }
  // Token overlap fallback.
  const tokens = new Set(needle.toLowerCase().split(/\s+/).filter(Boolean));
  let best: OCRTextRegion | null = null;
  let bestScore = 0;
  for (const r of regions) {
    const rTokens = r.text.toLowerCase().split(/\s+/).filter(Boolean);
    if (rTokens.length === 0) continue;
    const hits = rTokens.filter((t) => tokens.has(t)).length;
    const score = hits / rTokens.length;
    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return bestScore >= 0.5 ? best : null;
}
