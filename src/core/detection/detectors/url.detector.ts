import { evaluateExtractedUrls } from '@/core/detection/rules/url.rules';
import type {
  AnalyzedUrlDetails,
  DetectionFinding,
  DetectorContext,
} from '@/core/detection/types';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export interface UrlDetectorOutput {
  urlDetails: AnalyzedUrlDetails[];
  urlAnalyses: FullUrlAnalysisResult[];
  findings: DetectionFinding[];
}

export function runUrlDetector(ctx: DetectorContext): UrlDetectorOutput {
    const spans =
      ctx.extractedUrls.length > 0
        ? ctx.extractedUrls
        : ctx.mode === 'url' && ctx.original.trim().length > 0 && !/\s/.test(ctx.original.trim())
          ? [{ raw: ctx.original.trim(), startIndex: 0, endIndex: ctx.original.trim().length }]
          : [];

    if (spans.length === 0) {
      return { urlDetails: [], urlAnalyses: [], findings: [] };
    }
    const { details, analyses, findings } = evaluateExtractedUrls(spans);
    return { urlDetails: details, urlAnalyses: analyses, findings };
  }
