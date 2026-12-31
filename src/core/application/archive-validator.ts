import { Inflate } from 'fflate';
import type { ArchiveValidationSummary } from '@/core/application/types';
import {
  ALLOWED_APK_EXTENSIONS,
  ALLOWED_APK_MIME_TYPES,
  ARCHIVE_LIMITS,
  NESTED_ARCHIVE_EXTENSIONS,
} from '@/core/security/archive-limits';

export interface ZipCentralDirectoryEntry {
  filename: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
  flags: number;
}

export interface ParsedApkArchive {
  summary: ArchiveValidationSummary;
  entries: ZipCentralDirectoryEntry[];
  manifestBytes: Uint8Array | null;
  resourcesBytes: Uint8Array | null;
  certEntries: Array<{ filename: string; bytes: Uint8Array }>;
  apkSigningBlock: Uint8Array | null;
}

export interface ApkFileMetadataValidation {
  valid: boolean;
  errorCode?: ArchiveValidationSummary['errorCode'];
  errorMessage?: string;
}

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

export function validateApkFileMetadata(meta: {
  name: string;
  size: number;
  type?: string;
  maxBytes?: number;
}): ApkFileMetadataValidation {
  const maxBytes = meta.maxBytes ?? ARCHIVE_LIMITS.maxApkFileBytes;
  const trimmedName = meta.name.trim().toLowerCase();

  if (!ALLOWED_APK_EXTENSIONS.some((ext) => trimmedName.endsWith(ext))) {
    return {
      valid: false,
      errorCode: 'UNSUPPORTED_EXTENSION',
      errorMessage: 'Unsupported file format. Select an Android package file ending in .apk.',
    };
  }

  const mime = (meta.type ?? '').trim().toLowerCase();
  if (mime && !ALLOWED_APK_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      errorCode: 'UNSUPPORTED_EXTENSION',
      errorMessage: `Unsupported MIME type (${mime}). Expected an Android APK archive.`,
    };
  }

  if (meta.size <= 0) {
    return {
      valid: false,
      errorCode: 'EMPTY_FILE',
      errorMessage: 'The selected APK file is empty (0 bytes).',
    };
  }

  if (meta.size > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      errorCode: 'OVERSIZED_FILE',
      errorMessage: `Selected APK exceeds the ${limitMb} MiB local inspection limit. Use File Hash mode to check larger files by SHA-256.`,
    };
  }

  return { valid: true };
}

function isUnsafeArchivePath(path: string): boolean {
  if (!path || path.includes('\0')) return true;
  if (/[\x00-\x1f\x7f]/.test(path)) return true;
  if (path.startsWith('/') || path.startsWith('\\')) return true;
  if (/^[a-zA-Z]:/.test(path)) return true;
  const segments = path.split(/[\\/]/);
  return segments.some((seg) => seg === '..' || seg === '.');
}

