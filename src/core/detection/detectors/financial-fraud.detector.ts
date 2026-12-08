import {
  extractAndVerifyFinancialHandles,
  type FinancialExtractionResult,
} from '@/core/detection/detectors/financial-verifier';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';

export interface FinancialFraudDetectorOutput extends FinancialExtractionResult {
  findings: DetectionFinding[];
}

export function runFinancialFraudDetector(
  ctx: DetectorContext,
  hasUrgencyOrCoercionContext: boolean,
): FinancialFraudDetectorOutput {
  return extractAndVerifyFinancialHandles(
    ctx.original,
    hasUrgencyOrCoercionContext,
    ctx.hasProtectiveGuidance || ctx.hasEducationalContext,
  );
}
