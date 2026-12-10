/**
 * Centralized, configurable processing and security limits for Phase 07
 * local APK archive validation and binary XML inspection.
 */
export const ARCHIVE_LIMITS = {
  /** Default 50 MiB limit for browser-local APK inspection (configurable). */
  maxApkFileBytes: 50 * 1024 * 1024,
  /** Maximum number of ZIP Central Directory entries allowed in one archive. */
  maxArchiveEntries: 20_000,
  /** Maximum cumulative declared uncompressed size across all ZIP entries (256 MiB). */
  maxTotalDeclaredUncompressedBytes: 256 * 1024 * 1024,
  /** Maximum total bytes actually inflated in browser memory during static metadata inspection (24 MiB). */
  maxExtractedBytesTotal: 24 * 1024 * 1024,
  /** Maximum single AndroidManifest.xml inflated size (4 MiB). */
  maxManifestBytes: 4 * 1024 * 1024,
  /** Maximum resources.arsc inflated size for label lookup (12 MiB). */
  maxResourcesBytes: 12 * 1024 * 1024,
  /** Maximum individual signing certificate file inflated size (512 KiB). */
  maxCertEntryBytes: 512 * 1024,
  /** Maximum APK Signing Block read size (2 MiB). */
  maxSigningBlockBytes: 2 * 1024 * 1024,
  /** Maximum compression ratio allowed for compressed entries (>= 1 KiB compressed). */
  maxCompressionRatio: 100,
  /** Maximum XML nodes parsed from AndroidManifest.xml. */
  maxXmlNodes: 10_000,
  /** Maximum XML element nesting depth. */
  maxXmlDepth: 64,
  /** Maximum entries in an AXML/ARSC string pool. */
  maxStringPoolEntries: 150_000,
  /** Maximum APK processing duration in milliseconds before timeout abort. */
  processingTimeoutMs: 15_000,
  /** Maximum manual permission selection count. */
  maxManualPermissions: 120,
} as const;

export const ALLOWED_APK_EXTENSIONS = ['.apk'] as const;

export const ALLOWED_APK_MIME_TYPES = new Set([
  'application/vnd.android.package-archive',
  'application/octet-stream',
  'application/zip',
  'application/x-zip-compressed',
  '',
]);

export const NESTED_ARCHIVE_EXTENSIONS = ['.apk', '.zip', '.jar', '.rar', '.7z', '.tar', '.gz'] as const;
