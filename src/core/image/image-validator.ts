import { IMAGE_LIMITS } from '@/core/image/types';

/**
 * File-signature aware validation for user-selected images.
 *
 * Security posture (§38):
 * - Never accept files based only on extensions. Verify magic bytes.
 * - Reject SVG (script-capable XML), executable formats, and animated formats
 *   unless explicitly supported. We support static PNG/JPEG/WebP only.
 * - Enforce compressed-size, decoded-dimension, and pixel-count limits before
 *   expensive processing.
 * - Do not accept arbitrary remote image URLs as processing sources.
 */

export type SupportedImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

export interface ValidatedImageMeta {
  width: number;
  height: number;
  mimeType: SupportedImageMime;
  sizeBytes: number;
}

export interface ImageValidationFailure {
  code:
    | 'EMPTY_FILE'
    | 'OVERSIZED_FILE'
    | 'UNSUPPORTED_FORMAT'
    | 'MALFORMED_IMAGE'
    | 'DIMENSION_EXCEEDED'
    | 'PIXEL_LIMIT_EXCEEDED';
  message: string;
}

export type ImageValidationOutcome =
  | { success: true; data: ValidatedImageMeta }
  | { success: false; error: ImageValidationFailure };

/** Extracts format from magic bytes — never trusts declared MIME alone. */
export function sniffImageMime(bytes: Uint8Array): SupportedImageMime | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    // Reject animated WebP (ANIM chunk) — we support static images only.
    for (let i = 12; i < bytes.length - 4; i++) {
      if (
        bytes[i] === 0x41 && // A
        bytes[i + 1] === 0x4e && // N
        bytes[i + 2] === 0x49 && // I
        bytes[i + 3] === 0x4d // M
      ) {
        return null;
      }
    }
    return 'image/webp';
  }

  return null;
}

function readPngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  // IHDR chunk starts at byte 8: length(4) 'IHDR'(4) width(4) height(4)
  if (bytes.length < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (!width || !height) return null;
  return { width, height };
}

function readJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  let offset = 2; // skip SOI
  while (offset < bytes.length - 1) {
    // Find marker
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xda) break; // SOS — start of scan, dimensions already seen
    if (marker === 0xd8) {
      offset += 2;
      continue;
    }
    if (offset + 3 >= bytes.length) break;
    const segmentLength = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    // SOF0 (C0), SOF1 (C1), SOF2 (C2) contain height/width
    if (
      (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) &&
      offset + 8 < bytes.length
    ) {
      const height = (bytes[offset + 5]! << 8) | bytes[offset + 6]!;
      const width = (bytes[offset + 7]! << 8) | bytes[offset + 8]!;
      if (width && height) return { width, height };
    }
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function readWebpDimensions(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  // VP8X chunk: width-1 (24-bit LE) at 24, height-1 at 27
  // Simple VP8 (lossy) has frame tag; VP8L has packed dims. We support VP8X
  // and best-effort decode via the browser Image element as fallback.
  if (bytes.length < 30) return null;
  if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58) {
    const width = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
    const height = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
    if (width && height) return { width, height };
  }
  return null;
}

export function sniffDimensions(
  bytes: Uint8Array,
  mime: SupportedImageMime,
): { width: number; height: number } | null {
  if (mime === 'image/png') return readPngDimensions(bytes);
  if (mime === 'image/jpeg') return readJpegDimensions(bytes);
  return readWebpDimensions(bytes);
}

export interface ValidateImageBytesOptions {
  maxFileBytes?: number;
  maxPixels?: number;
  maxDimension?: number;
}

/**
 * Validates raw bytes of a candidate image. Dimensions are read from the
 * file headers where possible; WebP files without a VP8X chunk return null
 * dimensions and rely on the caller's browser decode step for the final
 * pixel-count check (documented in IMAGE_PRIVACY.md).
 */
