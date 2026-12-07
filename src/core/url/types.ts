import type {
  AnalyzedUrlDetails,
  DetectionFinding,
  RedactedQueryParam,
  RiskLevel,
  ThreatCategory,
} from '@/core/detection/types';

export type IpClassification =
  | 'not-ip'
  | 'public'
  | 'loopback'
  | 'private-rfc1918'
  | 'cgnat'
  | 'link-local'
  | 'cloud-metadata'
  | 'ula'
  | 'unspecified'
  | 'multicast'
  | 'reserved';

export interface IpAddressInspection {
  isIp: boolean;
  version: 4 | 6 | null;
  rawHost: string;
  canonicalIp: string | null;
  classification: IpClassification;
  isInternalOrRestricted: boolean;
  isAlternateRepresentation: boolean;
  explanation: string | null;
}

export interface UnicodeConfusableMatch {
  character: string;
  codePoint: string;
  script: string;
  lookalikeAscii: string;
  label: string;
}

export interface UnicodeInspectionResult {
  asciiHostname: string;
  unicodeHostname: string;
  isPunycode: boolean;
  hasNonAscii: boolean;
  scriptsDetected: string[];
  hasMixedScriptLabels: boolean;
  mixedScriptLabels: string[];
  hasInvisibleChars: boolean;
  hasBidiChars: boolean;
  confusableMatches: UnicodeConfusableMatch[];
  warnings: string[];
  explanation: string | null;
}

export interface DomainParseInfo {
  hostname: string;
  registrableDomain: string | null;
  publicSuffix: string | null;
  domainWithoutSuffix: string | null;
  subdomain: string | null;
  subdomainDepth: number;
  isIp: boolean;
  hasSuspiciousTld: boolean;
}

export interface ProtocolInspectionResult {
  protocol: string;
  isSupportedWebScheme: boolean;
  isDangerousScheme: boolean;
  isUnencryptedHttp: boolean;
  port: string | null;
  isUnusualPort: boolean;
  hasEmbeddedCredentials: boolean;
  warnings: string[];
}

export interface QueryInspectionResult {
  parameterNames: string[];
  redactedParams: RedactedQueryParam[];
  hasSensitiveParams: boolean;
  sensitiveParamKeys: string[];
  hasRedirectParams: boolean;
  redirectParamKeys: string[];
  totalParams: number;
}

export interface BrandImpersonationMatch {
  brand: string;
  organization: string;
  category: string;
  matchType:
    | 'subdomain'
    | 'lookalike-domain'
    | 'confusable-lookalike'
    | 'brand-credential-path';
  matchedAlias: string;
  officialDomains: readonly string[];
  verificationSource: string;
  explanation: string;
}

export interface BrandImpersonationResult {
  isOfficialVerifiedDomain: boolean;
  matchedOfficialOrganization: string | null;
  matches: BrandImpersonationMatch[];
  datasetVersion: string;
}

export type IndicatorStrength = 'strong' | 'moderate' | 'weak';

export interface StructuralIndicator {
  id: string;
  ruleId: string;
  signalGroup: string;
  strength: IndicatorStrength;
  category: ThreatCategory;
  title: string;
  description: string;
  evidence: string;
  severity: RiskLevel;
  weight: number;
}

export interface ReputationEligibility {
  eligible: boolean;
  reason: string;
  hasSensitiveComponents: boolean;
  sensitiveReasons: string[];
  isInternalOrRestricted: boolean;
  internalReason: string | null;
}

export interface ParsedUrlComponents {
  originalInput: string;
  defangedUrl: string;
  normalizedInput: string;
  valid: boolean;
  parseError: string | null;
  protocol: string;
  hostname: string;
  asciiHostname: string;
  unicodeHostname: string;
  registrableDomain: string | null;
  publicSuffix: string | null;
  subdomain: string | null;
  port: string | null;
  path: string;
  queryParamNames: string[];
  redactedQueryParams: RedactedQueryParam[];
  hasFragment: boolean;
  hasEmbeddedCredentials: boolean;
  ipAddress: IpAddressInspection;
}

export interface FullUrlAnalysisResult {
  parsed: ParsedUrlComponents;
  protocolInfo: ProtocolInspectionResult;
  domainInfo: DomainParseInfo;
  unicodeInfo: UnicodeInspectionResult;
  brandInfo: BrandImpersonationResult;
  queryInfo: QueryInspectionResult;
  isShortener: boolean;
  hasSuspiciousExtension: boolean;
  indicators: StructuralIndicator[];
  eligibility: ReputationEligibility;
  /** Phase 02 compatible summary structure */
  details: AnalyzedUrlDetails;
  findings: DetectionFinding[];
}
