import type { DetectionFinding, ScanResult } from '@/core/detection/types';

export type DigitalArrestAssessmentMode = 'message' | 'transcript' | 'questionnaire' | 'combined';

export type QuestionnaireAnswerValue = 'yes' | 'no' | 'unknown';

export type QuestionnaireResponses = Record<string, QuestionnaireAnswerValue>;

export interface TranscriptTurn {
  id: string;
  speaker: 'caller' | 'recipient' | 'unknown';
  text: string;
  timestampLabel?: string;
}

export interface AuthorityRegistryEntry {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  legitimateContactNote: string;
  neverDoes: string;
  officialVerifyUrl: string;
}

export interface AuthorityClaimMatch {
  entry: AuthorityRegistryEntry;
  matchedAliases: string[];
  contextClassification: 'coercive-impersonation' | 'protective-or-educational' | 'ambiguous-reference';
}

export interface AuthorityInspectionResult {
  matches: AuthorityClaimMatch[];
  hasCoerciveImpersonation: boolean;
  hasOrdinaryOrEducationalReference: boolean;
  officerIdentityVerificationPossible: false;
  disclaimer: string;
}

export interface QuestionnaireQuestion {
  id: string;
  prompt: string;
  category: 'isolation' | 'threat' | 'authority' | 'financial' | 'takeover' | 'incident' | 'lure';
  signalGroup: string;
  weight: number;
  unknownGuidance: string;
}

export interface QuestionnaireEvaluation {
  answeredCount: number;
  yesIds: string[];
  noIds: string[];
  unknownIds: string[];
  findings: DetectionFinding[];
  uncertaintyNotices: string[];
  completenessLabel: string;
}

export type EmergencySituationId =
  | 'ongoing-communication'
  | 'immediate-payment-demand'
  | 'money-transferred'
  | 'credentials-disclosed'
  | 'suspicious-app-installed'
  | 'remote-access-granted';

export interface EmergencyActionPlan {
  situationId: EmergencySituationId;
  title: string;
  urgencyLevel: 'critical-emergency' | 'urgent-containment';
  immediateSteps: string[];
  doNotDo: string[];
  evidenceToPreserve: string[];
  officialNote: string;
}

export interface EmergencyDecision {
  triggerEmergency: boolean;
  severity: 'critical-emergency' | 'urgent-containment' | 'precautionary';
  activeSituations: EmergencySituationId[];
  headline: string;
  summary: string;
  actionPlans: EmergencyActionPlan[];
  indiaHelpline: '1930';
  indiaPortalUrl: 'https://cybercrime.gov.in/';
  policyNotes: string[];
}

export interface IncidentTimelineStage {
  id: string;
  order: number;
  stage: string;
  status: 'observed' | 'reported' | 'not-observed';
  summary: string;
  evidenceSnippets: string[];
}

export interface DigitalArrestAssessmentResult {
  mode: DigitalArrestAssessmentMode;
  scanResult: ScanResult;
  authorityInspection: AuthorityInspectionResult;
  questionnaireEvaluation: QuestionnaireEvaluation | null;
  emergencyDecision: EmergencyDecision;
  timeline: IncidentTimelineStage[];
  transcriptTurns: TranscriptTurn[];
}
