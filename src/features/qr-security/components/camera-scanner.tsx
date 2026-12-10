'use client';

import { useEffect, useRef } from 'react';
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const {
    state: cameraState,
    devices,
    activeDeviceId,
    torchSupported,
    torchOn,
    errorMessage,
    start,
    stop,
    toggleTorch,
  } = useCamera(videoRef);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Frame loop: runs only while the camera is active; self-schedules via an
  // effect-local tick so no hook initializer references itself.
  useEffect(() => {
    if (cameraState !== 'active') return;
    let rafId = 0;
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      if (video && !pausedRef.current) {
        const found = await onFrame(video);
        if (found === true) {
          onDecoded();
        }
      }
      if (!cancelled) {
        rafId = window.requestAnimationFrame(() => void tick());
      }
    };
    rafId = window.requestAnimationFrame(() => void tick());
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraState, onFrame, onDecoded]);

  // Stop camera when the component receives a decoded result (paused) so
  // frames are not processed behind the report.
  useEffect(() => {
    if (paused && cameraState === 'active') {
      stop();
    }
  }, [paused, cameraState, stop]);

  useGSAP(
    () => {
      if (!sweepRef.current || cameraState !== 'active') return;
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
    { scope: overlayRef, dependencies: [cameraState] },
  );

  const handleStart = () => void start(activeDeviceId ?? undefined);
  const handleFlip = () => {
    const next = devices.find((d) => d.deviceId !== activeDeviceId);
    if (next) void start(next.deviceId);
  };

  return (
    <section aria-label="Live camera QR scanner" className="rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
      <div ref={overlayRef} className="relative overflow-hidden rounded-lg border border-[#1E3335] bg-black">
        <video
          ref={videoRef}
          className={cn('aspect-[4/3] w-full object-cover', cameraState !== 'active' && 'hidden')}
          playsInline
          muted
          aria-label="Camera preview"
        />
        {cameraState === 'active' && (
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

        {cameraState !== 'active' && (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 px-6 text-center">
            <VideoOff className="h-8 w-8 text-[#2B4A4D]" aria-hidden="true" />
            <p className="text-[12px] font-medium text-[#E6EBEB]">
              {cameraState === 'denied'
                ? 'Camera permission denied'
                : cameraState === 'unavailable' || cameraState === 'insecure-context'
                  ? 'Camera unavailable'
                  : cameraState === 'requesting-permission'
                    ? 'Waiting for camera permission…'
                    : 'Camera is off'}
            </p>
            <p className="max-w-xs text-[11px] leading-relaxed text-[#7D8587]">
              {errorMessage ??
                'Frames are decoded locally in your browser and never recorded or transmitted. Image selection works without a camera.'}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {cameraState !== 'active' ? (
          <button
            type="button"
            onClick={handleStart}
            disabled={cameraState === 'requesting-permission'}
            className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>
              {cameraState === 'requesting-permission' ? 'Starting…' : 'Start Camera'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => stop()}
            className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#482610] bg-[#2A180B] px-3 py-1.5 text-[11.5px] font-medium text-[#F97316] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            <span>Stop Camera</span>
          </button>
        )}

        {devices.length > 1 && (
          <button
            type="button"
            onClick={handleFlip}
            disabled={cameraState !== 'active'}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1.5 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          >
            <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Flip camera</span>
          </button>
        )}

        {torchSupported && cameraState === 'active' && (
          <button
            type="button"
            onClick={() => void toggleTorch()}
            aria-pressed={torchOn}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              torchOn
                ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                : 'border-[#1B2D30] bg-[#0B1517] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB]',
            )}
          >
            <Flashlight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Torch {torchOn ? 'on' : 'off'}</span>
          </button>
        )}

        <span className="ml-auto text-[10px] text-[#7D8587]">
          Video only · no microphone · local decode
        </span>
      </div>

      {cameraState === 'denied' && (
        <p className="mt-2 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11px] text-[#FDBA74]" role="alert">
          Permission was denied. You can allow camera access in your browser site settings, or
          continue with image selection below — no camera is required.
        </p>
      )}
      {cameraState === 'insecure-context' && (
        <p className="mt-2 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11px] text-[#FDBA74]" role="alert">
          Camera scanning needs a secure context (HTTPS or localhost). Image selection remains
          fully available.
        </p>
      )}
    </section>
  );
}
