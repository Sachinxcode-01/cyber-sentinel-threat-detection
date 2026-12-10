/**
 * EXIF orientation normalization for decoded images (§10).
 *
 * Browsers that honor EXIF orientation when decoding via createImageBitmap /
 * <img> already present upright pixels; this module provides the documented
 * fallback: detect the EXIF orientation tag from JPEG headers and return the
 * rotation needed to display upright. Unknown orientation returns 0.
 */

export function readExifOrientation(bytes: Uint8Array): number {
  // JPEG only. APP1 segment may contain Exif TIFF header.
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  let offset = 2;
  while (offset < bytes.length - 1) {
    if (bytes[offset] !== 0xff) return 1;
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    if (offset + 4 > bytes.length) break;
    const segLen = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    if (marker === 0xe1 && segLen > 10) {
      // Expect 'Exif\0\0'
      const exifStart = offset + 4;
      if (
        bytes[exifStart] === 0x45 && // E
        bytes[exifStart + 1] === 0x78 && // x
        bytes[exifStart + 2] === 0x69 && // i
        bytes[exifStart + 3] === 0x66 // f
      ) {
        const tiffStart = exifStart + 6;
        if (tiffStart + 8 > bytes.length) return 1;
        const littleEndian =
          bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49; // 'II'
        const read16 = (at: number): number =>
          littleEndian
            ? bytes[at]! | (bytes[at + 1]! << 8)
            : (bytes[at]! << 8) | bytes[at + 1]!;
        const read32 = (at: number): number =>
          littleEndian
            ? bytes[at]! |
              (bytes[at + 1]! << 8) |
              (bytes[at + 2]! << 16) |
              (bytes[at + 3]! << 24)
            : (bytes[at]! << 24) |
              (bytes[at + 1]! << 16) |
              (bytes[at + 2]! << 8) |
              bytes[at + 3]!;
        const ifdOffset = read32(tiffStart + 4);
        const ifdStart = tiffStart + ifdOffset;
        if (ifdStart + 2 > bytes.length) return 1;
        const entryCount = read16(ifdStart);
        for (let i = 0; i < entryCount; i++) {
          const entryStart = ifdStart + 2 + i * 12;
          if (entryStart + 12 > bytes.length) break;
          const tag = read16(entryStart);
          if (tag === 0x0112) {
            // Orientation
            const value = read16(entryStart + 8);
            return value >= 1 && value <= 8 ? value : 1;
          }
        }
        return 1;
      }
    }
    if (segLen < 2) break;
    offset += 2 + segLen;
  }
  return 1;
}

/** Clockwise rotation (degrees) needed to upright an EXIF orientation value. */
export function exifOrientationToRotation(orientation: number): number {
  switch (orientation) {
    case 3:
      return 180;
    case 6:
      return 90;
    case 8:
      return 270;
    default:
      return 0;
  }
}

export function needsTranspose(orientation: number): boolean {
  return orientation === 5 || orientation === 6 || orientation === 7 || orientation === 8;
}
