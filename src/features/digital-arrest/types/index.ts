import type {
  DigitalArrestAssessmentMode,
  DigitalArrestAssessmentResult,
  QuestionnaireAnswerValue,
  QuestionnaireResponses,
  TranscriptTurn,
} from '@/core/digital-arrest/types';

export type {
  DigitalArrestAssessmentMode,
  DigitalArrestAssessmentResult,
  QuestionnaireAnswerValue,
  QuestionnaireResponses,
  TranscriptTurn,
};

export interface DigitalArrestExamplePreset {
  id: string;
  label: string;
  mode: DigitalArrestAssessmentMode;
  messageText?: string;
  transcriptText?: string;
  questionnaire?: QuestionnaireResponses;
}
