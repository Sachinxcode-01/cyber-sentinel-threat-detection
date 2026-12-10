import type * as TesseractNamespace from 'tesseract.js';
import { IMAGE_LIMITS, type OCRResult } from '@/core/image/types';
import { mapTesseractPageToResult, type TesseractPageLike } from '@/core/ocr/result-mapper';

/**
 * Browser-local OCR engine wrapping Tesseract.js (§11).
 *
 * - Lazy initialization: the Tesseract module and worker are created only on
 *   first use, never during page render or on unrelated routes.
 * - One worker reused across jobs; languages are (re)loaded on demand.
 * - Progress events forwarded from the worker logger.
 * - Cancellation/timeout terminates the worker (Tesseract.js has no graceful
 *   per-job cancel) and marks the result cancelled/failed — never fakes data.
 * - Assets are self-hosted under /ocr (worker, WASM core, traineddata) per
 *   OCR_ENGINE.md; no image bytes ever leave the browser.
 */

export interface OcrProgressEvent {
  status: string;
  progress: number; // 0..1
}

type TesseractModule = typeof TesseractNamespace;
type TesseractWorker = Awaited<ReturnType<TesseractModule['createWorker']>>;

export interface OcrEngineConfig {
  workerPath?: string;
  corePath?: string;
  langPath?: string;
  timeoutMs?: number;
}

const DEFAULT_CONFIG: Required<OcrEngineConfig> = {
  workerPath: '/ocr/workers/worker.min.js',
  corePath: '/ocr/core/',
  langPath: '/ocr/langdata/',
  timeoutMs: IMAGE_LIMITS.ocrTimeoutMs,
};

export class OcrCancelledError extends Error {
  readonly code = 'OCR_CANCELLED' as const;
  constructor() {
    super('OCR was cancelled.');
    this.name = 'OcrCancelledError';
  }
}

export class OcrTimeoutError extends Error {
  readonly code = 'OCR_TIMEOUT' as const;
  constructor(timeoutMs: number) {
    super(`OCR exceeded the ${Math.round(timeoutMs / 1000)}s processing limit.`);
    this.name = 'OcrTimeoutError';
  }
}

export class OcrEngine {
  private worker: TesseractWorker | null = null;
  private workerLangs: string | null = null;
  private creating: Promise<TesseractWorker> | null = null;
  private tesseract: TesseractModule | null = null;
  private readonly config: Required<OcrEngineConfig>;

  constructor(config: OcrEngineConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  private async loadModule(): Promise<TesseractModule> {
    if (!this.tesseract) {
      this.tesseract = await import('tesseract.js');
    }
    return this.tesseract;
  }

  private async ensureWorker(
    languages: string[],
    onProgress?: (event: OcrProgressEvent) => void,
  ): Promise<TesseractWorker> {
    const langKey = languages.join('+');
    if (this.worker && this.workerLangs === langKey) return this.worker;
    if (this.creating) {
      const existing = await this.creating;
      if (this.workerLangs === langKey) return existing;
    }

    const Tesseract = await this.loadModule();
    const create = (async () => {
      if (this.worker) {
        // Language set changed: rebuild worker with the new language set.
        try {
          await this.worker.terminate();
        } catch {
          // ignore termination errors; we are discarding the worker anyway
        }
        this.worker = null;
        this.workerLangs = null;
      }
      const worker = await Tesseract.createWorker(languages, 1 /* LSTM_ONLY */, {
        workerPath: this.config.workerPath,
        corePath: this.config.corePath,
        langPath: this.config.langPath,
        gzip: true,
        // Keep traineddata in memory for the session; no disk cache promises
        // are made (browser Cache API behavior varies).
        cacheMethod: 'none',
        logger: (m) => {
          onProgress?.({ status: m.status, progress: m.progress });
        },
        errorHandler: (err) => {
          // Surface via console in dev; recognition failures are converted to
          // structured OCRResult failures by recognize().
          if (process.env.NODE_ENV !== 'production') {
            console.warn('[CyberSentinel OCR] worker error', err);
          }
        },
      });
      this.worker = worker;
      this.workerLangs = langKey;
      return worker;
    })();
    this.creating = create;
    try {
      return await create;
    } finally {
      this.creating = null;
    }
  }

  /**
   * Recognizes text in a canvas/blob with granular (blocks) output.
   * Throws OcrCancelledError / OcrTimeoutError on abort; other failures
   * throw the underlying error after terminating the worker for hygiene.
   */
  async recognize(params: {
    image: HTMLCanvasElement | Blob;
    imageId: string;
    languages: string[];
    imageWidth: number;
    imageHeight: number;
    signal?: AbortSignal;
    onProgress?: (event: OcrProgressEvent) => void;
  }): Promise<OCRResult> {
    const { image, imageId, languages, imageWidth, imageHeight, signal, onProgress } = params;
    const startedAt = performance.now();
    const langs = languages.length > 0 ? languages : ['eng'];

    if (signal?.aborted) throw new OcrCancelledError();

    const worker = await this.ensureWorker(langs, onProgress);
    if (signal?.aborted) throw new OcrCancelledError();

    let timedOut = false;
    let abortHandler: (() => void) | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      timedOut = true;
    }, this.config.timeoutMs);

