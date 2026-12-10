import {
  validateAndExtractApkArchive,
  validateApkFileMetadata,
} from '@/core/application/archive-validator';
import {
  extractApkStaticMetadata,
  type ApkMetadataExtractionResult,
} from '@/core/application/metadata-extractor';
import { ARCHIVE_LIMITS } from '@/core/security/archive-limits';

export interface ParseApkOptions {
  fileName: string;
  fileSizeBytes: number;
  mimeType?: string;
  maxApkFileBytes?: number;
  signal?: AbortSignal;
}

/**
 * End-to-end bounded local APK static parser.
 * 1. Validates filename, MIME, size limits.
 * 2. Validates ZIP signature, Central Directory, paths, compression ratios, and entry limits.
 * 3. Extracts AndroidManifest.xml (AXML), optional resources.arsc, and certificate blocks.
 * 4. Computes local SHA-256 fingerprint via Web Crypto API.
 */
export async function parseApkBuffer(
  buffer: ArrayBuffer | Uint8Array,
  options: ParseApkOptions,
): Promise<ApkMetadataExtractionResult> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const maxBytes = options.maxApkFileBytes ?? ARCHIVE_LIMITS.maxApkFileBytes;

  const metaCheck = validateApkFileMetadata({
    name: options.fileName,
    size: options.fileSizeBytes || bytes.byteLength,
    type: options.mimeType,
    maxBytes,
  });

  if (!metaCheck.valid) {
    return {
      ok: false,
      code: metaCheck.errorCode ?? 'INVALID_SIGNATURE',
      error: metaCheck.errorMessage ?? 'Selected file failed APK metadata validation.',
      archiveSummary: {
        valid: false,
        fileSizeBytes: options.fileSizeBytes || bytes.byteLength,
        entryCount: 0,
        totalDeclaredUncompressedBytes: 0,
        hasAndroidManifest: false,
        hasResourcesArsc: false,
        hasDexFiles: false,
        dexCount: 0,
        nativeLibAbis: [],
        nestedArchives: [],
        duplicateEntries: [],
        warnings: [],
        errorCode: metaCheck.errorCode,
        errorMessage: metaCheck.errorMessage,
      },
      sha256: null,
    };
  }

  const archive = validateAndExtractApkArchive(bytes, {
    maxApkFileBytes: maxBytes,
    signal: options.signal,
  });

  return extractApkStaticMetadata({
    archive,
    rawBytes: bytes,
    signal: options.signal,
  });
}
