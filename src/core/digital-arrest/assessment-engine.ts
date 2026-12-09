import { analyzeThreat } from '@/core/detection/engine';
import type { DetectionFinding, ScanResult } from '@/core/detection/types';
import { classifyAuthorityReferences } from '@/core/digital-arrest/authority-classifier';
import { evaluateEmergencyPolicy } from '@/core/digital-arrest/emergency-policy';
import { evaluateDigitalArrestQuestionnaire } from '@/core/digital-arrest/questionnaire-engine';
import type {
  DigitalArrestAssessmentMode,
  DigitalArrestAssessmentResult,
  EmergencySituationId,
  IncidentTimelineStage,
  QuestionnaireResponses,
  TranscriptTurn,
} from '@/core/digital-arrest/types';
import { buildManipulationIndicators } from '@/core/detection/detectors/social-engineering.detector';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import {
  buildPlainEnglishExplanations,
  calculateExplainableScore,
  computeThreatVectorScores,
} from '@/core/scoring/scoring-engine';
import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';
import { truncateSafely } from '@/core/security/sanitization';
import { redactSensitiveText } from '@/core/security/redaction';

const SPEAKER_LINE_RE = /^(caller|scammer|officer|suspect|victim|user|me|recipient)\s*:\s*(.+)$/i;

export function parseTranscriptText(rawTranscript: string): TranscriptTurn[] {
  const lines = rawTranscript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 60);

  return lines.map((line, idx) => {
    const match = SPEAKER_LINE_RE.exec(line);
    if (match) {
      const speakerRaw = (match[1] ?? '').toLowerCase();
      const speaker: TranscriptTurn['speaker'] =
        speakerRaw === 'victim' || speakerRaw === 'user' || speakerRaw === 'me' || speakerRaw === 'recipient'
          ? 'recipient'
          : 'caller';
      return {
        id: `turn-${idx + 1}`,
        speaker,
        text: (match[2] ?? '').trim(),
      };
    }
    return {
      id: `turn-${idx + 1}`,
      speaker: 'unknown',
      text: line,
    };
  });
}

function buildIncidentTimeline(params: {
  findings: DetectionFinding[];
  transcriptTurns: TranscriptTurn[];
  questionnaireYesIds: string[];
}): IncidentTimelineStage[] {
  const { findings, questionnaireYesIds } = params;
  const groups = new Set(findings.map((f) => f.signalGroup));

  const findSnippets = (targetGroups: string[]) =>
    findings
      .filter((f) => targetGroups.includes(f.signalGroup))
      .map((f) => f.evidence)
      .slice(0, 3);

  const stage1Snippets = findSnippets(['brand-impersonation', 'delivery-scam', 'account-threat']);
  const stage2Snippets = findSnippets(['authority-impersonation']);
  const stage3Snippets = findSnippets([
    'arrest-threat',
    'coercive-isolation',
    'secrecy-pressure',
    'fear-manipulation',
  ]);
  const stage4Snippets = findSnippets([
    'financial-demand',
    'financial-handle-coercion',
    'crypto-scam-indicator',
    'remote-access',
    'credential-solicitation',
  ]);

  const stage1Reported = questionnaireYesIds.includes('unsolicited_parcel_sim');
  const stage2Reported = questionnaireYesIds.includes('authority_badge_claim');
  const stage3Reported =
    questionnaireYesIds.includes('video_call_isolation') ||
    questionnaireYesIds.includes('secrecy_from_family') ||
    questionnaireYesIds.includes('arrest_warrant_threat');
  const stage4Reported =
    questionnaireYesIds.includes('escrow_transfer_demand') ||
    questionnaireYesIds.includes('remote_access_app') ||
    questionnaireYesIds.includes('money_already_sent');

  return [
    {
      id: 'stage-lure',
      order: 1,
      stage: '1. Unsolicited Pretext / Parcel / SIM Alert',
      status:
        stage1Snippets.length > 0 || groups.has('authority-impersonation')
          ? 'observed'
          : stage1Reported
            ? 'reported'
            : 'not-observed',
      summary:
        'Scam scripts often start with an unexpected parcel seizure, SIM disconnection, or Aadhaar/PAN misuse claim.',
      evidenceSnippets: stage1Snippets,
    },
    {
      id: 'stage-authority',
      order: 2,
      stage: '2. Authority Framing & Fake Reference IDs',
      status: stage2Snippets.length > 0 ? 'observed' : stage2Reported ? 'reported' : 'not-observed',
      summary:
        'Caller claims to transfer the call to CBI, ED, Cyber Cell, Customs, or a Magistrate with fake FIR/warrant numbers.',
      evidenceSnippets: stage2Snippets,
    },
    {
      id: 'stage-isolation',
      order: 3,
      stage: '3. Coercive Isolation & Arrest Intimidation',
      status: stage3Snippets.length > 0 ? 'observed' : stage3Reported ? 'reported' : 'not-observed',
      summary:
        'Victim is pressured to stay on Skype/WhatsApp/Zoom video call, remain silent from family, and fear immediate arrest.',
      evidenceSnippets: stage3Snippets,
    },
    {
      id: 'stage-coercion',
      order: 4,
      stage: '4. Financial Escrow Demand or Remote Takeover',
      status: stage4Snippets.length > 0 ? 'observed' : stage4Reported ? 'reported' : 'not-observed',
      summary:
        'Escalates to demanding "RBI/safe-custody" transfers, breaking FDs, or installing screen-sharing / APK tools.',
      evidenceSnippets: stage4Snippets,
    },
  ];
}

