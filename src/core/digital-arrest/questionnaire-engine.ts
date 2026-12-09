import questionnaireJson from '@/data/digital-arrest/questionnaire.json';
import type { DetectionFinding } from '@/core/detection/types';
import type {
  QuestionnaireEvaluation,
  QuestionnaireQuestion,
  QuestionnaireResponses,
} from '@/core/digital-arrest/types';

export const DIGITAL_ARREST_QUESTIONS: readonly QuestionnaireQuestion[] =
  questionnaireJson as QuestionnaireQuestion[];

/**
 * Evaluates guided questionnaire responses (`yes | no | unknown`).
 * Unknown responses never silently score as safe or malicious — they emit
 * explicit uncertainty notices and verification guidance.
 */
export function evaluateDigitalArrestQuestionnaire(
  responses: QuestionnaireResponses,
): QuestionnaireEvaluation {
  const yesIds: string[] = [];
  const noIds: string[] = [];
  const unknownIds: string[] = [];
  const findings: DetectionFinding[] = [];
  const uncertaintyNotices: string[] = [];

  for (const q of DIGITAL_ARREST_QUESTIONS) {
    const answer = responses[q.id];
    if (!answer) continue;

    if (answer === 'yes') {
      yesIds.push(q.id);
      findings.push({
        id: `DA-Q-${q.id}`,
        ruleId: `DA-Q-${q.id.toUpperCase()}`,
        ruleVersion: '2026.12.0-phase06',
        signalGroup: q.signalGroup,
        category: q.signalGroup === 'remote-access' ? 'malicious-application' : 'digital-arrest',
        communicationCategory:
          q.category === 'financial' || q.category === 'incident'
            ? 'financial-coercion'
            : 'digital-arrest',
        title: `Self-reported indicator: ${q.prompt}`,
        description: `User confirmed "${q.prompt}" during guided digital arrest assessment.`,
        evidence: 'Confirmed in guided risk questionnaire',
        severity: q.weight >= 22 ? 'critical' : 'high',
        weight: q.weight,
      });
    } else if (answer === 'no') {
      noIds.push(q.id);
    } else {
      unknownIds.push(q.id);
      uncertaintyNotices.push(q.unknownGuidance);
    }
  }

  const answeredCount = yesIds.length + noIds.length + unknownIds.length;
  const total = DIGITAL_ARREST_QUESTIONS.length;

  let completenessLabel = 'No guided questions answered yet';
  if (answeredCount > 0) {
    completenessLabel =
      unknownIds.length > 0
        ? `${answeredCount}/${total} answered (${unknownIds.length} marked unknown — precautionary checks recommended)`
        : `${answeredCount}/${total} questions completed`;
  }

  return {
    answeredCount,
    yesIds,
    noIds,
    unknownIds,
    findings,
    uncertaintyNotices,
    completenessLabel,
  };
}
