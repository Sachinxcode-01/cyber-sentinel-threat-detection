import type { ApkComparisonDiff, ApkStaticMetadata } from '@/core/application/types';

function collectComponentSignatures(meta: ApkStaticMetadata): string[] {
  if (!meta.components) return [];
  return [
    ...meta.components.activities.map((c) => `activity:${c.name}`),
    ...meta.components.services.map((c) => `service:${c.name}`),
    ...meta.components.receivers.map((c) => `receiver:${c.name}`),
    ...meta.components.providers.map((c) => `provider:${c.name}`),
  ];
}

/**
 * Compares two locally inspected APK metadata snapshots side-by-side.
 * Never claims differing hashes indicate tampering (version updates naturally change hashes)
 * and never asserts authenticity without cryptographic verification.
 */
export function compareApkMetadata(
  baseline: ApkStaticMetadata,
  candidate: ApkStaticMetadata,
  labels: { baselineLabel?: string; candidateLabel?: string } = {},
): ApkComparisonDiff {
  const basePerms = new Set(baseline.requestedPermissions);
  const candPerms = new Set(candidate.requestedPermissions);

  const addedPermissions = Array.from(candPerms).filter((p) => !basePerms.has(p)).sort();
  const removedPermissions = Array.from(basePerms).filter((p) => !candPerms.has(p)).sort();
  const unchangedPermissions = Array.from(candPerms).filter((p) => basePerms.has(p)).sort();

  const baseComps = new Set(collectComponentSignatures(baseline));
  const candComps = new Set(collectComponentSignatures(candidate));
  const addedComponents = Array.from(candComps).filter((c) => !baseComps.has(c)).sort();
  const removedComponents = Array.from(baseComps).filter((c) => !candComps.has(c)).sort();

  const baseCerts = baseline.certificates.certificates.map((c) => c.sha256Fingerprint).sort();
  const candCerts = candidate.certificates.certificates.map((c) => c.sha256Fingerprint).sort();

  const certificateFingerprintsChanged =
    baseCerts.length !== candCerts.length ||
    baseCerts.some((fp, idx) => fp !== candCerts[idx]);

  const packageNameChanged =
    (baseline.packageName ?? '') !== (candidate.packageName ?? '');
  const appLabelChanged =
    (baseline.appLabel ?? '') !== (candidate.appLabel ?? '');
  const versionChanged =
    (baseline.versionName ?? '') !== (candidate.versionName ?? '') ||
    baseline.versionCode !== candidate.versionCode;
  const sha256Changed = (baseline.sha256 ?? '') !== (candidate.sha256 ?? '');

  const targetSdkDelta =
    baseline.targetSdkVersion !== null && candidate.targetSdkVersion !== null
      ? candidate.targetSdkVersion - baseline.targetSdkVersion
      : null;
  const minSdkDelta =
    baseline.minSdkVersion !== null && candidate.minSdkVersion !== null
      ? candidate.minSdkVersion - baseline.minSdkVersion
      : null;

  const notes: string[] = [];
  if (sha256Changed && !packageNameChanged && versionChanged) {
    notes.push(
      'SHA-256 hash differs between versions, which is normal for legitimate application updates.',
    );
  }
  if (packageNameChanged) {
    notes.push(
      `Package identifier differs (${baseline.packageName ?? 'Unavailable'} vs ${candidate.packageName ?? 'Unavailable'}).`,
    );
  }
  if (certificateFingerprintsChanged && baseCerts.length > 0 && candCerts.length > 0) {
    notes.push(
      'Signing certificate SHA-256 fingerprints differ between the two inspected APKs; verify publisher origin carefully.',
    );
  }
  if (addedPermissions.length > 0) {
    notes.push(
      `Candidate build adds ${addedPermissions.length} permission(s) not present in the baseline build.`,
    );
  }

  return {
    baselineLabel: labels.baselineLabel ?? 'APK A (Baseline)',
    candidateLabel: labels.candidateLabel ?? 'APK B (Comparison)',
    packageNameChanged,
    appLabelChanged,
    versionChanged,
    sha256Changed,
    targetSdkDelta,
    minSdkDelta,
    addedPermissions,
    removedPermissions,
    unchangedPermissions,
    addedComponents,
    removedComponents,
    certificateFingerprintsChanged,
    baselineCertFingerprints: baseCerts,
    candidateCertFingerprints: candCerts,
    notes,
    limitations: [
      'Different SHA-256 hashes alone do not indicate malicious modification; every rebuild or version update changes the digest.',
      'Comparison reflects static manifest and certificate metadata only and never verifies publisher authenticity.',
      'Neither APK file is transmitted to external servers during comparison.',
    ],
  };
}
