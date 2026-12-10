import { assessPackageIdentity, getInstallationSourceMeta } from '@/core/application/package-analyzer';
import { analyzeAndroidPermissions } from '@/core/application/permission-analyzer';
import { analyzeInstallationSource } from '@/core/application/source-analyzer';
import type {
  ApkStaticMetadata,
  ApplicationAnalysisMode,
  ApplicationAssessmentCoverage,
  ApplicationRadarDimension,
  ApplicationSecurityReport,
  FileReputationResult,
  InstallationSourceId,
  PackageIdentityAssessment,
  PermissionAnalysisResult,
} from '@/core/application/types';
import { normalizeSha256 } from '@/core/crypto/file-hash';
import { analyzeThreat } from '@/core/detection/engine';
import type {
  DetectionFinding,
  SafetyRecommendation,
  ScanResult,
} from '@/core/detection/types';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import { RULES_VERSION, SCORING_ENGINE_VERSION, SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import {
  buildPlainEnglishExplanations,
  calculateExplainableScore,
  computeThreatVectorScores,
} from '@/core/scoring/scoring-engine';
import appSafetyCatalogJson from '@/data/application-security/safety-recommendations.json';

interface AppSafetyRule {
  id: string;
  trigger: string;
  priority: SafetyRecommendation['priority'];
  title: string;
  description: string;
  actionType: SafetyRecommendation['actionType'];
}

const APP_SAFETY_RULES = (appSafetyCatalogJson as { rules: AppSafetyRule[] }).rules;

export interface EvaluateApplicationInput {
  mode: ApplicationAnalysisMode;
  installationSource?: InstallationSourceId;
  claimedPurpose?: string;
  claimedOrganization?: string;
  apkMetadata?: ApkStaticMetadata | null;
  selectedPermissions?: string[];
  installUrl?: string;
  installMessage?: string;
  sha256?: string;
  fileReputation?: FileReputationResult | null;
  reputationDeclined?: boolean;
  analyzedAt?: string;
  durationMs?: number;
}

function createAppScanId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `app-${globalThis.crypto.randomUUID().slice(0, 12)}`;
  }
  return `app-${Date.now().toString(36)}`;
}

function buildFileReputationFindings(rep: FileReputationResult | null | undefined): DetectionFinding[] {
  if (!rep || rep.status !== 'report-found') return [];
  const malicious = rep.maliciousCount ?? 0;
  const suspicious = rep.suspiciousCount ?? 0;
  if (malicious <= 0 && suspicious <= 0) return [];

  const isHighOrCritical = malicious >= 3 || malicious + suspicious >= 5;
  return [
    {
      id: `APP-REP-${rep.providerId}-${rep.sha256.slice(0, 8)}`,
      ruleId: 'APP-REP-001',
      signalGroup: 'external-threat-intelligence',
      category: 'malicious-application',
      title: `External hash report flagged file (${malicious} malicious, ${suspicious} suspicious)`,
      description: `${rep.providerName ?? rep.providerId} returned an existing report for SHA-256 ${rep.sha256.slice(0, 12)}… showing ${malicious} malicious and ${suspicious} suspicious engine classification(s). Engine counts are historical indicators, not a calibrated malware probability.`,
      evidence: rep.sha256,
      severity: malicious >= 5 ? 'critical' : isHighOrCritical ? 'high' : 'suspicious',
      weight:
        malicious >= 5
          ? SIGNAL_WEIGHTS['external-threat-intelligence']
          : malicious >= 1
            ? 32
            : 18,
    },
  ];
}

