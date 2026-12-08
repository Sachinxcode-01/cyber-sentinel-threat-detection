import type { FullUrlAnalysisResult } from '@/core/url/types';
import type { ReputationResult } from '@/services/intelligence/providers/provider.interface';
import type { AssessmentCoverageStatus } from '@/services/intelligence/reputation-aggregator';

export type ThreatCategory =
  | 'phishing'
  | 'deceptive-url'
  | 'digital-arrest'
  | 'malicious-application'
  | 'financial-fraud'
  | 'social-engineering'
  | 'unknown';

export type RiskLevel = 'low' | 'caution' | 'suspicious' | 'high' | 'critical';

export type InputType = 'text' | 'url' | 'apk' | 'mixed';

export type InputTypePreference = 'auto' | InputType;

export type ScannerMode =
  | 'unified'
  | 'phishing'
  | 'url'
  | 'digital-arrest'
  | 'application';

export type RecommendationActionType =
  | 'link-safety'
  | 'credential-protection'
  | 'verify-channel'
  | 'payment-safety'
  | 'app-hygiene'
  | 'remote-access'
  | 'emergency-support';

export interface SafetyRecommendation {
  id: string;
  priority: 'immediate' | 'high' | 'recommended';
  title: string;
  description: string;
  actionType: RecommendationActionType;
  relatedCategories: ThreatCategory[];
}

export interface RedactedQueryParam {
  key: string;
  value: string;
  redacted: boolean;
}

export interface AnalyzedUrlDetails {
  id: string;
  /** Defanged URL representation (hxxp:// or hxxps://) safe for non-clickable UI rendering. */
  rawDefanged: string;
  protocol: string;
  hostname: string;
  registrableDomain: string | null;
  subdomain: string | null;
  port: string | null;
  path: string;
  redactedQueryParams: RedactedQueryParam[];
  isIpAddress: boolean;
  isPrivateOrLocalHost: boolean;
  isPunycode: boolean;
  isShortener: boolean;
  hasEmbeddedCredentials: boolean;
  hasSuspiciousExtension: boolean;
  dangerousScheme: boolean;
  warnings: string[];
  startIndex: number;
  endIndex: number;
}

export interface DetectionFinding {
  id: string;
  ruleId: string;
  signalGroup: string;
  category: ThreatCategory;
  title: string;
  description: string;
  evidence: string;
  severity: RiskLevel;
  weight: number;
  startIndex?: number;
  endIndex?: number;
}

export interface ScoreContribution {
  signalGroup: string;
  category: ThreatCategory;
  label: string;
  rawWeight: number;
  appliedWeight: number;
  capped: boolean;
  findingIds: string[];
}

export interface ContextualModifier {
  id: string;
  label: string;
  bonusWeight: number;
  reason: string;
  categories: ThreatCategory[];
}

export interface ScanCoverageBreakdown {
  localStructural: 'completed' | 'skipped';
  domainAnalysis: 'completed' | 'skipped';
  unicodeInspection: 'completed' | 'skipped';
  assessmentStatus: AssessmentCoverageStatus;
  coverageLabel: string;
}

export interface ScanReputationSummary {
  assessmentStatus: AssessmentCoverageStatus;
  coverageLabel: string;
  providers: ReputationResult[];
  distinctThreatCategories: string[];
  hasListedThreat: boolean;
  checkedAt: string | null;
  coverage: ScanCoverageBreakdown;
}

export interface ThreatVectorScores {
  phishing: number;
  urlDeception: number;
  authorityCoercion: number;
  maliciousApp: number;
  socialEngineering: number;
}

export interface DetectionModuleStatus {
  moduleId: 'url-reputation' | 'apk-analyzer' | 'nlp-coercion' | 'financial-verifier';
  label: string;
  mode: 'live-api' | 'heuristic-fallback' | 'skipped';
  detail: string;
}

export interface ExtractedDomainAgeInfo {
  domain: string;
  ageDays: number | null;
  createdAt: string | null;
  rdapStatus: 'checked' | 'unavailable' | 'skipped' | 'heuristic-fallback';
  newlyRegistered: boolean;
}

export interface ExtractedCryptoAddress {
  currency: 'BTC' | 'ETH' | 'USDT-ERC20' | 'USDT-TRC20';
  address: string;
  flagged: boolean;
  source: string;
  reason?: string;
}

export interface ExtractedIocs {
  urls: string[];
  domains: ExtractedDomainAgeInfo[];
  upiIds: string[];
  bankAccounts: string[];
  ifscCodes: string[];
  cryptoAddresses: ExtractedCryptoAddress[];
  phoneNumbers: string[];
  claimedAgencies: string[];
  badgeOrCaseNumbers: string[];
  apkPermissions: string[];
  c2Webhooks: string[];
  suspiciousIps: string[];
  sha256Hashes: string[];
}

export interface ScanResult {
  scanId: string;
  engineVersion: string;
  rulesVersion: string;
  inputType: InputType;
  riskScore: number;
  riskLevel: RiskLevel;
  categories: ThreatCategory[];
  findings: DetectionFinding[];
  scoreContributions: ScoreContribution[];
  contextualModifiers: ContextualModifier[];
  recommendations: SafetyRecommendation[];
  extractedUrls: string[];
  urlDetails: AnalyzedUrlDetails[];
  urlAnalyses?: FullUrlAnalysisResult[];
  reputation?: ScanReputationSummary;
  detectedLanguageHints?: string[];
  vectorScores?: ThreatVectorScores;
  explanations?: string[];
  extractedIocs?: ExtractedIocs;
  moduleStatuses?: DetectionModuleStatus[];
  analyzedAt: string;
  durationMs: number;
  limitations: string[];
  /** Preserved sanitized original content for safe React highlight rendering in transient memory. */
  analyzedContentPreview: string;
}

export interface NormalizedTextResult {
  original: string;
  normalized: string;
  /**
   * Maps each character index i in `normalized` to [start, end) in `original`.
   */
  offsetMap: Array<[number, number]>;
}

export interface ExtractedUrlSpan {
  raw: string;
  startIndex: number;
  endIndex: number;
}

export interface DetectorContext {
  original: string;
  normalized: string;
  offsetMap: Array<[number, number]>;
  inputType: InputType;
  mode: ScannerMode;
  extractedUrls: ExtractedUrlSpan[];
  hasProtectiveGuidance: boolean;
  hasEducationalContext: boolean;
}
