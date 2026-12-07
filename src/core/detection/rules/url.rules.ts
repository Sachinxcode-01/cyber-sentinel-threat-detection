import type {
  AnalyzedUrlDetails,
  DetectionFinding,
  ExtractedUrlSpan,
} from '@/core/detection/types';
import { analyzeUrlStructure } from '@/core/url/structural-analyzer';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export interface UrlEvaluationResult {
  details: AnalyzedUrlDetails[];
  analyses: FullUrlAnalysisResult[];
  findings: DetectionFinding[];
}

export function evaluateExtractedUrls(spans: ExtractedUrlSpan[]): UrlEvaluationResult {
  const details: AnalyzedUrlDetails[] = [];
  const analyses: FullUrlAnalysisResult[] = [];
  const findings: DetectionFinding[] = [];

  spans.forEach((span, idx) => {
    const analysis = analyzeUrlStructure(span.raw, {
      urlIndex: idx,
      startIndex: span.startIndex,
      endIndex: span.endIndex,
    });
    analyses.push(analysis);
    details.push(analysis.details);
    findings.push(...analysis.findings);
  });

  return { details, analyses, findings };
}