function buildStaticMetadataFindings(meta: ApkStaticMetadata): DetectionFinding[] {
  const findings: DetectionFinding[] = [];

  if (meta.applicationFlags.debuggable === true) {
    findings.push({
      id: 'APP-STATIC-DEBUGGABLE',
      ruleId: 'APP-CFG-001',
      signalGroup: 'apk-static-config',
      category: 'malicious-application',
      title: 'Application manifest declares android:debuggable="true"',
      description:
        'Production Android applications should normally disable debuggable mode. Debuggable builds can expose internals or indicate an unofficial test/repackaged build.',
      evidence: 'android:debuggable="true"',
      severity: 'caution',
      weight: 8,
    });
  }

  if (meta.applicationFlags.usesCleartextTraffic === true) {
    findings.push({
      id: 'APP-STATIC-CLEARTEXT',
      ruleId: 'APP-CFG-002',
      signalGroup: 'apk-static-config',
      category: 'malicious-application',
      title: 'Manifest explicitly permits unencrypted HTTP cleartext traffic',
      description:
        'Declares android:usesCleartextTraffic="true", allowing unencrypted network connections if used by the application.',
      evidence: 'android:usesCleartextTraffic="true"',
      severity: 'caution',
      weight: 6,
    });
  }

  if (meta.archive.nestedArchives.length > 0) {
    findings.push({
      id: 'APP-STATIC-NESTED-ARCHIVE',
      ruleId: 'APP-CFG-003',
      signalGroup: 'apk-static-config',
      category: 'malicious-application',
      title: 'APK contains embedded nested archive files',
      description: `Detected ${meta.archive.nestedArchives.length} nested archive entry (${meta.archive.nestedArchives.slice(0, 2).join(', ')}). Nested archives are never extracted during local static inspection.`,
      evidence: meta.archive.nestedArchives.slice(0, 3).join(', '),
      severity: 'caution',
      weight: 8,
    });
  }

  if (meta.targetSdkVersion !== null && meta.targetSdkVersion < 29) {
    findings.push({
      id: 'APP-STATIC-LOW-SDK',
      ruleId: 'APP-CFG-004',
      signalGroup: 'apk-static-config',
      category: 'malicious-application',
      title: `Targets legacy Android SDK level (${meta.targetSdkVersion})`,
      description:
        'Targets an older Android API level (< API 29 / Android 10), bypassing newer runtime permission, background location, and scoped-storage protections.',
      evidence: `targetSdkVersion=${meta.targetSdkVersion}`,
      severity: 'caution',
      weight: 6,
    });
  }

  return findings;
}

function buildPermissionFindings(
  permAnalysis: PermissionAnalysisResult,
  hasUntrustedSource: boolean,
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];

  for (const combo of permAnalysis.combinations) {
    findings.push({
      id: `APP-PERM-${combo.id}`,
      ruleId: combo.id,
      signalGroup: 'permission-combo',
      category: 'malicious-application',
      title: combo.title,
      description: `${combo.explanation} Legitimate examples include: ${combo.legitimatePossibilities.join('; ')}.`,
      evidence: combo.matchedPermissions.join(' + '),
      severity: combo.severity,
      weight: combo.weight,
    });
  }

  // Only emit standalone special-capability indicator if not already captured by a combination
  const specialPerms = permAnalysis.requestedPermissions.filter(
    (p) => p.sensitivity === 'special',
  );
  if (specialPerms.length > 0 && permAnalysis.combinations.length === 0) {
    findings.push({
      id: 'APP-PERM-SPECIAL-001',
      ruleId: 'APP-PERM-SPECIAL',
      signalGroup: 'risky-permissions',
      category: 'malicious-application',
      title: `Requests ${specialPerms.length} special Android capability(ies)`,
      description:
        'Special capabilities (such as Accessibility Services, Display Over Other Apps, Device Admin, or Install Packages) require separate user approval and warrant verification of the app publisher.',
      evidence: specialPerms.map((p) => p.shortName).join(', '),
      severity: hasUntrustedSource ? 'high' : 'caution',
      weight: hasUntrustedSource ? 18 : 10,
    });
  }

  return findings;
}