export function validateImageBytes(
  bytes: Uint8Array,
  declaredMimeType: string,
  options: ValidateImageBytesOptions = {},
): ImageValidationOutcome {
  const maxFileBytes = options.maxFileBytes ?? IMAGE_LIMITS.maxFileBytes;
  const maxPixels = options.maxPixels ?? IMAGE_LIMITS.maxPixels;
  const maxDimension = options.maxDimension ?? IMAGE_LIMITS.maxDimension;

  if (bytes.length <= 0) {
    return {
      success: false,
      error: { code: 'EMPTY_FILE', message: 'The selected image file is empty.' },
    };
  }

  if (bytes.length > maxFileBytes) {
    const mb = (maxFileBytes / (1024 * 1024)).toFixed(0);
    return {
      success: false,
      error: {
        code: 'OVERSIZED_FILE',
        message: `Image exceeds the ${mb} MiB safety limit. Please select a smaller screenshot.`,
      },
    };
  }

  const sniffed = sniffImageMime(bytes);
  const declared = (declaredMimeType || '').trim().toLowerCase();
  if (
    declared &&
    declared !== 'image/png' &&
    declared !== 'image/jpeg' &&
    declared !== 'image/webp' &&
    // Some browsers report empty/generic type for pasted images; sniff wins.
    declared !== 'application/octet-stream' &&
    declared !== ''
  ) {
    return {
      success: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        message: 'Only static PNG, JPEG, or WebP images are supported. SVG and animated images are rejected for security.',
      },
    };
  }

  if (!sniffed) {
    return {
      success: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        message: 'File signature is not a supported static image (PNG/JPEG/WebP). SVG, executables, and animated formats are rejected.',
      },
    };
  }

  if (declared && declared.startsWith('image/') && declared !== sniffed) {
    return {
      success: false,
      error: {
        code: 'MALFORMED_IMAGE',
        message: 'Declared image type does not match the file signature. The file may be malformed or disguised.',
      },
    };
  }

  const dims = sniffDimensions(bytes, sniffed);
  if (dims) {
    if (dims.width > maxDimension || dims.height > maxDimension) {
      return {
        success: false,
        error: {
          code: 'DIMENSION_EXCEEDED',
          message: `Image dimensions ${dims.width}×${dims.height} exceed the ${maxDimension}px safety bound. Please crop or downscale the image.`,
        },
      };
    }
    if (dims.width * dims.height > maxPixels) {
      return {
        success: false,
        error: {
          code: 'PIXEL_LIMIT_EXCEEDED',
          message: 'Image has too many pixels for safe browser processing (over 20 megapixels). Please crop or downscale the image.',
        },
      };
    }
    return {
      success: true,
      data: { width: dims.width, height: dims.height, mimeType: sniffed, sizeBytes: bytes.length },
    };
  }

  // Dimensions not available from headers (e.g. simple WebP). Caller must
  // decode via ImageBitmap and check pixel counts before processing.
  return {
    success: true,
    data: { width: 0, height: 0, mimeType: sniffed, sizeBytes: bytes.length },
  };
}

/** Checks decoded dimensions against pixel/dimension budgets after browser decode. */
export function checkDecodedDimensions(
  width: number,
  height: number,
  options: ValidateImageBytesOptions & { mimeType?: SupportedImageMime; sizeBytes?: number } = {},
): ImageValidationOutcome {
  const maxPixels = options.maxPixels ?? IMAGE_LIMITS.maxPixels;
  const maxDimension = options.maxDimension ?? IMAGE_LIMITS.maxDimension;
  if (!width || !height || width <= 0 || height <= 0) {
    return {
      success: false,
      error: { code: 'MALFORMED_IMAGE', message: 'Image could not be decoded to obtain its dimensions.' },
    };
  }
  if (width > maxDimension || height > maxDimension) {
    return {
      success: false,
      error: {
        code: 'DIMENSION_EXCEEDED',
        message: `Image dimensions ${width}×${height} exceed the ${maxDimension}px safety bound. Please crop or downscale the image.`,
      },
    };
  }
  if (width * height > maxPixels) {
    return {
      success: false,
      error: {
        code: 'PIXEL_LIMIT_EXCEEDED',
        message: 'Decoded image exceeds the 20-megapixel processing limit. Please crop or downscale the image.',
      },
    };
  }
  return {
    success: true,
    data: {
      width,
      height,
      mimeType: options.mimeType ?? 'image/png',
      sizeBytes: options.sizeBytes ?? 0,
    },
  };
}

export const SUPPORTED_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp';
