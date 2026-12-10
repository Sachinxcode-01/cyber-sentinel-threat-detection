import { inspectApkCertificates } from '@/core/application/certificate-analyzer';
import { inspectManifestComponents } from '@/core/application/component-inspector';
import {
  parseAndroidBinaryManifest,
  type ParsedAndroidManifest,
} from '@/core/application/manifest-parser';
import type { ApkStaticMetadata, ArchiveValidationSummary } from '@/core/application/types';
import { computeSha256Hex } from '@/core/crypto/file-hash';
import type { ParsedApkArchive } from '@/core/application/archive-validator';

export type ApkMetadataExtractionResult =
  | {
      ok: true;
      metadata: ApkStaticMetadata;
    }
  | {
      ok: false;
      code: NonNullable<ArchiveValidationSummary['errorCode']> | 'CORRUPT_MANIFEST' | 'UNSUPPORTED_MANIFEST';
      error: string;
      archiveSummary: ArchiveValidationSummary;
      sha256: string | null;
    };

/**
 * Extracts static APK metadata (package name, version, SDK levels, permissions,
 * declared components, certificate metadata, and SHA-256 fingerprint) from an already
 * validated archive without executing any embedded code.
 */
export async function extractApkStaticMetadata(params: {
  archive: ParsedApkArchive;
  rawBytes: Uint8Array;
  signal?: AbortSignal;
}): Promise<ApkMetadataExtractionResult> {
  const { archive, rawBytes, signal } = params;

  let sha256: string | null = null;
  try {
    sha256 = await computeSha256Hex(rawBytes, signal);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'PROCESSING_TIMEOUT',
        error: 'APK inspection was cancelled during SHA-256 fingerprint calculation.',
        archiveSummary: archive.summary,
        sha256: null,
      };
    }
  }

  if (!archive.summary.valid || !archive.manifestBytes) {
    return {
      ok: false,
      code: archive.summary.errorCode ?? 'CORRUPT_ARCHIVE',
      error: archive.summary.errorMessage ?? 'Invalid or incomplete APK archive.',
      archiveSummary: archive.summary,
      sha256,
    };
  }

  const manifestOutcome = parseAndroidBinaryManifest(archive.manifestBytes, archive.resourcesBytes);
  if (!manifestOutcome.ok) {
    return {
      ok: false,
      code: manifestOutcome.code,
      error: manifestOutcome.error,
      archiveSummary: archive.summary,
      sha256,
    };
  }

  const manifest: ParsedAndroidManifest = manifestOutcome;
  const components = inspectManifestComponents(manifest.root);
  const certificates = await inspectApkCertificates({
    certEntries: archive.certEntries,
    apkSigningBlock: archive.apkSigningBlock,
  });

  const limitations = Array.from(
    new Set([
      ...archive.summary.warnings,
      ...manifest.warnings,
      ...components.limitations,
      ...certificates.limitations,
      'Static APK inspection reads manifest and certificate metadata only; embedded DEX bytecode, native libraries, and runtime behavior are never executed.',
    ]),
  );

  const hasMissingCoreFields =
    !manifest.packageName || manifest.appLabelStatus !== 'resolved' || !manifest.versionName;

  return {
    ok: true,
    metadata: {
      packageName: manifest.packageName,
      appLabel: manifest.appLabel,
      appLabelStatus: manifest.appLabelStatus,
      versionName: manifest.versionName,
      versionCode: manifest.versionCode,
      minSdkVersion: manifest.minSdkVersion,
      targetSdkVersion: manifest.targetSdkVersion,
      compileSdkVersion: manifest.compileSdkVersion,
      fileSizeBytes: archive.summary.fileSizeBytes,
      sha256,
      requestedPermissions: manifest.requestedPermissions,
      declaredFeatures: manifest.declaredFeatures,
      applicationFlags: manifest.applicationFlags,
      components,
      certificates,
      archive: archive.summary,
      extractionStatus: hasMissingCoreFields ? 'partial' : 'complete',
      limitations,
    },
  };
}
