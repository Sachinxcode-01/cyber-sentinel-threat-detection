'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraState =
  | 'idle'
  | 'requesting-permission'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'insecure-context'
  | 'stopped'
  | 'error';

export interface CameraDevice {
  deviceId: string;
  label: string;
}

/**
 * User-authorized camera lifecycle (§25).
 *
 * - Tools request video only (never microphone) and only after an explicit
 *   user action — never automatically on page load.
 * - Secure-context is required; insecure contexts produce a clear state.
 * - All tracks are stopped on stop/unmount; frames are decoded locally and
 *   never recorded or transmitted.
 */
export function useCamera() {
  const [state, setState] = useState<CameraState>('idle');
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isSecure = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.isSecureContext === true;
  }, []);

  const isSupported = useCallback(() => {
    return (
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }, []);

  const refreshDevices = useCallback(async (stream?: MediaStream) => {
    if (!isSupported()) return;
    try {
      const infos = await navigator.mediaDevices.enumerateDevices();
      const videos = infos
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${i + 1}`,
        }));
      setDevices(videos);
      const activeTrack = (stream ?? streamRef.current)?.getVideoTracks()[0];
      if (activeTrack) {
        setActiveDeviceId(activeTrack.getSettings().deviceId ?? null);
        const capsSupported = supportsTorch(activeTrack);
        setTorchSupported(capsSupported);
      }
    } catch {
      // Device enumeration may be restricted until permission is granted.
    }
  }, [isSupported]);

  const stop = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setState((prev) => (prev === 'active' ? 'stopped' : prev));
  }, []);

  const start = useCallback(
    async (deviceId?: string) => {
      setErrorMessage(null);
      if (!isSecure()) {
        setState('insecure-context');
        setErrorMessage('Camera access requires a secure (HTTPS or localhost) browser context.');
        return null;
      }
      if (!isSupported()) {
        setState('unavailable');
        setErrorMessage('This browser does not support camera access. Use image selection instead.');
        return null;
      }

      // Stop any existing stream first.
      stop();
      setState('requesting-permission');
      try {
        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, facingMode: { ideal: 'environment' } }
            : { facingMode: { ideal: 'environment' } },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setState('active');
        void refreshDevices(stream);
        return stream;
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setState('denied');
          setErrorMessage(
            'Camera permission was denied. Allow camera access in your browser settings, or use image selection instead.',
          );
        } else if (
          name === 'NotFoundError' ||
          name === 'OverconstrainedError' ||
          name === 'NotReadableError'
        ) {
          setState('unavailable');
          setErrorMessage('No usable camera was found. Use image selection instead.');
        } else {
          setState('error');
          setErrorMessage('Camera could not be started. Use image selection instead.');
        }
        return null;
      }
    },
    [isSecure, isSupported, refreshDevices, stop],
  );

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !supportsTorch(track)) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        advanced: [{ torch: next } as MediaTrackConstraints],
      });
      setTorchOn(next);
    } catch {
      // Torch is best-effort only.
    }
  }, [torchOn]);

  // Stop all tracks on unmount — camera resources must never leak (§25).
  useEffect(() => {
    return () => {
      const stream = streamRef.current;
      if (stream) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
        streamRef.current = null;
      }
    };
  }, []);

  return {
    state,
    devices,
    activeDeviceId,
    torchSupported,
    torchOn,
    errorMessage,
    videoRef,
    isSupported: isSupported(),
    isSecure: isSecure(),
    start,
    stop,
    toggleTorch,
    refreshDevices: () => void refreshDevices(),
  };
}

function supportsTorch(track: MediaStreamTrack): boolean {
  try {
    const caps = (
      track as unknown as { getCapabilities?: () => { torch?: boolean } }
    ).getCapabilities?.();
    return caps?.torch === true;
  } catch {
    return false;
  }
}
