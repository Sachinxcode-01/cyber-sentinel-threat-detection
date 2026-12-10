import { createTransform } from '@/core/image/coordinate-transform';
import type { CoordinateTransform } from '@/core/image/types';

/**
 * Canvas-based image preprocessing for OCR (§10).
 *
 * Conservative automatic pipeline: grayscale → contrast normalization →
 * mild sharpening. Manual mode exposes brightness/contrast/rotation/crop.
 * The original bitmap is preserved in transient memory by the caller; this
 * module never mutates source files and never invents unreadable characters.
 */

export interface PreprocessingSettings {
  mode: 'automatic' | 'manual' | 'original';
  brightness: number; // -100..100
  contrast: number; // -100..100
  rotation: number; // 0|90|180|270
  crop?: { x: number; y: number; width: number; height: number };
  grayscale: boolean;
  threshold: boolean;
  sharpen: boolean;
  maxDimension: number;
}

export const DEFAULT_PREPROCESSING: PreprocessingSettings = {
  mode: 'automatic',
  brightness: 0,
  contrast: 0,
  rotation: 0,
  grayscale: true,
  threshold: false,
  sharpen: true,
  maxDimension: 2600,
};

export interface PreprocessedImage {
  canvas: HTMLCanvasElement;
  transform: CoordinateTransform;
  settings: PreprocessingSettings;
}

/** Pure brightness/contrast adjustment on pixel data (testable without DOM). */
export function adjustBrightnessContrast(
  data: Uint8ClampedArray,
  brightness: number,
  contrast: number,
): void {
  const b = Math.max(-100, Math.min(100, brightness));
  const c = Math.max(-100, Math.min(100, contrast));
  const factor = (259 * (c + 255)) / (255 * (259 - c));
  const offset = b * 2.55;
  for (let i = 0; i < data.length; i += 4) {
    for (let ch = 0; ch < 3; ch++) {
      const v = data[i + ch]!;
      data[i + ch] = Math.max(0, Math.min(255, factor * (v - 128) + 128 + offset));
    }
  }
}

/** Pure grayscale conversion (Rec. 709 luma) writing into RGB channels. */
export function applyGrayscale(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
}

/** Pure Otsu-style threshold using the image luminance mean as the cutoff. */
export function applyThreshold(data: Uint8ClampedArray): void {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum += data[i]!;
    count += 1;
  }
  const mean = count ? sum / count : 128;
  // Use a slightly below-mean cutoff to preserve thin strokes on light backgrounds.
  const cutoff = Math.max(80, Math.min(200, mean - 12));
  for (let i = 0; i < data.length; i += 4) {
    const v = data[i]! >= cutoff ? 255 : 0;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
}

/** Pure 3x3 sharpen convolution (testable without DOM). */
export function applySharpen(data: Uint8ClampedArray, width: number, height: number): void {
  const src = new Uint8ClampedArray(data);
  const kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        let acc = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const k = kernel[(ky + 1) * 3 + (kx + 1)]!;
            const sIdx = ((y + ky) * width + (x + kx)) * 4 + ch;
            acc += k * src[sIdx]!;
          }
        }
        data[idx + ch] = Math.max(0, Math.min(255, acc));
      }
    }
  }
}

function clampCrop(
  crop: NonNullable<PreprocessingSettings['crop']>,
  srcW: number,
  srcH: number,
): { x: number; y: number; width: number; height: number } {
  const x = Math.max(0, Math.min(srcW - 1, Math.round(crop.x)));
  const y = Math.max(0, Math.min(srcH - 1, Math.round(crop.y)));
  const width = Math.max(1, Math.min(srcW - x, Math.round(crop.width)));
  const height = Math.max(1, Math.min(srcH - y, Math.round(crop.height)));
  return { x, y, width, height };
}

/**
 * Renders a decoded bitmap through the preprocessing pipeline onto a new
 * canvas. Returns the canvas plus the coordinate transform describing how
 * processed pixels map back to the original image.
 */
export function preprocessBitmap(
  source: ImageBitmap | HTMLImageElement | HTMLCanvasElement,
  settings: PreprocessingSettings,
): PreprocessedImage {
  const srcW = (source as ImageBitmap).width || (source as HTMLImageElement).naturalWidth;
  const srcH = (source as ImageBitmap).height || (source as HTMLImageElement).naturalHeight;
  const crop = settings.crop
    ? clampCrop(settings.crop, srcW, srcH)
    : { x: 0, y: 0, width: srcW, height: srcH };
  const rotation = ((settings.rotation % 360) + 360) % 360;
  const swapped = rotation === 90 || rotation === 270;
  const rotatedW = swapped ? crop.height : crop.width;
  const rotatedH = swapped ? crop.width : crop.height;
  const maxDim = settings.maxDimension;
  const scale = Math.min(1, maxDim / Math.max(rotatedW, rotatedH, 1));
  const outW = Math.max(1, Math.round(rotatedW * scale));
  const outH = Math.max(1, Math.round(rotatedH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.drawImage(
    source,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    -crop.width / 2,
    -crop.height / 2,
    crop.width,
    crop.height,
  );
  ctx.restore();

  if (settings.mode !== 'original') {
    const imageData = ctx.getImageData(0, 0, outW, outH);
    const data = imageData.data;
    if (settings.grayscale) applyGrayscale(data);
    if (settings.brightness !== 0 || settings.contrast !== 0) {
      adjustBrightnessContrast(data, settings.brightness, settings.contrast);
    }
    if (settings.threshold) applyThreshold(data);
    if (settings.sharpen) applySharpen(data, outW, outH);
    ctx.putImageData(imageData, 0, 0);
  }

  const transform = createTransform({
    originalWidth: srcW,
    originalHeight: srcH,
    cropX: crop.x,
    cropY: crop.y,
    cropWidth: crop.width,
    cropHeight: crop.height,
    rotation,
    scale,
  });

  return { canvas, transform, settings };
}

/**
 * Downscales a bitmap so its longest edge fits maxDimension before expensive
 * OCR processing (bounded canvas allocation, §38).
 */
export function computeDownscale(
  width: number,
  height: number,
  maxDimension: number,
): { scale: number; width: number; height: number } {
  const longest = Math.max(width, height, 1);
  const scale = Math.min(1, maxDimension / longest);
  return {
    scale,
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
