export type ScannerMode = 'unified' | 'phishing' | 'url' | 'digital-arrest' | 'application';

export type DetectedInputFormat = 'url' | 'message' | 'application-info';

export interface ScannerSubmissionResult {
  accepted: boolean;
  detectedFormat: DetectedInputFormat;
  characterCount: number;
  normalizedPreview: string;
  phaseNotice: string;
  checkedAtIso: string;
}