function buildApplicationRecommendations(params: {
  baseRecommendations: SafetyRecommendation[];
  sourceIsUntrusted: boolean;
  hasSensitivePerms: boolean;
  hasIdentityConcern: boolean;
  hasRemoteAccess: boolean;
  hasReputationHit: boolean;
  isIncomplete: boolean;
}): SafetyRecommendation[] {
  const merged = new Map<string, SafetyRecommendation>();
  const addRule = (trigger: string) => {
    const rule = APP_SAFETY_RULES.find((r) => r.trigger === trigger);
    if (rule) {
      merged.set(rule.id, {
        id: rule.id,
        priority: rule.priority,
        title: rule.title,
        description: rule.description,
        actionType: rule.actionType,
        relatedCategories: ['malicious-application'],
      });
    }
  };

  if (params.hasReputationHit) addRule('reputation-flagged');
  if (params.sourceIsUntrusted) addRule('untrusted-source');
  if (params.hasIdentityConcern) addRule('identity-concern');
  if (params.hasRemoteAccess) addRule('remote-access');
  if (params.hasSensitivePerms) addRule('sensitive-permissions');
  if (params.isIncomplete) addRule('incomplete-inspection');

  for (const rec of params.baseRecommendations) {
    if (!merged.has(rec.id)) {
      merged.set(rec.id, rec);
    }
  }

  const priorityOrder: Record<SafetyRecommendation['priority'], number> = {
    immediate: 0,
    high: 1,
    recommended: 2,
  };

  return Array.from(merged.values()).sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );
}

