'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeQrFromCanvasSync } from '@/core/qr/decoder';
import {
  analyzeQrImageFile,
  analyzeQrPayloadString,
  disposeQrAssessment,
  type QrImageAssessment,
} from '@/services/visual-analysis/qr-analysis.service';
import { useSessionScanStore } from '@/stores/session-scan.store';

export type QrScanMode = 'image' | 'camera' | 'manual';

const FRAME_INTERVAL_MS = 350;
const MAX_DECODE_FAILURES_BEFORE_HINT = 12;

/**
 * QR scanner orchestration (§18–§26): image files, live camera frames
 * (throttled local decode), or manually entered decoded content. Decoded
 * payloads are inert — this hook never navigates, launches apps, or fetches.
 */
export function useQrScanner() {
  const [mode, setMode] = useState<QrScanMode>('image');
  const [assessment, setAssessment] = useState<QrImageAssessment | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const failuresRef = useRef(0);
  const lastAttemptRef = useRef(0);
  const decodingRef = useRef(false);
  const addScanResult = useSessionScanStore((s) => s.addScanResult);

  const commit = useCallback(
    (next: QrImageAssessment) => {
      setAssessment((prev) => {
        if (prev) disposeQrAssessment(prev);
        return next;
      });
      if (next.scan) addScanResult(next.scan);
    },
    [addScanResult],
  );

  const analyzeFile = useCallback(
    async (file: File) => {
      setError(null);
      setHint(null);
      setIsDecoding(true);
      try {
        const res = await analyzeQrImageFile(file);
        commit(res);
        if (res.error) setError(res.error);
      } finally {
        setIsDecoding(false);
      }
    },
    [commit],
  );

  const analyzeManual = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (trimmed.length < 1) {
        setError('Paste or type decoded QR content first.');
        return;
      }
      setError(null);
      const res = analyzeQrPayloadString(trimmed);
      commit(res);
    },
    [commit],
  );

  /** Called by the camera loop with each video frame (throttled). */
  const processCameraFrame = useCallback(
    async (video: HTMLVideoElement) => {
      const now = Date.now();
      if (decodingRef.current) return;
      if (now - lastAttemptRef.current < FRAME_INTERVAL_MS) return;
      lastAttemptRef.current = now;
      if (video.videoWidth === 0 || video.videoHeight === 0) return;
      decodingRef.current = true;
      setFrameCount((c) => c + 1);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0);
        const text = await decodeQrFromCanvasSync(canvas);
        if (text) {
          failuresRef.current = 0;
          setHint(null);
          const res = analyzeQrPayloadString(text);
          commit(res);
          return true;
        }
        failuresRef.current += 1;
        if (failuresRef.current === MAX_DECODE_FAILURES_BEFORE_HINT) {
          setHint(
            'No QR code found yet. Align the code inside the frame, improve lighting, or switch to image selection.',
          );
        }
        return false;
      } catch {
        return false;
      } finally {
        decodingRef.current = false;
      }
    },
    [commit],
  );

  const clear = useCallback(() => {
    setAssessment((prev) => {
      if (prev) disposeQrAssessment(prev);
      return null;
    });
    setError(null);
    setHint(null);
    failuresRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      setAssessment((prev) => {
        if (prev) disposeQrAssessment(prev);
        return null;
      });
    };
  }, []);

  return {
    mode,
    setMode,
    assessment,
    isDecoding,
    error,
    hint,
    frameCount,
    analyzeFile,
    analyzeManual,
    processCameraFrame,
    clear,
  };
}
