import type { DetectionModuleStatus, ScanResult } from '@/core/detection/types';

export interface NlpCoercionModuleOutput {
  status: DetectionModuleStatus;
}

/**
 * Module 3: NLP "Digital Arrest" & Authority Coercion Classifier wrapper.
 * Executes multilingual (English / Hindi / Hinglish) manipulation, urgency,
 * agency impersonation, and entity extraction telemetry reporting.
 */
export async function runNlpCoercionEngine(scan: ScanResult): Promise<NlpCoercionModuleOutput> {
  const agencies = scan.extractedIocs?.claimedAgencies ?? [];
  const badges = scan.extractedIocs?.badgeOrCaseNumbers ?? [];
  const phones = scan.extractedIocs?.phoneNumbers ?? [];
  const langs = scan.detectedLanguageHints ?? ['English'];

  const hasSignals =
    (scan.vectorScores?.authorityCoercion ?? 0) > 0 ||
    (scan.vectorScores?.socialEngineering ?? 0) > 0 ||
    agencies.length > 0;

  return {
    status: {
      moduleId: 'nlp-coercion',
      label: 'NLP Digital Arrest & Coercion Classifier',
      mode: 'local-deterministic',
      detail: hasSignals
        ? `Analyzed locally [${langs.join(', ')}]: ${agencies.length} agency claim(s), ${badges.length} case/badge ID(s), ${phones.length} phone handle(s).`
        : `Evaluated locally [${langs.join(', ')}] for coercion, urgency, and impersonation signals.`,
    },
  };
}
