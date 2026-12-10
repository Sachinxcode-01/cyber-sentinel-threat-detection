import { classifyPayload } from '@/core/qr/payload-classifier';
import type { QRBoundingBox, QRDecodedResult } from '@/core/image/types';

/**
 * QR decoding from canvases and images (§19) using ZXing Browser, with the
 * native BarcodeDetector API as a preferred accelerator where supported.
 *
 * Decoding is strictly read-only: payloads are returned as inert strings and
 * are never executed, navigated to, or fetched (§21).
 */

export interface QrDecodeOutcome {
  result: QRDecodedResult | null;
  method: string;
  limitations: string[];
}

interface BarcodeDetectorLikeInstance {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string; boundingBox?: DOMRectReadOnly }>>;
}
interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLikeInstance;
  getSupportedFormats?: () => Promise<string[]>;
}

function hasBarcodeDetector(): boolean {
  return (
    typeof window !== 'undefined' &&
    'BarcodeDetector' in window &&
    typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector === 'function'
  );
}

function boundingBoxFromResultPoints(
  points: Array<{ getX?: () => number; getY?: () => number; x?: number; y?: number }> | undefined,
  canvasWidth: number,
  canvasHeight: number,
): QRBoundingBox | undefined {
  if (!points || points.length === 0) return undefined;
  const xs = points.map((p) => (typeof p.getX === 'function' ? p.getX()! : (p.x ?? 0)));
  const ys = points.map((p) => (typeof p.getY === 'function' ? p.getY()! : (p.y ?? 0)));
  const minX = Math.max(0, Math.min(...xs));
  const minY = Math.max(0, Math.min(...ys));
  const maxX = Math.min(canvasWidth, Math.max(...xs));
  const maxY = Math.min(canvasHeight, Math.max(...ys));
  return {
    x: Math.round(minX),
    y: Math.round(minY),
    width: Math.max(1, Math.round(maxX - minX)),
    height: Math.max(1, Math.round(maxY - minY)),
  };
}

async function decodeWithBarcodeDetector(canvas: HTMLCanvasElement): Promise<string | null> {
  if (!hasBarcodeDetector()) return null;
  try {
    const Ctor = (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector;
    const detector = new Ctor({ formats: ['qr_code'] });
    const codes = await detector.detect(canvas);
    const first = codes[0];
    return first ? first.rawValue : null;
  } catch {
    return null;
  }
}

async function decodeWithZxing(canvas: HTMLCanvasElement): Promise<{ text: string; points?: unknown } | null> {
  try {
    const { BrowserQRCodeReader } = await import('@zxing/browser');
    const reader = new BrowserQRCodeReader();
    const result = reader.decodeFromCanvas(canvas);
    return {
      text: result.getText(),
      points: result.getResultPoints() as unknown,
    };
  } catch {
    return null;
  }
}

/**
 * Decodes the first QR code found in a canvas. Multi-code images require
 * cropping (§19) — the caller surfaces this limitation honestly.
 */
export async function decodeQrFromCanvas(
  canvas: HTMLCanvasElement,
  meta: { id: string; decodedAt?: string },
): Promise<QrDecodeOutcome> {
  const limitations: string[] = [];
  const decodedAt = meta.decodedAt ?? new Date().toISOString();

  const native = await decodeWithBarcodeDetector(canvas);
  if (native !== null) {
    const classified = classifyPayload(native);
    return {
      result: {
        id: meta.id,
        payloadType: classified.type,
        rawPayload: native,
        decodedAt,
        decodingMethod: 'BarcodeDetector API',
        limitations: [...classified.limitations, ...limitations],
      },
      method: 'BarcodeDetector API',
      limitations,
    };
  }

  const zxing = await decodeWithZxing(canvas);
  if (zxing) {
    const classified = classifyPayload(zxing.text);
    return {
      result: {
        id: meta.id,
        payloadType: classified.type,
        rawPayload: zxing.text,
        boundingBox: boundingBoxFromResultPoints(
          zxing.points as Array<{ getX?: () => number; getY?: () => number; x?: number; y?: number }> | undefined,
          canvas.width,
          canvas.height,
        ),
        decodedAt,
        decodingMethod: 'ZXing Browser',
        limitations: [...classified.limitations, ...limitations],
      },
      method: 'ZXing Browser',
      limitations,
    };
  }

  return {
    result: null,
    method: hasBarcodeDetector() ? 'BarcodeDetector API + ZXing Browser' : 'ZXing Browser',
    limitations: [
      'No QR code was detected in this image. If the image contains more than one code, crop to inspect each code separately.',
    ],
  };
}

/** Synchronous ZXing-only decode (used inside camera frame throttling loops). */
export async function decodeQrFromCanvasSync(canvas: HTMLCanvasElement): Promise<string | null> {
  const native = await decodeWithBarcodeDetector(canvas);
  if (native !== null) return native;
  const zxing = await decodeWithZxing(canvas);
  return zxing ? zxing.text : null;
}
