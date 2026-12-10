import type { CoordinateTransform, OCRBoundingBox } from '@/core/image/types';

/**
 * Coordinate transformation between original, processed (cropped/rotated/resized)
 * and display spaces. Manual-enhancement pipelines produce boxes in the
 * processed image; evidence overlays need them in original-image space.
 *
 * Transform pipeline (forward, original → processed):
 *   1. Crop region: origin (cropX, cropY), size (cropW, cropH).
 *      Defaults to the full image when cropWidth/cropHeight are omitted.
 *   2. Rotate by `rotation` degrees clockwise (0/90/180/270).
 *   3. Scale by `scale`.
 * Inverse maps processed-space boxes back to original space.
 */
export function createTransform(params: {
  originalWidth: number;
  originalHeight: number;
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
  rotation?: number;
  scale?: number;
}): CoordinateTransform {
  const rotation = ((params.rotation ?? 0) % 360 + 360) % 360;
  const scale = params.scale ?? 1;
  const cropX = params.cropX ?? 0;
  const cropY = params.cropY ?? 0;
  const cropW = Math.min(
    params.cropWidth ?? params.originalWidth - cropX,
    params.originalWidth - cropX,
  );
  const cropH = Math.min(
    params.cropHeight ?? params.originalHeight - cropY,
    params.originalHeight - cropY,
  );
  const swapped = rotation === 90 || rotation === 270;
  return {
    scale,
    cropX,
    cropY,
    rotation,
    originalWidth: params.originalWidth,
    originalHeight: params.originalHeight,
    processedWidth: Math.max(1, Math.round((swapped ? cropH : cropW) * scale)),
    processedHeight: Math.max(1, Math.round((swapped ? cropW : cropH) * scale)),
  };
}

/** Crop dimensions implied by a transform (pre-rotation, pre-scale). */
export function cropSize(t: CoordinateTransform): { width: number; height: number } {
  const swapped = t.rotation === 90 || t.rotation === 270;
  return {
    width: (swapped ? t.processedHeight : t.processedWidth) / t.scale,
    height: (swapped ? t.processedWidth : t.processedHeight) / t.scale,
  };
}

function rotatePoint(
  x: number,
  y: number,
  srcW: number,
  srcH: number,
  rotation: number,
): { x: number; y: number } {
  switch (rotation) {
    case 90:
      return { x: srcH - y, y: x };
    case 180:
      return { x: srcW - x, y: srcH - y };
    case 270:
      return { x: y, y: srcW - x };
    default:
      return { x, y };
  }
}

/** Maps a point in processed space back to original image space. */
export function processedPointToOriginal(
  px: number,
  py: number,
  t: CoordinateTransform,
): { x: number; y: number } {
  const unscaledX = px / t.scale;
  const unscaledY = py / t.scale;
  // Rotated-frame dimensions (pre-scale) are exactly the processed canvas
  // dimensions divided by scale, regardless of rotation.
  const rotW = t.processedWidth / t.scale;
  const rotH = t.processedHeight / t.scale;
  const inverseRotation = (360 - t.rotation) % 360;
  const rotated = rotatePoint(unscaledX, unscaledY, rotW, rotH, inverseRotation);
  return { x: rotated.x + t.cropX, y: rotated.y + t.cropY };
}

/** Maps a bounding box from processed space to original image space. */
export function mapBoxToOriginal(box: OCRBoundingBox, t: CoordinateTransform): OCRBoundingBox {
  const corners = [
    processedPointToOriginal(box.x, box.y, t),
    processedPointToOriginal(box.x + box.width, box.y, t),
    processedPointToOriginal(box.x, box.y + box.height, t),
    processedPointToOriginal(box.x + box.width, box.y + box.height, t),
  ];
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = Math.max(0, Math.min(...xs));
  const minY = Math.max(0, Math.min(...ys));
  const maxX = Math.min(t.originalWidth, Math.max(...xs));
  const maxY = Math.min(t.originalHeight, Math.max(...ys));
  return {
    x: Math.round(minX),
    y: Math.round(minY),
    width: Math.max(1, Math.round(maxX - minX)),
    height: Math.max(1, Math.round(maxY - minY)),
  };
}

/** Maps a bounding box from original space into processed (display) space. */
export function mapBoxToProcessed(box: OCRBoundingBox, t: CoordinateTransform): OCRBoundingBox {
  const { width: cropW, height: cropH } = cropSize(t);
  const relX = box.x - t.cropX;
  const relY = box.y - t.cropY;
  const corners = [
    rotatePoint(relX, relY, cropW, cropH, t.rotation),
    rotatePoint(relX + box.width, relY, cropW, cropH, t.rotation),
    rotatePoint(relX, relY + box.height, cropW, cropH, t.rotation),
    rotatePoint(relX + box.width, relY + box.height, cropW, cropH, t.rotation),
  ];
  const xs = corners.map((c) => c.x * t.scale);
  const ys = corners.map((c) => c.y * t.scale);
  const minX = Math.max(0, Math.min(...xs));
  const minY = Math.max(0, Math.min(...ys));
  const maxX = Math.min(t.processedWidth, Math.max(...xs));
  const maxY = Math.min(t.processedHeight, Math.max(...ys));
  return {
    x: Math.round(minX),
    y: Math.round(minY),
    width: Math.max(1, Math.round(maxX - minX)),
    height: Math.max(1, Math.round(maxY - minY)),
  };
}

/** Returns the processed (display) size for a given transform. */
export function processedSize(t: CoordinateTransform): { width: number; height: number } {
  return { width: t.processedWidth, height: t.processedHeight };
}