export function buildApplicationRadarDimensions(params: {
  mode: ApplicationAnalysisMode;
  installationSource: InstallationSourceId;
  apkMetadata: ApkStaticMetadata | null;
  permissionAnalysis: PermissionAnalysisResult | null;
  identityAssessment: PackageIdentityAssessment | null;
  fileReputation: FileReputationResult | null;
  findings: DetectionFinding[];
  hasUrlFindings: boolean;
}): ApplicationRadarDimension[] {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const findingsFor = (groups: string[]) =>
    params.findings.filter((f) => groups.includes(f.signalGroup));

  const permFindings = findingsFor(['permission-combo', 'risky-permissions']);
  const permAssessed = Boolean(params.permissionAnalysis && params.permissionAnalysis.requestedPermissions.length > 0);
  const permScore = permAssessed
    ? clamp(
        permFindings.reduce((acc, f) => acc + f.weight * 2.2, 0) +
          (params.permissionAnalysis?.specialCapabilityCount ?? 0) * 10 +
          (params.permissionAnalysis?.runtimeSensitiveCount ?? 0) * 4,
      )
    : null;

  const idFindings = findingsFor(['app-identity-concern', 'brand-impersonation']);
  const idAssessed = Boolean(
    params.identityAssessment && params.identityAssessment.status !== 'unavailable',
  );
  const idScore = idAssessed
    ? clamp(idFindings.reduce((acc, f) => acc + f.weight * 3, 0))
    : null;

  const sourceMeta = getInstallationSourceMeta(params.installationSource);
  const sourceAssessed = params.installationSource !== 'unknown' || params.mode === 'install-url';
  const sourceFindings = findingsFor(['apk-installation', 'third-party-app-store', 'security-bypass']);
  const sourceScore = sourceAssessed
    ? clamp(
        (sourceMeta.isUntrustedSideload ? sourceMeta.contextRiskWeight * 3 : 0) +
          sourceFindings.reduce((acc, f) => acc + f.weight * 1.6, 0),
      )
    : null;

  const staticFindings = findingsFor([
    'apk-static-config',
    'deceptive-domain',
    'suspicious-url-structure',
    'dangerous-url-scheme',
  ]);
  const staticAssessed = Boolean(params.apkMetadata) || params.hasUrlFindings || params.mode === 'install-url';
  const staticScore = staticAssessed
    ? clamp(staticFindings.reduce((acc, f) => acc + f.weight * 3.2, 0))
    : null;

  const repAssessed = Boolean(
    params.fileReputation &&
      (params.fileReputation.status === 'report-found' ||
        params.fileReputation.status === 'not-found'),
  );
  const repScore = repAssessed
    ? params.fileReputation?.status === 'report-found'
      ? clamp(
          (params.fileReputation.maliciousCount ?? 0) * 18 +
            (params.fileReputation.suspiciousCount ?? 0) * 10,
        )
      : 0
    : null;

  const commFindings = findingsFor([
    'artificial-urgency',
    'remote-access',
    'c2-webhook',
    'credential-solicitation',
    'financial-demand',
    'authority-impersonation',
    'fear-manipulation',
  ]);
  const commAssessed = params.mode === 'install-message' || commFindings.length > 0;
  const commScore = commAssessed
    ? clamp(commFindings.reduce((acc, f) => acc + f.weight * 2.5, 0))
    : null;

  return [
    {
      key: 'permission-sensitivity',
      label: 'Permission Sensitivity',
      shortLabel: 'Permissions',
      score: permScore,
      assessed: permAssessed,
      description: 'Requested Android runtime permissions, special access, and combinations',
      evidenceRefs: permFindings.map((f) => f.title),
    },
    {
      key: 'identity-concerns',
      label: 'Identity Concerns',
      shortLabel: 'Identity',
      score: idScore,
      assessed: idAssessed,
      description: 'Package identifier vs. claimed organization or label consistency',
      evidenceRefs: idFindings.map((f) => f.title),
    },
    {
      key: 'installation-source',
      label: 'Installation Source',
      shortLabel: 'Source',
      score: sourceScore,
      assessed: sourceAssessed,
      description: 'Distribution channel risk (official store vs. sideload/chat/mirror)',
      evidenceRefs: [sourceMeta.label],
    },
    {
      key: 'static-configuration',
      label: 'Static Configuration',
      shortLabel: 'Static Config',
      score: staticScore,
      assessed: staticAssessed,
      description: 'Manifest debuggable/cleartext flags, target SDK, or URL structure',
      evidenceRefs: staticFindings.map((f) => f.title),
    },
    {
      key: 'reputation-evidence',
      label: 'Reputation Evidence',
      shortLabel: 'Reputation',
      score: repScore,
      assessed: repAssessed,
      description: 'Optional consented SHA-256 hash lookup findings',
      evidenceRefs: params.fileReputation?.statusDetail ? [params.fileReputation.statusDetail] : [],
    },
    {
      key: 'communication-context',
      label: 'Suspicious Context',
      shortLabel: 'Comm. Context',
      score: commScore,
      assessed: commAssessed,
      description: 'Urgency, security-bypass instructions, remote-access lures, or C2 indicators',
      evidenceRefs: commFindings.map((f) => f.title),
    },
  ];
}

/**
 * Unified deterministic evaluation engine for all 5 Application Security modes.
 * Integrates with CyberSentinel's centralized scoring engine and safety catalog.
 */