function readUint16LE(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32LE(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

function findEocdOffset(bytes: Uint8Array, view: DataView): number {
  if (bytes.byteLength < 22) return -1;
  const minOffset = Math.max(0, bytes.byteLength - 65557);
  for (let i = bytes.byteLength - 22; i >= minOffset; i--) {
    if (readUint32LE(view, i) === EOCD_SIG) {
      const commentLen = readUint16LE(view, i + 20);
      if (i + 22 + commentLen === bytes.byteLength) {
        return i;
      }
    }
  }
  return -1;
}

function inflateBoundedEntry(
  bytes: Uint8Array,
  view: DataView,
  entry: ZipCentralDirectoryEntry,
  maxAllowedBytes: number,
): Uint8Array {
  const lhOffset = entry.localHeaderOffset;
  if (lhOffset < 0 || lhOffset + 30 > bytes.byteLength) {
    throw new Error(`Invalid local file header offset for ${entry.filename}.`);
  }
  if (readUint32LE(view, lhOffset) !== LOCAL_SIG) {
    throw new Error(`Invalid local file header signature for ${entry.filename}.`);
  }
  const nameLen = readUint16LE(view, lhOffset + 26);
  const extraLen = readUint16LE(view, lhOffset + 28);
  const dataStart = lhOffset + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;

  if (dataStart > bytes.byteLength || dataEnd > bytes.byteLength || dataEnd < dataStart) {
    throw new Error(`Truncated entry payload for ${entry.filename}.`);
  }

  const compressedSlice = bytes.subarray(dataStart, dataEnd);

  if (entry.compressionMethod === 0) {
    if (compressedSlice.byteLength > maxAllowedBytes) {
      throw new Error(`Stored entry ${entry.filename} exceeds extraction byte limit.`);
    }
    return compressedSlice.slice();
  }

  if (entry.compressionMethod !== 8) {
    throw new Error(
      `Unsupported ZIP compression method (${entry.compressionMethod}) for ${entry.filename}.`,
    );
  }

  const chunks: Uint8Array[] = [];
  let totalOut = 0;
  let overflowed = false;
  let inflateErr: Error | null = null;

  const inflater = new Inflate((chunk) => {
    if (overflowed) return;
    totalOut += chunk.byteLength;
    if (totalOut > maxAllowedBytes) {
      overflowed = true;
      return;
    }
    chunks.push(chunk);
  });

  try {
    // Feed in bounded 8 KiB slices so oversized streams abort early
    const sliceSize = 8_192;
    for (let pos = 0; pos < compressedSlice.byteLength; pos += sliceSize) {
      const end = Math.min(pos + sliceSize, compressedSlice.byteLength);
      const isLast = end >= compressedSlice.byteLength;
      inflater.push(compressedSlice.subarray(pos, end), isLast);
      if (overflowed) {
        throw new Error(`Decompressed size of ${entry.filename} exceeded safety cap.`);
      }
    }
  } catch (err) {
    inflateErr = err instanceof Error ? err : new Error('Deflate decompression failed.');
  }

  if (overflowed) {
    throw new Error(`Decompressed size of ${entry.filename} exceeded safety cap.`);
  }
  if (inflateErr) {
    throw inflateErr;
  }

  const out = new Uint8Array(totalOut);
  let writePos = 0;
  for (const chunk of chunks) {
    out.set(chunk, writePos);
    writePos += chunk.byteLength;
  }
  return out;
}

function buildErrorArchive(
  fileSizeBytes: number,
  errorCode: NonNullable<ArchiveValidationSummary['errorCode']>,
  errorMessage: string,
  partial: Partial<ArchiveValidationSummary> = {},
): ParsedApkArchive {
  return {
    summary: {
      valid: false,
      fileSizeBytes,
      entryCount: partial.entryCount ?? 0,
      totalDeclaredUncompressedBytes: partial.totalDeclaredUncompressedBytes ?? 0,
      hasAndroidManifest: partial.hasAndroidManifest ?? false,
      hasResourcesArsc: partial.hasResourcesArsc ?? false,
      hasDexFiles: partial.hasDexFiles ?? false,
      dexCount: partial.dexCount ?? 0,
      nativeLibAbis: partial.nativeLibAbis ?? [],
      nestedArchives: partial.nestedArchives ?? [],
      duplicateEntries: partial.duplicateEntries ?? [],
      warnings: partial.warnings ?? [],
      errorCode,
      errorMessage,
    },
    entries: [],
    manifestBytes: null,
    resourcesBytes: null,
    certEntries: [],
    apkSigningBlock: null,
  };
}

/**
 * Validates and selectively inspects an untrusted APK (ZIP) buffer in memory
 * under strict size, entry count, compression ratio, path safety, and duplicate guards.
 * Never extracts entries to disk and never inflates nested archives or executable code.
 */
export function validateAndExtractApkArchive(
  buffer: ArrayBuffer | Uint8Array,
  options: {
    maxApkFileBytes?: number;
    signal?: AbortSignal;
  } = {},
): ParsedApkArchive {
  const maxBytes = options.maxApkFileBytes ?? ARCHIVE_LIMITS.maxApkFileBytes;
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (options.signal?.aborted) {
    return buildErrorArchive(
      bytes.byteLength,
      'PROCESSING_TIMEOUT',
      'APK inspection was cancelled or exceeded processing time limits.',
    );
  }

  if (bytes.byteLength === 0) {
    return buildErrorArchive(0, 'EMPTY_FILE', 'The selected APK file is empty.');
  }

  if (bytes.byteLength > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return buildErrorArchive(
      bytes.byteLength,
      'OVERSIZED_FILE',
      `Selected APK (${(bytes.byteLength / (1024 * 1024)).toFixed(1)} MiB) exceeds the ${mb} MiB inspection limit.`,
    );
  }

  if (bytes.byteLength < 22) {
    return buildErrorArchive(
      bytes.byteLength,
      'INVALID_SIGNATURE',
      'File is too small to be a valid ZIP/APK archive.',
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const firstSig = readUint32LE(view, 0);
  // APK ZIP archives start with Local File Header (PK\x03\x04) or empty EOCD (PK\x05\x06)
  if (firstSig !== LOCAL_SIG && firstSig !== EOCD_SIG) {
    return buildErrorArchive(
      bytes.byteLength,
      'INVALID_SIGNATURE',
      'File signature is not a valid ZIP/APK archive (expected PK header).',
    );
  }

  const eocdOffset = findEocdOffset(bytes, view);
  if (eocdOffset < 0) {
    return buildErrorArchive(
      bytes.byteLength,
      'CORRUPT_ARCHIVE',
      'ZIP End of Central Directory record was not found or archive is truncated.',
    );
  }

  const diskNumber = readUint16LE(view, eocdOffset + 4);
  const cdDisk = readUint16LE(view, eocdOffset + 6);
  const entriesOnDisk = readUint16LE(view, eocdOffset + 8);
  const totalEntries = readUint16LE(view, eocdOffset + 10);
  const cdSize = readUint32LE(view, eocdOffset + 12);
  const cdOffset = readUint32LE(view, eocdOffset + 16);

  if (diskNumber !== 0 || cdDisk !== 0 || entriesOnDisk !== totalEntries) {
    return buildErrorArchive(
      bytes.byteLength,
      'CORRUPT_ARCHIVE',
      'Multi-disk or mismatched ZIP central directory headers are not supported.',
    );
  }

  if (totalEntries === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
    return buildErrorArchive(
      bytes.byteLength,
      'OVERSIZED_FILE',
      'ZIP64 archives exceed the local inspection limit.',
    );
  }

  if (totalEntries > ARCHIVE_LIMITS.maxArchiveEntries) {
    return buildErrorArchive(
      bytes.byteLength,
      'TOO_MANY_ENTRIES',
      `Archive declares ${totalEntries.toLocaleString('en-US')} entries, exceeding the ${ARCHIVE_LIMITS.maxArchiveEntries.toLocaleString('en-US')} entry limit.`,
      { entryCount: totalEntries },
    );
  }

  if (cdOffset + cdSize > eocdOffset) {
    return buildErrorArchive(
      bytes.byteLength,
      'CORRUPT_ARCHIVE',
      'ZIP Central Directory bounds extend past the End of Central Directory.',
    );
  }

  const textDecoder = new TextDecoder('utf-8', { fatal: false });
  const entries: ZipCentralDirectoryEntry[] = [];
  const seenNames = new Set<string>();
  const duplicateEntries: string[] = [];
  const nestedArchives: string[] = [];
  const nativeAbis = new Set<string>();
  const warnings: string[] = [];

  let totalDeclaredUncompressedBytes = 0;
  let dexCount = 0;
  let cursor = cdOffset;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (options.signal?.aborted) {
      return buildErrorArchive(
        bytes.byteLength,
        'PROCESSING_TIMEOUT',
        'APK inspection was cancelled or timed out while reading archive entries.',
      );
    }

    if (cursor + 46 > cdOffset + cdSize) {
      return buildErrorArchive(
        bytes.byteLength,
        'CORRUPT_ARCHIVE',
        'ZIP Central Directory entry header is truncated.',
      );
    }

    if (readUint32LE(view, cursor) !== CD_SIG) {
      return buildErrorArchive(
        bytes.byteLength,
        'CORRUPT_ARCHIVE',
        'Invalid ZIP Central Directory entry signature.',
      );
    }

    const flags = readUint16LE(view, cursor + 8);
    const compressionMethod = readUint16LE(view, cursor + 10);
    const compressedSize = readUint32LE(view, cursor + 20);
    const uncompressedSize = readUint32LE(view, cursor + 24);
    const nameLen = readUint16LE(view, cursor + 28);
    const extraLen = readUint16LE(view, cursor + 30);
    const commentLen = readUint16LE(view, cursor + 32);
    const localHeaderOffset = readUint32LE(view, cursor + 42);

    const nextCursor = cursor + 46 + nameLen + extraLen + commentLen;
    if (nextCursor > cdOffset + cdSize) {
      return buildErrorArchive(
        bytes.byteLength,
        'CORRUPT_ARCHIVE',
        'ZIP Central Directory entry extends past directory boundary.',
      );
    }

    const filename = textDecoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor = nextCursor;

    if (isUnsafeArchivePath(filename)) {
      return buildErrorArchive(
        bytes.byteLength,
        'PATH_TRAVERSAL_DETECTED',
        `Rejected archive due to unsafe entry path ("${filename.slice(0, 80)}").`,
      );
    }

    if (seenNames.has(filename)) {
      duplicateEntries.push(filename);
    } else {
      seenNames.add(filename);
    }

    totalDeclaredUncompressedBytes += uncompressedSize;
    if (totalDeclaredUncompressedBytes > ARCHIVE_LIMITS.maxTotalDeclaredUncompressedBytes) {
      return buildErrorArchive(
        bytes.byteLength,
        'EXCESSIVE_DECOMPRESSED_SIZE',
        'Archive total declared uncompressed size exceeds the 256 MiB safety threshold.',
        { entryCount: entries.length, totalDeclaredUncompressedBytes },
      );
    }

    if (
      compressedSize > 0 &&
      uncompressedSize >= 128 * 1024 &&
      uncompressedSize / compressedSize > ARCHIVE_LIMITS.maxCompressionRatio
    ) {
      return buildErrorArchive(
        bytes.byteLength,
        'EXCESSIVE_COMPRESSION_RATIO',
        `Entry "${filename.slice(0, 80)}" exceeds the ${ARCHIVE_LIMITS.maxCompressionRatio}:1 compression ratio safety limit.`,
        { entryCount: entries.length, totalDeclaredUncompressedBytes },
      );
    }

    const lower = filename.toLowerCase();
    if (
      !filename.endsWith('/') &&
      NESTED_ARCHIVE_EXTENSIONS.some((ext) => lower.endsWith(ext))
    ) {
      if (nestedArchives.length < 25) {
        nestedArchives.push(filename);
      }
    }

    if (/^classes\d*\.dex$/i.test(filename)) {
      dexCount += 1;
    }

    const libMatch = /^lib\/([^/]+)\/[^/]+\.so$/i.exec(filename);
    if (libMatch?.[1]) {
      nativeAbis.add(libMatch[1]);
    }

    entries.push({
      filename,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
      flags,
    });
  }

  if (duplicateEntries.length > 0) {
    const hasCriticalDuplicate = duplicateEntries.some(
      (d) => d === 'AndroidManifest.xml' || d.startsWith('META-INF/'),
    );
    if (hasCriticalDuplicate) {
      return buildErrorArchive(
        bytes.byteLength,
        'DUPLICATE_ENTRIES_DETECTED',
        `Archive contains duplicate security-sensitive entries (${duplicateEntries.slice(0, 3).join(', ')}).`,
        {
          entryCount: entries.length,
          totalDeclaredUncompressedBytes,
          duplicateEntries: duplicateEntries.slice(0, 10),
        },
      );
    }
    warnings.push(
      `Archive contains ${duplicateEntries.length} duplicate entry name(s); inspecting first matching entries only.`,
    );
  }

  if (nestedArchives.length > 0) {
    warnings.push(
      `Contains ${nestedArchives.length} nested archive file(s) (${nestedArchives.slice(0, 3).join(', ')}); nested archives are never extracted or inspected.`,
    );
  }

  const manifestEntry = entries.find((e) => e.filename === 'AndroidManifest.xml');
  const resourcesEntry = entries.find((e) => e.filename === 'resources.arsc');
  const certCandidates = entries
    .filter((e) => /^META-INF\/[^/]+\.(?:RSA|DSA|EC)$/i.test(e.filename))
    .slice(0, 5);

  if (!manifestEntry) {
    return buildErrorArchive(
      bytes.byteLength,
      'MANIFEST_UNAVAILABLE',
      'AndroidManifest.xml was not found in the archive. This file may not be a valid APK.',
      {
        entryCount: entries.length,
        totalDeclaredUncompressedBytes,
        hasAndroidManifest: false,
        hasResourcesArsc: Boolean(resourcesEntry),
        hasDexFiles: dexCount > 0,
        dexCount,
        nativeLibAbis: Array.from(nativeAbis),
        nestedArchives,
        warnings,
      },
    );
  }

  if ((manifestEntry.flags & 0x01) !== 0) {
    return buildErrorArchive(
      bytes.byteLength,
      'CORRUPT_ARCHIVE',
      'Encrypted AndroidManifest.xml entries are not supported.',
      {
        entryCount: entries.length,
        totalDeclaredUncompressedBytes,
        hasAndroidManifest: true,
      },
    );
  }

  let extractedTotal = 0;
  let manifestBytes: Uint8Array | null = null;
  try {
    manifestBytes = inflateBoundedEntry(bytes, view, manifestEntry, ARCHIVE_LIMITS.maxManifestBytes);
    extractedTotal += manifestBytes.byteLength;
  } catch (err) {
    return buildErrorArchive(
      bytes.byteLength,
      'CORRUPT_ARCHIVE',
      err instanceof Error ? err.message : 'Unable to extract AndroidManifest.xml safely.',
      {
        entryCount: entries.length,
        totalDeclaredUncompressedBytes,
        hasAndroidManifest: true,
      },
    );
  }

  let resourcesBytes: Uint8Array | null = null;
  if (resourcesEntry) {
    if (
      resourcesEntry.uncompressedSize <= ARCHIVE_LIMITS.maxResourcesBytes &&
      extractedTotal + resourcesEntry.uncompressedSize <= ARCHIVE_LIMITS.maxExtractedBytesTotal
    ) {
      try {
        resourcesBytes = inflateBoundedEntry(
          bytes,
          view,
          resourcesEntry,
          ARCHIVE_LIMITS.maxResourcesBytes,
        );
        extractedTotal += resourcesBytes.byteLength;
      } catch {
        warnings.push('resources.arsc could not be inflated cleanly; @resource app labels may remain unresolved.');
      }
    } else {
      warnings.push(
        'resources.arsc exceeds the 12 MiB label-resolution memory cap; resource-referenced labels remain marked unresolved.',
      );
    }
  }

  const certEntries: Array<{ filename: string; bytes: Uint8Array }> = [];
  for (const certEntry of certCandidates) {
    if (extractedTotal + ARCHIVE_LIMITS.maxCertEntryBytes > ARCHIVE_LIMITS.maxExtractedBytesTotal) {
      break;
    }
    try {
      const certBytes = inflateBoundedEntry(bytes, view, certEntry, ARCHIVE_LIMITS.maxCertEntryBytes);
      extractedTotal += certBytes.byteLength;
      certEntries.push({ filename: certEntry.filename, bytes: certBytes });
    } catch {
      warnings.push(`Signing block entry ${certEntry.filename} could not be extracted.`);
    }
  }

  // Detect optional APK Signing Block v2/v3 immediately before Central Directory offset
  let apkSigningBlock: Uint8Array | null = null;
  if (cdOffset >= 32) {
    const magicStart = cdOffset - 16;
    const magic = textDecoder.decode(bytes.subarray(magicStart, cdOffset));
    if (magic === 'APK Sig Block 42') {
      const blockSizeLow = readUint32LE(view, cdOffset - 24);
      const blockSizeHigh = readUint32LE(view, cdOffset - 20);
      if (blockSizeHigh === 0 && blockSizeLow >= 24 && blockSizeLow <= ARCHIVE_LIMITS.maxSigningBlockBytes) {
        const blockStart = cdOffset - (blockSizeLow + 8);
        if (blockStart >= 0) {
          const leadingLow = readUint32LE(view, blockStart);
          const leadingHigh = readUint32LE(view, blockStart + 4);
          if (leadingLow === blockSizeLow && leadingHigh === 0) {
            apkSigningBlock = bytes.subarray(blockStart, cdOffset);
          }
        }
      } else {
        warnings.push('APK Signing Block exceeds 2 MiB inspection cap; v2/v3 certificate metadata skipped.');
      }
    }
  }

  return {
    summary: {
      valid: true,
      fileSizeBytes: bytes.byteLength,
      entryCount: entries.length,
      totalDeclaredUncompressedBytes,
      hasAndroidManifest: true,
      hasResourcesArsc: Boolean(resourcesEntry),
      hasDexFiles: dexCount > 0,
      dexCount,
      nativeLibAbis: Array.from(nativeAbis).sort(),
      nestedArchives,
      duplicateEntries: duplicateEntries.slice(0, 10),
      warnings,
    },
    entries,
    manifestBytes,
    resourcesBytes,
    certEntries,
    apkSigningBlock,
  };
}
