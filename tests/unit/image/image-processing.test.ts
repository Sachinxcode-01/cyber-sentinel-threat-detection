import { describe, expect, it } from 'vitest';
import {
  sniffImageMime,
  sniffDimensions,
  validateImageBytes,
  checkDecodedDimensions,
} from '@/core/image/image-validator';
import {
  createTransform,
  mapBoxToOriginal,
  mapBoxToProcessed,
  processedPointToOriginal,
} from '@/core/image/coordinate-transform';
import {
  adjustBrightnessContrast,
  applyGrayscale,
  applyThreshold,
  computeDownscale,
} from '@/core/image/image-preprocessor';
import { assessImageQuality, computePixelStats } from '@/core/image/image-quality';
import { readExifOrientation, exifOrientationToRotation } from '@/core/image/image-orientation';

function pngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0x00, 0x00, 0x00, 0x0d], 8);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

function jpegBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(32);
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xc0;
  bytes[4] = 0x00;
  bytes[5] = 0x11;
  bytes[6] = 0x08;
  bytes[7] = (height >> 8) & 0xff;
  bytes[8] = height & 0xff;
  bytes[9] = (width >> 8) & 0xff;
  bytes[10] = width & 0xff;
  return bytes;
}

describe('image-validator', () => {
  it('sniffs PNG/JPEG signatures and rejects SVG/executables', () => {
    expect(sniffImageMime(pngBytes(100, 80))).toBe('image/png');
    expect(sniffImageMime(jpegBytes(640, 480))).toBe('image/jpeg');
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(sniffImageMime(svg)).toBeNull();
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);
    expect(sniffImageMime(exe)).toBeNull();
  });

  it('reads PNG and JPEG dimensions from headers', () => {
    expect(sniffDimensions(pngBytes(1920, 1080), 'image/png')).toEqual({ width: 1920, height: 1080 });
    expect(sniffDimensions(jpegBytes(800, 600), 'image/jpeg')).toEqual({ width: 800, height: 600 });
  });

  it('rejects oversized files and dimension bombs', () => {
    const big = new Uint8Array(11 * 1024 * 1024);
    big.set(pngBytes(10, 10));
    const oversized = validateImageBytes(big, 'image/png');
    expect(oversized.success).toBe(false);
    if (!oversized.success) expect(oversized.error.code).toBe('OVERSIZED_FILE');

    const hugeDims = validateImageBytes(pngBytes(9000, 9000), 'image/png');
    expect(hugeDims.success).toBe(false);
    if (!hugeDims.success) expect(hugeDims.error.code).toBe('DIMENSION_EXCEEDED');
  });

  it('rejects declared/signature mismatch and empty files', () => {
    const mismatch = validateImageBytes(pngBytes(10, 10), 'image/jpeg');
    expect(mismatch.success).toBe(false);
    expect(validateImageBytes(new Uint8Array(0), 'image/png').success).toBe(false);
  });

  it('enforces decoded pixel budgets', () => {
    const ok = checkDecodedDimensions(1920, 1080, { mimeType: 'image/png' });
    expect(ok.success).toBe(true);
    const tooMany = checkDecodedDimensions(5000, 5000, {});
    expect(tooMany.success).toBe(false);
  });
});

describe('coordinate-transform', () => {
  it('round-trips boxes through crop+rotate+scale', () => {
    const t = createTransform({
      originalWidth: 1200,
      originalHeight: 800,
      cropX: 100,
      cropY: 50,
      cropWidth: 600,
      cropHeight: 400,
      rotation: 90,
      scale: 0.5,
    });
    expect(t.processedWidth).toBe(200);
    expect(t.processedHeight).toBe(300);

    const original = { x: 150, y: 100, width: 80, height: 40 };
    const processed = mapBoxToProcessed(original, t);
    const back = mapBoxToOriginal(processed, t);
    expect(back.x).toBeCloseTo(original.x, 0);
    expect(back.y).toBeCloseTo(original.y, 0);
    expect(back.width).toBeCloseTo(original.width, 0);
    expect(back.height).toBeCloseTo(original.height, 0);
  });

  it('maps processed points back to original space (identity)', () => {
    const t = createTransform({ originalWidth: 640, originalHeight: 480 });
    expect(processedPointToOriginal(10, 20, t)).toEqual({ x: 10, y: 20 });
  });

  it('handles 180 rotation', () => {
    const t = createTransform({ originalWidth: 200, originalHeight: 100, rotation: 180 });
    const box = mapBoxToOriginal({ x: 10, y: 10, width: 20, height: 10 }, t);
    expect(box).toEqual({ x: 170, y: 80, width: 20, height: 10 });
  });
});

