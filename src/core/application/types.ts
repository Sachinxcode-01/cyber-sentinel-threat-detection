import type {
  DetectionFinding,
  RiskLevel,
  SafetyRecommendation,
  ScoreContribution,
  ContextualModifier,
} from '@/core/detection/types';

export type ApplicationAnalysisMode =
  | 'apk-file'
  | 'install-url'
  | 'permissions'
  | 'file-hash'
  | 'install-message';

export type InstallationSourceId =
  | 'official-marketplace'
  | 'official-website'
  | 'messaging-app'
  | 'email-attachment'
  | 'unknown-website'
  | 'unverified-link'
  | 'unknown';

export type PermissionCategory =
  | 'network'
  | 'storage-media'
  | 'camera'
  | 'microphone'
  | 'contacts'
  | 'sms'
  | 'location'
  | 'phone'
  | 'notifications'
  | 'background'
  | 'bluetooth'
  | 'app-install'
  | 'accessibility'
  | 'device-admin'
  | 'overlay'
  | 'other';

export type PermissionApprovalType =
  | 'normal'
  | 'runtime-dangerous'
  | 'special-access'
  | 'manifest-service'
  | 'signature-or-privileged';

export type PermissionSensitivity = 'low' | 'moderate' | 'high' | 'special';

export interface AndroidPermissionDefinition {
  id: string;
  name: string;
  displayName: string;
  category: PermissionCategory;
  approvalType: PermissionApprovalType;
  sensitivity: PermissionSensitivity;
  description: string;
  legitimateUses: string[];
  securityConsiderations: string[];
  androidVersionNotes?: string[];
  sourceUrl: string;
  reviewedAt: string;
}

export interface PermissionCategoryMeta {
  id: PermissionCategory;
  label: string;
  plainSummary: string;
  defaultSensitivity: PermissionSensitivity;
}

export interface ClassifiedPermission {
  rawName: string;
  shortName: string;
  definition: AndroidPermissionDefinition | null;
  category: PermissionCategory;
  approvalType: PermissionApprovalType;
  sensitivity: PermissionSensitivity;
  plainTitle: string;
  securityNote: string;
}

export interface PermissionCombinationRule {
  id: string;
  title: string;
  requiredGroups: string[][];
  severity: RiskLevel;
  weight: number;
  explanation: string;
  legitimatePossibilities: string[];
  requiresSuspiciousContext?: boolean;
}

export interface PermissionCombinationMatch {
  id: string;
  title: string;
  severity: RiskLevel;
  weight: number;
  matchedPermissions: string[];
  explanation: string;
  legitimatePossibilities: string[];
}

export interface PermissionAnalysisResult {
  requestedPermissions: ClassifiedPermission[];
  unknownPermissions: string[];
  combinations: PermissionCombinationMatch[];
  categoryCounts: Record<string, number>;
  runtimeSensitiveCount: number;
  specialCapabilityCount: number;
  normalCount: number;
  limitations: string[];
}

export interface TrustedAppReference {
  id: string;
  organization: string;
  appName: string;
  category: 'banking' | 'payment' | 'government' | 'telecommunications' | 'messaging';
  verifiedPackageIds: string[];
  aliases: string[];
  officialSourceUrl: string;
  reviewedAt: string;
  verifiedCertificateSha256?: string[];
}

export interface PackageIdentitySignal {
  id: string;
  title: string;
  severity: RiskLevel;
  explanation: string;
  evidence: string;
  weight: number;
}

export interface PackageIdentityAssessment {
  packageName: string | null;
  appLabel: string | null;
  reportedPublisher: string | null;
  claimedOrganization: string | null;
  matchedReference: TrustedAppReference | null;
  status:
    | 'reference-package-match'
    | 'potential-impersonation'
    | 'unrecognized-package'
    | 'unavailable';
  impersonationSignals: PackageIdentitySignal[];
  limitations: string[];
}

export type CertificateVerificationStatus =
  | 'verified'
  | 'metadata-inspected-only'
  | 'verification-unavailable'
  | 'invalid-or-unsupported'
  | 'not-checked';

export interface CertificateMetadata {
  slot: number;
  sourceEntry: string;
  signingScheme: 'v1-jar' | 'v2-apk-sig' | 'v3-apk-sig' | 'unknown';
  subject: string;
  issuer: string;
  serialNumber: string;
  notBefore: string | null;
  notAfter: string | null;
  sha256Fingerprint: string;
  selfSigned: boolean | null;
}

export interface CertificateInspectionSummary {
  status: CertificateVerificationStatus;
  statusLabel: string;
  schemesDetected: string[];
  certificateCount: number;
  certificates: CertificateMetadata[];
  limitations: string[];
}

export type ComponentType = 'activity' | 'service' | 'receiver' | 'provider';

export interface DeclaredComponentInfo {
  type: ComponentType;
  name: string;
  exported: boolean | null;
  permission: string | null;
  actions: string[];
  isAccessibilityService: boolean;
  isDeviceAdminReceiver: boolean;
  exposureNote: string;
}

export interface ComponentInspectionSummary {
  totalComponents: number;
  activities: DeclaredComponentInfo[];
  services: DeclaredComponentInfo[];
  receivers: DeclaredComponentInfo[];
  providers: DeclaredComponentInfo[];
  exportedCount: number;
  unprotectedExportedCount: number;
  accessibilityServices: DeclaredComponentInfo[];
  deviceAdminReceivers: DeclaredComponentInfo[];
  limitations: string[];
}