    try {
      const recognizePromise = worker.recognize(image, {}, { blocks: true, text: true });
      const abortPromise = new Promise<never>((_resolve, reject) => {
        abortHandler = () => reject(new OcrCancelledError());
        signal?.addEventListener('abort', abortHandler, { once: true });
        pollId = setInterval(() => {
          if (timedOut) reject(new OcrTimeoutError(this.config.timeoutMs));
        }, 100);
      });

      const { data } = await Promise.race([recognizePromise, abortPromise]);
      const durationMs = performance.now() - startedAt;
      return mapTesseractPageToResult({
        page: data as unknown as TesseractPageLike,
        imageId,
        languages: langs,
        processingDurationMs: durationMs,
        imageWidth,
        imageHeight,
        status: 'completed',
      });
    } catch (err) {
      const durationMs = performance.now() - startedAt;
      if (err instanceof OcrCancelledError || err instanceof OcrTimeoutError) {
        // Terminate the worker: Tesseract.js cannot gracefully cancel a job.
        await this.terminateWorker();
        return {
          imageId,
          text: '',
          language: langs,
          regions: [],
          processingDurationMs: Math.round(durationMs),
          imageWidth,
          imageHeight,
          status: 'cancelled',
          limitations: [
            err instanceof OcrTimeoutError
              ? 'OCR timed out before completion; no text was extracted. This is not evidence of safety.'
              : 'OCR was cancelled by the user before completion; no metrics were recorded.',
          ],
        };
      }
      await this.terminateWorker();
      throw err;
    } finally {
      clearTimeout(timeoutId);
      if (pollId) clearInterval(pollId);
      if (abortHandler && signal) signal.removeEventListener('abort', abortHandler);
    }
  }

  async terminateWorker(): Promise<void> {
    const w = this.worker;
    this.worker = null;
    this.workerLangs = null;
    if (w) {
      try {
        await w.terminate();
      } catch {
        // ignore — worker is discarded either way
      }
    }
  }

  get isInitialized(): boolean {
    return this.worker !== null;
  }

  get activeLanguages(): string[] {
    return this.workerLangs ? this.workerLangs.split('+') : [];
  }
}

/** Process-wide singleton: one OCR worker by default (§9 concurrent limit = 1). */
let sharedEngine: OcrEngine | null = null;

export function getSharedOcrEngine(): OcrEngine {
  if (!sharedEngine) sharedEngine = new OcrEngine();
  return sharedEngine;
}

export async function terminateSharedOcrEngine(): Promise<void> {
  if (sharedEngine) {
    await sharedEngine.terminateWorker();
    sharedEngine = null;
  }
}