export function evaluateApplicationSecurity(
  input: EvaluateApplicationInput,
): ApplicationSecurityReport {
  const analyzedAt = input.analyzedAt ?? new Date().toISOString();
  const installationSource: InstallationSourceId = input.installationSource ?? 'unknown';
  const sourceMeta = getInstallationSourceMeta(installationSource);

  const findings: DetectionFinding[] = [];
  let permissionAnalysis: PermissionAnalysisResult | null = null;
  let identityAssessment: PackageIdentityAssessment | null = null;
  const apkMetadata = input.apkMetadata ?? null;
  const fileReputation = input.fileReputation ?? null;
  let submittedUrlDefanged: string | undefined;
  let submittedSha256: string | undefined = input.sha256 ? normalizeSha256(input.sha256) ?? undefined : undefined;
  const limitations = new Set<string>([
    'Static application security assessment. This report does not establish that an application is malware-free.',
    'CyberSentinel never downloads, installs, or executes Android applications.',
  ]);

  // Mode 1: APK File Inspection
  if (input.mode === 'apk-file' && apkMetadata) {
    submittedSha256 = apkMetadata.sha256 ?? submittedSha256;
    permissionAnalysis = analyzeAndroidPermissions(apkMetadata.requestedPermissions, {
      hasUntrustedSourceContext: sourceMeta.isUntrustedSideload,
      claimedPurpose: input.claimedPurpose,
    });
    findings.push(...buildPermissionFindings(permissionAnalysis, sourceMeta.isUntrustedSideload));

    identityAssessment = assessPackageIdentity({
      packageName: apkMetadata.packageName,
      appLabel: apkMetadata.appLabel,
      claimedOrganization: input.claimedOrganization,
      installationSource,
    });
    for (const sig of identityAssessment.impersonationSignals) {
      findings.push({
        id: sig.id,
        ruleId: 'APP-ID-001',
        signalGroup: 'app-identity-concern',
        category: 'malicious-application',
        title: sig.title,
        description: sig.explanation,
        evidence: sig.evidence,
        severity: sig.severity,
        weight: sig.weight,
      });
    }

    findings.push(...buildStaticMetadataFindings(apkMetadata));
    findings.push(
      ...analyzeInstallationSource(installationSource, {
        hasSensitivePermissions:
          permissionAnalysis.specialCapabilityCount > 0 ||
          permissionAnalysis.runtimeSensitiveCount > 0,
      }).findings,
    );

    for (const l of apkMetadata.limitations) limitations.add(l);
    for (const l of permissionAnalysis.limitations) limitations.add(l);
    for (const l of identityAssessment.limitations) limitations.add(l);
  }

  // Mode 2: Application Link Assessment
  if (input.mode === 'install-url' && input.installUrl) {
    const urlOutcome = analyzeThreat(input.installUrl, {
      mode: 'application',
      inputType: 'url',
      analyzedAt,
    });
    if (urlOutcome.success) {
      findings.push(...urlOutcome.data.findings);
      submittedUrlDefanged = urlOutcome.data.extractedUrls[0] ?? urlOutcome.data.analyzedContentPreview;
      for (const l of urlOutcome.data.limitations) limitations.add(l);
    }
    findings.push(...analyzeInstallationSource(installationSource).findings);
    if (input.claimedOrganization) {
      identityAssessment = assessPackageIdentity({
        claimedOrganization: input.claimedOrganization,
        installationSource,
      });
      for (const l of identityAssessment.limitations) limitations.add(l);
    }
  }

  // Mode 3: Manual Permission Assessment
  if (input.mode === 'permissions') {
    const perms = input.selectedPermissions ?? [];
    permissionAnalysis = analyzeAndroidPermissions(perms, {
      hasUntrustedSourceContext: sourceMeta.isUntrustedSideload,
      claimedPurpose: input.claimedPurpose,
    });
    findings.push(...buildPermissionFindings(permissionAnalysis, sourceMeta.isUntrustedSideload));
    findings.push(
      ...analyzeInstallationSource(installationSource, {
        hasSensitivePermissions:
          permissionAnalysis.specialCapabilityCount > 0 ||
          permissionAnalysis.runtimeSensitiveCount > 0,
      }).findings,
    );
    for (const l of permissionAnalysis.limitations) limitations.add(l);
  }

  // Mode 4: SHA-256 File Hash Reputation
  if (input.mode === 'file-hash') {
    limitations.add(
      'SHA-256 identifies exact file bytes; it does not inspect permissions, certificates, or behavior without an APK file.',
    );
  }

  // Mode 5: Suspicious Installation Message
  if (input.mode === 'install-message' && input.installMessage) {
    const msgOutcome = analyzeThreat(input.installMessage, {
      mode: 'application',
      inputType: 'auto',
      analyzedAt,
    });
    if (msgOutcome.success) {
      findings.push(...msgOutcome.data.findings);
      if (msgOutcome.data.extractedUrls[0]) {
        submittedUrlDefanged = msgOutcome.data.extractedUrls[0];
      }
      const extractedPerms = msgOutcome.data.extractedIocs?.apkPermissions ?? [];
      if (extractedPerms.length > 0) {
        permissionAnalysis = analyzeAndroidPermissions(extractedPerms, {
          hasUntrustedSourceContext: sourceMeta.isUntrustedSideload || msgOutcome.data.findings.length > 0,
        });
        findings.push(
          ...buildPermissionFindings(
            permissionAnalysis,
            sourceMeta.isUntrustedSideload || msgOutcome.data.findings.length > 0,
          ),
        );
      }
      for (const l of msgOutcome.data.limitations) limitations.add(l);
    }
    findings.push(...analyzeInstallationSource(installationSource).findings);
  }

  // Optional File Hash Reputation (for Mode 1 or Mode 4)
  if (fileReputation) {
    findings.push(...buildFileReputationFindings(fileReputation));
    for (const l of fileReputation.limitations) limitations.add(l);
  }

  const scoring = calculateExplainableScore(findings);
  const explanations = buildPlainEnglishExplanations(
    scoring.deduplicatedFindings,
    scoring.contextualModifiers,
  );
  const baseRecommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: Boolean(submittedUrlDefanged),
  });

  const hasRemoteAccess = scoring.deduplicatedFindings.some(
    (f) => f.signalGroup === 'remote-access',
  );
  const hasReputationHit = Boolean(
    fileReputation &&
      fileReputation.status === 'report-found' &&
      ((fileReputation.maliciousCount ?? 0) > 0 || (fileReputation.suspiciousCount ?? 0) > 0),
  );
  const isIncomplete =
    input.mode === 'file-hash' ||
    input.mode === 'permissions' ||
    apkMetadata?.extractionStatus !== 'complete' ||
    !fileReputation ||
    fileReputation.status !== 'report-found';

  const recommendations = buildApplicationRecommendations({
    baseRecommendations,
    sourceIsUntrusted: sourceMeta.isUntrustedSideload,
    hasSensitivePerms:
      (permissionAnalysis?.specialCapabilityCount ?? 0) > 0 ||
      (permissionAnalysis?.runtimeSensitiveCount ?? 0) > 0,
    hasIdentityConcern: Boolean(
      identityAssessment?.impersonationSignals.length,
    ),
    hasRemoteAccess,
    hasReputationHit,
    isIncomplete,
  });

  const radarDimensions = buildApplicationRadarDimensions({
    mode: input.mode,
    installationSource,
    apkMetadata,
    permissionAnalysis,
    identityAssessment,
    fileReputation,
    findings: scoring.deduplicatedFindings,
    hasUrlFindings: input.mode === 'install-url',
  });

  const unavailableStages: string[] = [];
  if (!apkMetadata) unavailableStages.push('APK binary metadata extraction');
  if (!permissionAnalysis || permissionAnalysis.requestedPermissions.length === 0) {
    unavailableStages.push('Manifest permission inspection');
  }
  if (!fileReputation || fileReputation.status === 'not-checked') {
    unavailableStages.push(
      input.reputationDeclined ? 'External hash reputation (skipped by user)' : 'External hash reputation',
    );
  } else if (fileReputation.status === 'unavailable' || fileReputation.status === 'error') {
    unavailableStages.push('External hash reputation (provider unavailable)');
  }

  const coverage: ApplicationAssessmentCoverage = {
    inputValidation: 'completed',
    staticMetadata: apkMetadata
      ? apkMetadata.extractionStatus === 'complete'
        ? 'completed'
        : apkMetadata.extractionStatus === 'partial'
          ? 'partial'
          : 'unavailable'
      : 'not-applicable',
    permissionAnalysis: permissionAnalysis
      ? permissionAnalysis.requestedPermissions.length > 0
        ? 'completed'
        : 'no-permissions-declared'
      : 'not-applicable',
    identityAnalysis: identityAssessment
      ? identityAssessment.status === 'unavailable'
        ? 'partial'
        : 'completed'
      : 'not-applicable',
    certificateMetadata: apkMetadata
      ? apkMetadata.certificates.certificateCount > 0
        ? 'completed'
        : 'unavailable'
      : 'not-applicable',
    localFileFingerprint: submittedSha256 ? 'completed' : 'not-applicable',
    externalReputation: !fileReputation
      ? input.reputationDeclined
        ? 'declined'
        : 'not-checked'
      : fileReputation.status === 'report-found'
        ? 'completed'
        : fileReputation.status === 'not-found'
          ? 'not-found'
          : fileReputation.status === 'not-checked'
            ? 'declined'
            : 'unavailable',
    summaryLabel:
      unavailableStages.length === 0
        ? 'Full local static + reputation coverage'
        : `Local assessment completed (${unavailableStages.length} stage unavailable or skipped)`,
    unavailableStages,
  };

  return {
    scanId: createAppScanId(),
    mode: input.mode,
    analyzedAt,
    durationMs: input.durationMs ?? 1,
    engineVersion: SCORING_ENGINE_VERSION,
    rulesVersion: RULES_VERSION,
    installationSource,
    claimedPurpose: input.claimedPurpose,
    claimedOrganization: input.claimedOrganization,
    submittedUrlDefanged,
    submittedSha256,
    apkMetadata,
    permissionAnalysis,
    identityAssessment,
    reputation: fileReputation,
    radarDimensions,
    riskScore: scoring.riskScore,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    scoreContributions: scoring.scoreContributions,
    contextualModifiers: scoring.contextualModifiers,
    recommendations,
    explanations,
    coverage,
    limitations: Array.from(limitations),
  };
}

