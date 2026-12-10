/**
 * Shared types for the Phase 08 visual security (image / OCR / QR) pipeline.
 * All types are browser-safe and do not reference DOM or Node globals except
 * where explicitly noted.
 */

export interface OCRBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OCRTextRegion {
  id: string;
  text: string;
  confidence?: number;
  boundingBox: OCRBoundingBox;
  startIndex?: number;
  endIndex?: number;
}

export type OCRResultStatus = 'completed' | 'partial' | 'failed' | 'cancelled';

export interface OCRResult {
  imageId: string;
  text: string;
  language: string[];
  confidence?: number;
  regions: OCRTextRegion[];
  processingDurationMs: number;
  imageWidth: number;
  imageHeight: number;
  status: OCRResultStatus;
  limitations: string[];
}

export type QRPayloadType =
  | 'url'
  | 'upi-payment'
  | 'plain-text'
  | 'wifi'
  | 'contact'
  | 'email'
  | 'telephone'
  | 'sms'
  | 'application-deep-link'
  | 'unknown';

export interface QRBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface QRDecodedResult {
  id: string;
  payloadType: QRPayloadType;
  rawPayload: string;
  boundingBox?: QRBoundingBox;
  decodedAt: string;
  decodingMethod: string;
  limitations: string[];
}

export interface UpiPayeeInfo {
  /** Value encoded in the QR payload only — never presented as verified identity. */
  payeeAddress?: string;
  payeeName?: string;
  amount?: number;
  currency?: string;
  transactionRef?: string;
  transactionNote?: string;
  /** Raw query keys present in the payload (masked where sensitive). */
  presentKeys: string[];
  limitations: string[];
}

export type ImageQualityLevel =
  | 'suitable'
  | 'reduced-confidence'
  | 'partial-text'
  | 'no-readable-text'
  | 'requires-correction';

export interface ImageQualityAssessment {
  level: ImageQualityLevel;
  score: number;
  signals: {
    resolutionWidth: number;
    resolutionHeight: number;
    estimatedBlur: number;
    contrast: number;
    ocrAvailableText: boolean;
    ocrConfidence?: number;
  };
  recommendations: string[];
}

export interface CoordinateTransform {
  /** Scale applied when producing the processed image (e.g. downscale factor). */
  scale: number;
  /** Crop origin in original image coordinates. */
  cropX: number;
  cropY: number;
  /** Rotation in degrees applied to the image (0, 90, 180, 270). */
  rotation: number;
  originalWidth: number;
  originalHeight: number;
  processedWidth: number;
  processedHeight: number;
}

export interface ImageLimits {
  maxFileBytes: number;
  maxPixels: number;
  maxImagesPerAssessment: number;
  ocrTimeoutMs: number;
  maxDimension: number;
}

export const IMAGE_LIMITS: ImageLimits = {
  maxFileBytes: 10 * 1024 * 1024, // 10 MiB
  maxPixels: 20_000_000, // 20 megapixels
  maxImagesPerAssessment: 5,
  ocrTimeoutMs: 30_000,
  maxDimension: 4096,
};
