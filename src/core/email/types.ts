import type { RiskLevel } from '@/core/detection/types';

export type AuthMechanismStatus =
  | 'reported-pass'
  | 'reported-fail'
  | 'softfail'
  | 'neutral'
  | 'none'
  | 'temperror'
  | 'permerror'
  | 'unavailable'
  | 'unknown';

export interface AuthMechanismResult {
  mechanism: 'SPF' | 'DKIM' | 'DMARC';
  status: AuthMechanismStatus;
  rawToken?: string;
  domain?: string;
  explanation: string;
}

export interface EmailAuthenticationAssessment {
  provenanceLabel: 'Reported email authentication results';
  disclaimer: string;
  hasAuthenticationResultsHeader: boolean;
  spf: AuthMechanismResult;
  dkim: AuthMechanismResult;
  dmarc: AuthMechanismResult;
  rawAuthenticationResults: string[];
  anomalies: string[];
}

export interface EmailHeaderEntry {
  name: string;
  value: string;
  sanitizedValue: string;
  duplicateCount: number;
}

export interface ReceivedHopSummary {
  index: number;
  rawSanitized: string;
  fromHost: string | null;
  byHost: string | null;
  timestamp: string | null;
}

export interface SenderIdentityMismatch {
  kind:
    | 'display-name-brand-claim'
    | 'display-name-email-spoof'
    | 'reply-to-domain-difference'
    | 'return-path-domain-difference'
    | 'brand-domain-impersonation'
    | 'unicode-sender-domain'
    | 'body-org-domain-mismatch';
  severity: RiskLevel;
  title: string;
  explanation: string;
  contextualNote: string;
}

export interface SenderAssessment {
  displayName: string | null;
  senderAddress: string | null;
  maskedSenderAddress: string | null;
  senderDomain: string | null;
  registrableDomain: string | null;
  replyToAddress: string | null;
  maskedReplyToAddress: string | null;
  replyToDomain: string | null;
  replyToRegistrableDomain: string | null;
  returnPathAddress: string | null;
  returnPathDomain: string | null;
  returnPathRegistrableDomain: string | null;
  claimedOrganizations: string[];
  isOfficialVerifiedSenderDomain: boolean;
  verifiedOrganizationName: string | null;
  hasUnicodeDomain: boolean;
  unicodeNotes: string[];
  replyToDiffers: boolean;
  returnPathDiffers: boolean;
  mismatches: SenderIdentityMismatch[];
  limitations: string[];
}

export interface AttachmentIndicator {
  id: string;
  filename: string;
  extension: string;
  declaredMimeType: string;
  declaredSizeBytes: number | null;
  hasMultipleExtensions: boolean;
  isExecutableOrScript: boolean;
  isArchive: boolean;
  hasMimeMismatch: boolean;
  riskLevel: RiskLevel;
  warnings: string[];
  assessmentNotice: 'Attachment metadata assessment only — file contents have not been verified for malware.';
}

export interface ParsedEmailResult {
  success: true;
  inputFormat: 'raw-eml' | 'manual-fields' | 'content-only';
  subject: string;
  fromRaw: string;
  replyToRaw: string;
  returnPathRaw: string;
  toRaw: string;
  dateRaw: string;
  messageIdSanitized: string;
  contentType: string;
  headers: EmailHeaderEntry[];
  receivedHops: ReceivedHopSummary[];
  authenticationResultsRaw: string[];
  plainTextBody: string;
  convertedHtmlText: string;
  combinedBodyText: string;
  attachments: AttachmentIndicator[];
  warnings: string[];
  truncated: boolean;
}

export interface ParsedEmailError {
  success: false;
  code: 'INVALID_EMAIL_FORMAT' | 'OVERSIZED_EMAIL' | 'PARSING_FAILURE' | 'EXCESSIVE_MIME_DEPTH';
  error: string;
}

export type SafeEmailParseOutcome = ParsedEmailResult | ParsedEmailError;