export interface AssessDigitalArrestInput {
  mode: DigitalArrestAssessmentMode;
  messageText?: string;
  transcriptText?: string;
  turns?: TranscriptTurn[];
  questionnaire?: QuestionnaireResponses;
  selectedSituations?: EmergencySituationId[];
  analyzedAt?: string;
}

export type AssessDigitalArrestOutcome =
  | { success: true; data: DigitalArrestAssessmentResult }
  | { success: false; error: string };

/**
 * Unified, deterministic Digital Arrest assessment engine.
 * Delegates all text/transcript pattern analysis to `analyzeThreat` and all
 * scoring to `calculateExplainableScore` so there is never a competing score source.
 */
export function assessDigitalArrest(
  input: AssessDigitalArrestInput,
): AssessDigitalArrestOutcome {
  const turns =
    input.turns && input.turns.length > 0
      ? input.turns.filter((t) => t.text.trim().length > 0)
      : input.transcriptText
        ? parseTranscriptText(input.transcriptText)
        : [];

  // Exclude recipient/victim defensive lines only? No — keep full context for protective/educational checks,
  // while labeling speaker turns cleanly.
  const combinedText = [
    input.messageText?.trim() ?? '',
    turns.map((t) => (t.speaker !== 'unknown' ? `${t.speaker.toUpperCase()}: ${t.text}` : t.text)).join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
    .trim();

  const questionnaireEval = input.questionnaire
    ? evaluateDigitalArrestQuestionnaire(input.questionnaire)
    : null;

  const hasText = combinedText.length >= 4;
  const hasQuestionnaire = Boolean(questionnaireEval && questionnaireEval.answeredCount > 0);

  if (!hasText && !hasQuestionnaire) {
    return {
      success: false,
      error:
        'Provide a suspicious message, conversation transcript, or answer at least one guided risk question.',
    };
  }

  let baseScan: ScanResult | null = null;
  if (hasText) {
    const outcome = analyzeThreat(combinedText, {
      mode: 'digital-arrest',
      analyzedAt: input.analyzedAt,
    });
    if (!outcome.success) {
      return { success: false, error: outcome.error };
    }
    baseScan = outcome.data;
  }

  const combinedFindings: DetectionFinding[] = [
    ...(baseScan?.findings ?? []),
    ...(questionnaireEval?.findings ?? []),
  ];

  const scoring = calculateExplainableScore(combinedFindings);
  const vectorScores = computeThreatVectorScores(
    scoring.scoreContributions,
    scoring.deduplicatedFindings,
  );
  const explanations = buildPlainEnglishExplanations(
    scoring.deduplicatedFindings,
    scoring.contextualModifiers,
    baseScan?.extractedIocs,
  );

  if (questionnaireEval && questionnaireEval.uncertaintyNotices.length > 0) {
    explanations.push(
      `${questionnaireEval.unknownIds.length} questionnaire item(s) marked Unknown — verify independently rather than assuming safety.`,
    );
  }

  const recommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: (baseScan?.urlDetails.length ?? 0) > 0,
  });

  const manipulationIndicators = buildManipulationIndicators(scoring.deduplicatedFindings);
  const hasCoerciveSignals = scoring.deduplicatedFindings.some(
    (f) =>
      f.signalGroup === 'arrest-threat' ||
      f.signalGroup === 'coercive-isolation' ||
      f.signalGroup === 'authority-impersonation' ||
      f.signalGroup === 'financial-demand' ||
      f.signalGroup === 'financial-handle-coercion',
  );

  const authorityInspection = classifyAuthorityReferences(combinedText, {
    hasCoerciveSignals,
  });

  const emergencyDecision = evaluateEmergencyPolicy({
    situations: input.selectedSituations,
    questionnaire: input.questionnaire,
    findings: scoring.deduplicatedFindings,
  });

  const timeline = buildIncidentTimeline({
    findings: scoring.deduplicatedFindings,
    transcriptTurns: turns,
    questionnaireYesIds: questionnaireEval?.yesIds ?? [],
  });

  const mergedScanResult: ScanResult = baseScan
    ? {
        ...baseScan,
        riskScore: scoring.riskScore,
        riskLevel: scoring.riskLevel,
        categories: scoring.categories,
        findings: scoring.deduplicatedFindings,
        scoreContributions: scoring.scoreContributions,
        contextualModifiers: scoring.contextualModifiers,
        recommendations,
        vectorScores,
        explanations,
        limitations: Array.from(
          new Set([...baseScan.limitations, authorityInspection.disclaimer]),
        ),
        communicationAssessment: baseScan.communicationAssessment
          ? {
              ...baseScan.communicationAssessment,
              findings: scoring.deduplicatedFindings,
              manipulationIndicators,
            }
          : undefined,
      }
    : {
        scanId: `cs-da-${Date.now().toString(36)}`,
        engineVersion: SCORING_ENGINE_VERSION,
        rulesVersion: RULES_VERSION,
        inputType: 'text',
        riskScore: scoring.riskScore,
        riskLevel: scoring.riskLevel,
        categories: scoring.categories,
        findings: scoring.deduplicatedFindings,
        scoreContributions: scoring.scoreContributions,
        contextualModifiers: scoring.contextualModifiers,
        recommendations,
        extractedUrls: [],
        urlDetails: [],
        detectedLanguageHints: ['English'],
        vectorScores,
        explanations,
        analyzedAt: input.analyzedAt ?? new Date().toISOString(),
        durationMs: 1,
        limitations: [
          authorityInspection.disclaimer,
          'Guided questionnaire assessment relies on self-reported situational answers.',
        ],
        analyzedContentPreview: truncateSafely(
          redactSensitiveText(
            `Digital Arrest Guided Questionnaire (${questionnaireEval?.completenessLabel ?? 'assessed'})`,
          ),
          180,
        ),
        communicationAssessment: {
          channel: 'unknown',
          channelSource: 'auto',
          channelConfidence: 'low',
          categories: ['digital-arrest'],
          attachmentIndicators: [],
          manipulationIndicators,
          sensitiveDataIndicators: [],
          findings: scoring.deduplicatedFindings,
          coverage: {
            channelDetection: 'incomplete',
            contentAnalysis: 'skipped',
            urlExtraction: 'skipped',
            senderAnalysis: 'not-applicable',
            headerAuthentication: 'not-applicable',
            attachmentMetadata: 'not-applicable',
            externalReputation: 'not-run',
            summaryLabel: 'Guided Digital Arrest Questionnaire',
            missingInputs: ['No message or transcript text provided.'],
          },
          limitations: [authorityInspection.disclaimer],
        },
      };

  return {
    success: true,
    data: {
      mode: input.mode,
      scanResult: mergedScanResult,
      authorityInspection,
      questionnaireEvaluation: questionnaireEval,
      emergencyDecision,
      timeline,
      transcriptTurns: turns,
    },
  };
}
