'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Camera, CameraOff, Flashlight, RefreshCcw, VideoOff } from 'lucide-react';
import { useCamera } from '@/features/qr-security/hooks/use-camera';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

interface CameraScannerProps {
  onFrame: (video: HTMLVideoElement) => Promise<boolean | void>;
  onDecoded: () => void;
  paused: boolean;
}

/**
 * Live camera QR scanner UI (§26): premium cybersecurity framing with
 * turquoise corners and a decorative sweep. Decoding pauses on success so
 * the user reviews inert content before any action. Camera access is only
 * requested after the explicit Start Camera action.
 */
export function CameraScanner({ onFrame, onDecoded, paused }: CameraScannerProps) {
  const camera = useCamera();
  const overlayRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const loop = useCallback(async () => {
    const video = camera.videoRef.current;
    if (video && !pausedRef.current && camera.state === 'active') {
      const found = await onFrame(video);
      if (found === true) {
        onDecoded();
      }
    }
    rafRef.current = window.requestAnimationFrame(() => void loop());
  }, [camera.state, camera.videoRef, onFrame, onDecoded]);

  useEffect(() => {
    if (camera.state === 'active') {
      rafRef.current = window.requestAnimationFrame(() => void loop());
    }
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [camera.state, loop]);

  // Stop camera when the component receives a decoded result (paused) so
  // frames are not processed behind the report.
  useEffect(() => {
    if (paused && camera.state === 'active') {
      camera.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  useGSAP(
    () => {
      if (!sweepRef.current || camera.state !== 'active') return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tween = gsap.fromTo(
          sweepRef.current,
          { top: '12%' },
          { top: '86%', duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 },
        );
        return () => {
          tween.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: overlayRef, dependencies: [camera.state] },
  );

  const handleStart = () => void camera.start(camera.activeDeviceId ?? undefined);
  const handleFlip = () => {
    const next = camera.devices.find((d) => d.deviceId !== camera.activeDeviceId);
    if (next) void camera.start(next.deviceId);
  };

  return (
    <section aria-label="Live camera QR scanner" className="rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
      <div ref={overlayRef} className="relative overflow-hidden rounded-lg border border-[#1E3335] bg-black">
        <video
          ref={camera.videoRef}
          className={cn('aspect-[4/3] w-full object-cover', camera.state !== 'active' && 'hidden')}
          playsInline
          muted
          aria-label="Camera preview"
        />
        {camera.state === 'active' && (
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {/* Corner indicators */}
            <span className="absolute left-[18%] top-[14%] h-8 w-8 border-l-2 border-t-2 border-[#37E5DB]" />
            <span className="absolute right-[18%] top-[14%] h-8 w-8 border-r-2 border-t-2 border-[#37E5DB]" />
            <span className="absolute bottom-[14%] left-[18%] h-8 w-8 border-b-2 border-l-2 border-[#37E5DB]" />
            <span className="absolute bottom-[14%] right-[18%] h-8 w-8 border-b-2 border-r-2 border-[#37E5DB]" />
            {/* Decorative sweep — indicates scanning is active, not progress */}
            <div
              ref={sweepRef}
              className="absolute left-[20%] right-[20%] h-[2px] rounded bg-[#37E5DB]/70 shadow-[0_0_10px_rgba(55,229,219,0.65)]"
              style={{ top: '12%' }}
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-[5px] border border-[#1B3A3C] bg-[#0D2123]/90 px-2 py-0.5 text-[10px] font-medium text-[#37E5DB]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#37E5DB]" aria-hidden="true" />
              CAMERA ACTIVE
            </span>
          </div>
        )}

        {camera.state !== 'active' && (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 px-6 text-center">
            <VideoOff className="h-8 w-8 text-[#2B4A4D]" aria-hidden="true" />
            <p className="text-[12px] font-medium text-[#E6EBEB]">
              {camera.state === 'denied'
                ? 'Camera permission denied'
                : camera.state === 'unavailable' || camera.state === 'insecure-context'
                  ? 'Camera unavailable'
                  : camera.state === 'requesting-permission'
                    ? 'Waiting for camera permission…'
                    : 'Camera is off'}
            </p>
            <p className="max-w-xs text-[11px] leading-relaxed text-[#7D8587]">
              {camera.errorMessage ??
                'Frames are decoded locally in your browser and never recorded or transmitted. Image selection works without a camera.'}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {camera.state !== 'active' ? (
          <button
            type="button"
            onClick={handleStart}
            disabled={camera.state === 'requesting-permission'}
            className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>
              {camera.state === 'requesting-permission' ? 'Starting…' : 'Start Camera'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => camera.stop()}
            className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#482610] bg-[#2A180B] px-3 py-1.5 text-[11.5px] font-medium text-[#F97316] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            <span>Stop Camera</span>
          </button>
        )}

        {camera.devices.length > 1 && (
          <button
            type="button"
            onClick={handleFlip}
            disabled={camera.state !== 'active'}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          >
            <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Flip camera</span>
          </button>
        )}

        {camera.torchSupported && camera.state === 'active' && (
          <button
            type="button"
            onClick={() => void camera.toggleTorch()}
            aria-pressed={camera.torchOn}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              camera.torchOn
                ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                : 'border-[#1B2D30] bg-[#0B1517] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB]',
            )}
          >
            <Flashlight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Torch {camera.torchOn ? 'on' : 'off'}</span>
          </button>
        )}

        <span className="ml-auto text-[10px] text-[#7D8587]">
          Video only · no microphone · local decode
        </span>
      </div>

      {camera.state === 'denied' && (
        <p className="mt-2 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11px] text-[#FDBA74]" role="alert">
          Permission was denied. You can allow camera access in your browser site settings, or
          continue with image selection below — no camera is required.
        </p>
      )}
      {camera.state === 'insecure-context' && (
        <p className="mt-2 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11px] text-[#FDBA74]" role="alert">
          Camera scanning needs a secure context (HTTPS or localhost). Image selection remains
          fully available.
        </p>
      )}
    </section>
  );
}
