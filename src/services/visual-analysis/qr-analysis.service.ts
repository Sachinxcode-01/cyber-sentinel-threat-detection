import type { DetectionFinding, ScanResult } from '@/core/detection/types';
import { calculateExplainableScore } from '@/core/scoring/scoring-engine';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import { decodeQrFromCanvas, type QrDecodeOutcome } from '@/core/qr/decoder';
import { analyzeQrPayload, type QrSecurityAssessment } from '@/core/qr/qr-analyzer';
import { assertPayloadWithinLimit } from '@/core/qr/payload-classifier';
import { decodeImageFile } from '@/services/visual-analysis/image-analysis.service';
import type { QRDecodedResult } from '@/core/image/types';

export interface QrImageAssessment {
  id: string;
  fileName: string;
  decoded: QRDecodedResult | null;
  assessment: QrSecurityAssessment | null;
  /** Centralized-score result; null when inconclusive (no decode / oversize). */
  scan: ScanResult | null;
  limitations: string[];
  objectUrl: string | null;
  canvas: HTMLCanvasElement | null;
  error?: string;
}

let qrCounter = 0;
function createId(prefix: string): string {
  qrCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${qrCounter}`;
}

/**
 * Scores QR findings through the centralized explainable scoring engine with
 * deduplication — no parallel risk engine (§4, §28).
 */
export function scoreQrFindings(
  findings: DetectionFinding[],
  limitations: string[],
  analyzedAt: string,
): ScanResult {
  const scoring = calculateExplainableScore(findings);
  const recommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: scoring.deduplicatedFindings.some((f) => f.signalGroup === 'deceptive-domain'),
  });
  const durationMs = 0;
  return {
    scanId: createId('qr'),
    engineVersion: '4.0.0-phase04',
    rulesVersion: '2026.12.0-phase08',
    inputType: 'url',
    riskScore: scoring.riskScore,
    riskLevel: scoring.riskLevel,
    categories: scoring.categories,
    findings: scoring.deduplicatedFindings,
    scoreContributions: scoring.scoreContributions,
    contextualModifiers: scoring.contextualModifiers,
    recommendations,
    extractedUrls: [],
    urlDetails: [],
    analyzedAt,
    durationMs,
    limitations,
    analyzedContentPreview: '',
  };
}

/**
 * Image → QR decode → classify → defensive analysis → centralized scoring.
 * Never executes the payload and never fetches remote images; only
 * locally decoded bitmaps are processed (§25, §38).
 */
export async function analyzeQrImageFile(file: File): Promise<QrImageAssessment> {
  const id = createId('qrimg');
  let objectUrl: string | null = null;
  let canvas: HTMLCanvasElement | null = null;
  try {
    const decoded = await decodeImageFile(file);
    objectUrl = URL.createObjectURL(file);
    canvas = document.createElement('canvas');
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');
    ctx.drawImage(decoded.bitmap, 0, 0);
    decoded.bitmap.close();

    const outcome: QrDecodeOutcome = await decodeQrFromCanvas(canvas, { id });
    if (!outcome.result) {
      return {
        id,
        fileName: file.name.slice(0, 120),
        decoded: null,
        assessment: null,
        scan: null,
        limitations: outcome.limitations,
        objectUrl,
        canvas,
        error: 'No QR code detected in this image.',
      };
    }

    const limitCheck = assertPayloadWithinLimit(outcome.result.rawPayload);
    if (!limitCheck.ok) {
      return {
        id,
        fileName: file.name.slice(0, 120),
        decoded: outcome.result,
        assessment: null,
        scan: null,
        limitations: [limitCheck.message ?? 'Payload exceeds safety limits.'],
        objectUrl,
        canvas,
        error: limitCheck.message,
      };
    }

    const assessment = analyzeQrPayload(outcome.result.rawPayload);
    const findings: DetectionFinding[] = [...assessment.findings];
    if (assessment.urlAnalysis) {
      for (const f of assessment.urlAnalysis.findings) {
        if (!findings.some((x) => x.id === f.id)) findings.push(f);
      }
    }
    const scan = scoreQrFindings(
      findings,
      assessment.limitations,
      outcome.result.decodedAt,
    );
    // Attach URL details for the report view.
    if (assessment.urlAnalysis) {
      scan.urlDetails = [assessment.urlAnalysis.details];
      scan.extractedUrls = [assessment.urlAnalysis.details.rawDefanged];
      scan.urlAnalyses = [assessment.urlAnalysis];
    }

    return {
      id,
      fileName: file.name.slice(0, 120),
      decoded: outcome.result,
      assessment,
      scan,
      limitations: assessment.limitations,
      objectUrl,
      canvas,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'QR inspection could not be completed.';
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    return {
      id,
      fileName: file.name.slice(0, 120),
      decoded: null,
      assessment: null,
      scan: null,
      limitations: [message],
      objectUrl: null,
      canvas: null,
      error: message,
    };
  }
}

/** Analyzes an already-decoded payload string (camera or manual entry). */
export function analyzeQrPayloadString(raw: string): QrImageAssessment {
  const id = createId('qrstr');
  const assessment = analyzeQrPayload(raw);
  const findings: DetectionFinding[] = [...assessment.findings];
  if (assessment.urlAnalysis) {
    for (const f of assessment.urlAnalysis.findings) {
      if (!findings.some((x) => x.id === f.id)) findings.push(f);
    }
  }
  const scan = scoreQrFindings(findings, assessment.limitations, new Date().toISOString());
  if (assessment.urlAnalysis) {
    scan.urlDetails = [assessment.urlAnalysis.details];
    scan.extractedUrls = [assessment.urlAnalysis.details.rawDefanged];
    scan.urlAnalyses = [assessment.urlAnalysis];
  }
  return {
    id,
    fileName: 'Live camera capture',
    decoded: {
      id,
      payloadType: assessment.payloadType,
      rawPayload: raw,
      decodedAt: new Date().toISOString(),
      decodingMethod: 'Live camera',
      limitations: assessment.limitations,
    },
    assessment,
    scan,
    limitations: assessment.limitations,
    objectUrl: null,
    canvas: null,
  };
}

export function disposeQrAssessment(a: QrImageAssessment): void {
  if (a.objectUrl) {
    URL.revokeObjectURL(a.objectUrl);
    a.objectUrl = null;
  }
  if (a.canvas) {
    a.canvas.width = 0;
    a.canvas.height = 0;
    a.canvas = null;
  }
}
