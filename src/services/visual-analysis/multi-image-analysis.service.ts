import type { DetectionFinding, ScanResult } from '@/core/detection/types';
import { calculateExplainableScore } from '@/core/scoring/scoring-engine';
import {
  analyzeSingleImage,
  type VisualEvidence,
  type VisualImageAssessment,
} from '@/services/visual-analysis/image-analysis.service';
import type { PreprocessingSettings } from '@/core/image/image-preprocessor';

export interface MultiImageAssessment {
  images: VisualImageAssessment[];
  /** Combined score via the centralized engine (findings deduplicated). */
  combinedScan: ScanResult | null;
  combinedEvidence: Array<{ imageId: string; fileName: string; evidence: VisualEvidence }>;
  combinedTextBySource: Array<{ imageId: string; fileName: string; text: string }>;
  limitations: string[];
  inconclusive: boolean;
  inconclusiveReason?: string;
}

/**
 * Multi-image incident analysis (§27): processes images sequentially,
 * preserves per-image provenance, and combines findings through the
 * centralized scoring engine so duplicate findings never inflate risk.
 * Relationships between images are user-provided context only — sender or
 * incident identity is never inferred.
 */
export async function analyzeMultiImages(params: {
  files: File[];
  languages: string[];
  preprocessing?: PreprocessingSettings;
  signal?: AbortSignal;
  onImageProgress?: (completed: number, total: number, imageId: string) => void;
}): Promise<MultiImageAssessment> {
  const { files, languages, preprocessing, signal, onImageProgress } = params;
  const images: VisualImageAssessment[] = [];
  const limitations: string[] = [
    'Images are treated as related only because you selected them together; CyberSentinel does not infer a common sender or incident.',
  ];

  for (let idx = 0; idx < files.length; idx++) {
    if (signal?.aborted) {
      limitations.push('Multi-image analysis was cancelled by the user.');
      break;
    }
    const file = files[idx]!;
    const assessment = await analyzeSingleImage(file, {
      languages,
      preprocessing,
      signal,
    });
    images.push(assessment);
    onImageProgress?.(idx + 1, files.length, assessment.imageId);
    if (assessment.error) {
      limitations.push(`One image could not be processed (${assessment.fileName}): ${assessment.error}`);
    }
    if (!assessment.scan && !assessment.error) {
      limitations.push(
        `No security assessment could be produced for "${assessment.fileName}" (insufficient readable text).`,
      );
    }
  }

  const combinedEvidence: MultiImageAssessment['combinedEvidence'] = [];
  const combinedTextBySource: MultiImageAssessment['combinedTextBySource'] = [];
  const allFindings: DetectionFinding[] = [];
  for (const img of images) {
    combinedTextBySource.push({
      imageId: img.imageId,
      fileName: img.fileName,
      text: img.ocr.text,
    });
    for (const ev of img.evidence) {
      combinedEvidence.push({ imageId: img.imageId, fileName: img.fileName, evidence: ev });
    }
    if (img.scan) {
      for (const f of img.scan.findings) {
        allFindings.push({ ...f, id: `${img.imageId}:${f.id}` });
      }
    }
  }

  let combinedScan: ScanResult | null = null;
  let inconclusive = false;
  let inconclusiveReason: string | undefined;
  if (allFindings.length === 0) {
    inconclusive = true;
    inconclusiveReason =
      images.length === 0
        ? 'No images were processed.'
        : 'No readable security indicators were extracted from any image. This is inconclusive — not evidence of safety.';
  } else {
    const scoring = calculateExplainableScore(allFindings);
    const firstText = combinedTextBySource.map((s) => s.text).join('\n\n---\n\n');
    combinedScan = {
      scanId: `multi-${Date.now().toString(36)}`,
      engineVersion: '4.0.0-phase04',
      rulesVersion: '2026.12.0-phase08',
      inputType: 'mixed',
      riskScore: scoring.riskScore,
      riskLevel: scoring.riskLevel,
      categories: scoring.categories,
      findings: scoring.deduplicatedFindings,
      scoreContributions: scoring.scoreContributions,
      contextualModifiers: scoring.contextualModifiers,
      recommendations: images.find((i) => i.scan)?.scan?.recommendations ?? [],
      extractedUrls: Array.from(new Set(images.flatMap((i) => i.scan?.extractedUrls ?? []))),
      urlDetails: images.flatMap((i) => i.scan?.urlDetails ?? []),
      analyzedAt: new Date().toISOString(),
      durationMs: images.reduce((acc, i) => acc + i.ocr.processingDurationMs, 0),
      limitations,
      analyzedContentPreview: firstText.slice(0, 180),
    };
  }

  return {
    images,
    combinedScan,
    combinedEvidence,
    combinedTextBySource,
    limitations: Array.from(new Set(limitations)),
    inconclusive,
    inconclusiveReason,
  };
}