describe('image-preprocessor pure pixel ops', () => {
  it('grayscale writes luma to all channels', () => {
    const data = new Uint8ClampedArray([255, 0, 0, 255]);
    applyGrayscale(data);
    expect(data[0]).toBe(data[1]);
    expect(data[1]).toBe(data[2]);
    expect(data[0]).toBeGreaterThan(0);
  });

  it('brightness/contrast clamp results to 0-255', () => {
    const data = new Uint8ClampedArray([128, 128, 128, 255]);
    adjustBrightnessContrast(data, 100, 0);
    expect(data[0]).toBeLessThanOrEqual(255);
    expect(data[0]).toBeGreaterThan(128);
  });

  it('threshold produces only black/white', () => {
    const data = new Uint8ClampedArray([10, 10, 10, 255, 250, 250, 250, 255]);
    applyThreshold(data);
    expect([0, 255]).toContain(data[0]!);
    expect([0, 255]).toContain(data[4]!);
  });

  it('computeDownscale bounds the longest edge', () => {
    const d = computeDownscale(6000, 3000, 1500);
    expect(d.width).toBe(1500);
    expect(d.height).toBe(750);
    const small = computeDownscale(800, 600, 1500);
    expect(small.scale).toBe(1);
  });
});

describe('image-quality', () => {
  it('classifies blurry low-contrast no-text images as no-readable-text', () => {
    const q = assessImageQuality({
      stats: { width: 800, height: 600, meanLuminance: 128, luminanceStdDev: 5, sharpness: 0.1 },
      ocrTextLength: 0,
    });
    expect(q.level).toBe('no-readable-text');
    expect(q.score).toBeLessThan(70);
  });

  it('classifies sharp high-contrast recognized images as suitable', () => {
    const q = assessImageQuality({
      stats: { width: 1600, height: 1200, meanLuminance: 150, luminanceStdDev: 80, sharpness: 0.9 },
      ocrTextLength: 200,
      ocrConfidence: 92,
    });
    expect(q.level).toBe('suitable');
    expect(q.score).toBe(100);
  });

  it('computePixelStats returns sane values for a flat image', () => {
    const data = new Uint8ClampedArray(4 * 4 * 4).fill(128);
    const stats = computePixelStats({ width: 4, height: 4, data } as ImageData);
    expect(stats.width).toBe(4);
    expect(stats.luminanceStdDev).toBe(0);
  });
});

describe('image-orientation', () => {
  it('reads EXIF orientation 6 from a minimal JPEG', () => {
    const bytes = new Uint8Array(64);
    bytes[0] = 0xff;
    bytes[1] = 0xd8;
    bytes[2] = 0xff;
    bytes[3] = 0xe1;
    const segLen = 34;
    bytes[4] = (segLen >> 8) & 0xff;
    bytes[5] = segLen & 0xff;
    bytes.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 6); // Exif\0\0
    const tiff = 12;
    bytes[tiff] = 0x49; // II little-endian
    bytes[tiff + 1] = 0x49;
    bytes[tiff + 2] = 42;
    const ifd = tiff + 8;
    bytes[tiff + 4] = 8; // IFD offset
    bytes[ifd] = 1; // entry count
    const entry = ifd + 2;
    bytes[entry] = 0x12; // tag 0x0112 little-endian
    bytes[entry + 1] = 0x01;
    bytes[entry + 8] = 6; // orientation value
    expect(readExifOrientation(bytes)).toBe(6);
    expect(exifOrientationToRotation(6)).toBe(90);
  });

  it('defaults to orientation 1 for non-JPEG data', () => {
    expect(readExifOrientation(new Uint8Array([1, 2, 3]))).toBe(1);
    expect(exifOrientationToRotation(1)).toBe(0);
  });
});
