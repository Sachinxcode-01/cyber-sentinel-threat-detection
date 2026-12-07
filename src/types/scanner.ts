export type {
  AnalyzedUrlDetails,
  ContextualModifier,
  DetectionFinding,
  InputType,
  InputTypePreference,
  RedactedQueryParam,
  RiskLevel,
  SafetyRecommendation,
  ScannerMode,
  ScanResult,
  ScoreContribution,
  ThreatCategory,
} from '@/core/detection/types';

export type DetectedInputFormat = 'url' | 'message' | 'application-info';

export interface ScannerSubmissionResult {
  accepted: boolean;
  detectedFormat: DetectedInputFormat;
  characterCount: number;
  normalizedPreview: string;
  checkedAtIso: string;
}
