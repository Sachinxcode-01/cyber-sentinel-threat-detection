import { parseApkBuffer } from '@/core/application/apk-parser';

export interface ApkWorkerInspectRequest {
  type: 'inspect';
  requestId: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  maxApkFileBytes: number;
  buffer: ArrayBuffer;
}

export interface ApkWorkerCancelRequest {
  type: 'cancel';
  requestId: string;
}

export type ApkWorkerInboundMessage = ApkWorkerInspectRequest | ApkWorkerCancelRequest;

export type ApkWorkerStage =
  | 'validating-archive'
  | 'calculating-hash'
  | 'parsing-manifest'
  | 'inspecting-certificates';

export type ApkWorkerOutboundMessage =
  | {
      type: 'progress';
      requestId: string;
      stage: ApkWorkerStage;
    }
  | {
      type: 'result';
      requestId: string;
      outcome: Awaited<ReturnType<typeof parseApkBuffer>>;
    }
  | {
      type: 'error';
      requestId: string;
      message: string;
    };

const activeControllers = new Map<string, AbortController>();

self.addEventListener('message', async (event: MessageEvent<ApkWorkerInboundMessage>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'cancel') {
    const ctrl = activeControllers.get(msg.requestId);
    ctrl?.abort();
    activeControllers.delete(msg.requestId);
    return;
  }

  if (msg.type === 'inspect') {
    const controller = new AbortController();
    activeControllers.set(msg.requestId, controller);

    try {
      self.postMessage({
        type: 'progress',
        requestId: msg.requestId,
        stage: 'validating-archive',
      } satisfies ApkWorkerOutboundMessage);

      let workingBuffer: ArrayBuffer | null = msg.buffer;

      self.postMessage({
        type: 'progress',
        requestId: msg.requestId,
        stage: 'parsing-manifest',
      } satisfies ApkWorkerOutboundMessage);

      const outcome = await parseApkBuffer(workingBuffer, {
        fileName: msg.fileName,
        fileSizeBytes: msg.fileSizeBytes,
        mimeType: msg.mimeType,
        maxApkFileBytes: msg.maxApkFileBytes,
        signal: controller.signal,
      });

      // Explicitly release ArrayBuffer reference immediately after static extraction
      workingBuffer = null;

      if (!controller.signal.aborted) {
        self.postMessage({
          type: 'result',
          requestId: msg.requestId,
          outcome,
        } satisfies ApkWorkerOutboundMessage);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        self.postMessage({
          type: 'error',
          requestId: msg.requestId,
          message: err instanceof Error ? err.message : 'Unexpected worker APK inspection error.',
        } satisfies ApkWorkerOutboundMessage);
      }
    } finally {
      activeControllers.delete(msg.requestId);
    }
  }
});