export interface ArchiveValidationSummary {
  valid: boolean;
  fileSizeBytes: number;
  entryCount: number;
  totalDeclaredUncompressedBytes: number;
  hasAndroidManifest: boolean;
  hasResourcesArsc: boolean;
  hasDexFiles: boolean;
  dexCount: number;
  nativeLibAbis: string[];
  nestedArchives: string[];
  duplicateEntries: string[];
  warnings: string[];
  errorCode?:
    | 'UNSUPPORTED_EXTENSION'
    | 'EMPTY_FILE'
    | 'OVERSIZED_FILE'
    | 'INVALID_SIGNATURE'
    | 'CORRUPT_ARCHIVE'
    | 'TOO_MANY_ENTRIES'
    | 'EXCESSIVE_DECOMPRESSED_SIZE'
    | 'EXCESSIVE_COMPRESSION_RATIO'
    | 'PATH_TRAVERSAL_DETECTED'
    | 'DUPLICATE_ENTRIES_DETECTED'
    | 'MANIFEST_UNAVAILABLE'
    | 'PROCESSING_TIMEOUT';
  errorMessage?: string;
}

export interface ApkApplicationFlags {
  debuggable: boolean | null;
  allowBackup: boolean | null;
  usesCleartextTraffic: boolean | null;
  testOnly: boolean | null;
}

export interface ApkStaticMetadata {
  packageName: string | null;
  appLabel: string | null;
  appLabelStatus: 'resolved' | 'resource-ref-unresolved' | 'unavailable';
  versionName: string | null;
  versionCode: number | null;
  minSdkVersion: number | null;
  targetSdkVersion: number | null;
  compileSdkVersion: number | null;
  fileSizeBytes: number;
  sha256: string | null;
  requestedPermissions: string[];
  declaredFeatures: string[];
  applicationFlags: ApkApplicationFlags;
  components: ComponentInspectionSummary | null;
  certificates: CertificateInspectionSummary;
  archive: ArchiveValidationSummary;
  extractionStatus: 'complete' | 'partial' | 'unavailable';
  limitations: string[];
}

export type FileReputationStatus =
  | 'report-found'
  | 'not-found'
  | 'unavailable'
  | 'not-checked'
  | 'rate-limited'
  | 'error';

export interface FileReputationResult {
  providerId: string;
  providerName?: string;
  status: FileReputationStatus;
  sha256: string;
  maliciousCount?: number;
  suspiciousCount?: number;
  harmlessCount?: number;
  undetectedCount?: number;
  analysisDate?: string;
  checkedAt?: string;
  attribution?: string;
  statusDetail?: string;
  limitations: string[];
}

export interface ApplicationRadarDimension {
  key:
    | 'permission-sensitivity'
    | 'identity-concerns'
    | 'installation-source'
    | 'static-configuration'
    | 'reputation-evidence'
    | 'communication-context';
  label: string;
  shortLabel: string;
  score: number | null;
  assessed: boolean;
  description: string;
  evidenceRefs: string[];
}

export interface ApplicationAssessmentCoverage {
  inputValidation: 'completed' | 'failed';
  staticMetadata: 'completed' | 'partial' | 'not-applicable' | 'unavailable';
  permissionAnalysis: 'completed' | 'not-applicable' | 'no-permissions-declared';
  identityAnalysis: 'completed' | 'partial' | 'not-applicable';
  certificateMetadata: 'completed' | 'unavailable' | 'not-applicable';
  localFileFingerprint: 'completed' | 'not-applicable' | 'cancelled';
  externalReputation: 'completed' | 'not-found' | 'declined' | 'unavailable' | 'not-checked';
  summaryLabel: string;
  unavailableStages: string[];
}

export interface ApplicationSecurityReport {
  scanId: string;
  mode: ApplicationAnalysisMode;
  analyzedAt: string;
  durationMs: number;
  engineVersion: string;
  rulesVersion: string;
  installationSource: InstallationSourceId;
  claimedPurpose?: string;
  claimedOrganization?: string;
  submittedUrlDefanged?: string;
  submittedSha256?: string;
  apkMetadata: ApkStaticMetadata | null;
  permissionAnalysis: PermissionAnalysisResult | null;
  identityAssessment: PackageIdentityAssessment | null;
  reputation: FileReputationResult | null;
  radarDimensions: ApplicationRadarDimension[];
  riskScore: number;
  riskLevel: RiskLevel;
  findings: DetectionFinding[];
  scoreContributions: ScoreContribution[];
  contextualModifiers: ContextualModifier[];
  recommendations: SafetyRecommendation[];
  explanations: string[];
  coverage: ApplicationAssessmentCoverage;
  limitations: string[];
}

export interface ApkComparisonDiff {
  baselineLabel: string;
  candidateLabel: string;
  packageNameChanged: boolean;
  appLabelChanged: boolean;
  versionChanged: boolean;
  sha256Changed: boolean;
  targetSdkDelta: number | null;
  minSdkDelta: number | null;
  addedPermissions: string[];
  removedPermissions: string[];
  unchangedPermissions: string[];
  addedComponents: string[];
  removedComponents: string[];
  certificateFingerprintsChanged: boolean;
  baselineCertFingerprints: string[];
  candidateCertFingerprints: string[];
  notes: string[];
  limitations: string[];
}