/**
 * Converts an ApplicationSecurityReport into a sanitized ScanResult for session analytics
 * and optional user-consented CloudHistorySync without storing private filenames, raw manifests,
 * or raw SHA-256 hashes in cloud summaries.
 */
export function toSessionScanResult(report: ApplicationSecurityReport): ScanResult {
  const vectorScores = computeThreatVectorScores(report.scoreContributions, report.findings);
  const categories = report.findings.length > 0
    ? Array.from(new Set(report.findings.map((f) => f.category)))
    : (['malicious-application'] as ScanResult['categories']);

  // Sanitized summary preview excludes private local filenames, raw manifests, and full hashes
  const summaryLabel = `Application inspection (${report.mode}) · Source: ${getInstallationSourceMeta(report.installationSource).label}`;

  return {
    scanId: report.scanId,
    engineVersion: report.engineVersion,
    rulesVersion: report.rulesVersion,
    inputType: 'apk',
    riskScore: report.riskScore,
    riskLevel: report.riskLevel,
    categories,
    findings: report.findings,
    scoreContributions: report.scoreContributions,
    contextualModifiers: report.contextualModifiers,
    recommendations: report.recommendations,
    extractedUrls: report.submittedUrlDefanged ? [report.submittedUrlDefanged] : [],
    urlDetails: [],
    vectorScores,
    explanations: report.explanations,
    extractedIocs: {
      urls: report.submittedUrlDefanged ? [report.submittedUrlDefanged] : [],
      domains: [],
      upiIds: [],
      bankAccounts: [],
      ifscCodes: [],
      cryptoAddresses: [],
      phoneNumbers: [],
      claimedAgencies: [],
      badgeOrCaseNumbers: [],
      apkPermissions:
        report.permissionAnalysis?.requestedPermissions.map((p) => p.shortName) ?? [],
      c2Webhooks: [],
      suspiciousIps: [],
      sha256Hashes: report.submittedSha256 ? [report.submittedSha256] : [],
    },
    analyzedAt: report.analyzedAt,
    durationMs: report.durationMs,
    limitations: report.limitations,
    analyzedContentPreview: summaryLabel,
    applicationAssessment: report,
  };
}
