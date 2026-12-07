import { evaluateExtractedUrls } from '@/core/detection/rules/url.rules';
import type {
  AnalyzedUrlDetails,
  DetectionFinding,
  DetectorContext,
} from '@/core/detection/types';

export interface UrlDetectorOutput {
  urlDetails: AnalyzedUrlDetails[];
  findings: DetectionFinding[];
}

export function runUrlDetector(ctx: DetectorContext): UrlDetectorOutput {
  if (ctx.extractedUrls.length === 0) {
    return { urlDetails: [], findings: [] };
  }
  const { details, findings } = evaluateExtractedUrls(ctx.extractedUrls);
  return { urlDetails: details, findings };
}
