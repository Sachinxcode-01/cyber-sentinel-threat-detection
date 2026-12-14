'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import gsap from 'gsap';
import { ASSISTANT_WINDOW_DEFAULTS } from '@/features/ai-assistant/config/assistant-layout.config';
import type {
  AssistantDockSide,
  Point2D,
  ViewportSize,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';
import {
  clampPositionToViewport,
  detectMagneticDockZone,
  snapPositionToNearestEdge,
} from '@/features/ai-assistant/utils/viewport-constraints';

interface UseDraggableOptions {
  targetRef: RefObject<HTMLElement | null>;
  position: Point2D;
  elementSize: WindowSize;
  viewport: ViewportSize;
  disabled?: boolean;
  reserveMobileBottom?: boolean;
  edgeSnapEnabled?: boolean;
  magneticDockEnabled?: boolean;
  reducedMotion?: boolean;
  onDragStateChange?: (dragging: boolean) => void;
  onMagneticZoneChange?: (zone: AssistantDockSide | null) => void;
  onMagneticDockCommit?: (side: AssistantDockSide) => void;
  onCommit: (nextPosition: Point2D) => void;
}

export function useDraggable({
  targetRef,
  position,
  elementSize,
  viewport,
  disabled = false,
  reserveMobileBottom = false,
  edgeSnapEnabled = false,
  magneticDockEnabled = false,
  reducedMotion = false,
  onDragStateChange,
  onMagneticZoneChange,
  onMagneticDockCommit,
  onCommit,
}: UseDraggableOptions) {
  const isPointerDownRef = useRef(false);
  const didDragRef = useRef(false);
  const startPointerRef = useRef<Point2D>({ x: 0, y: 0 });
  const startPosRef = useRef<Point2D>(position);
  const livePosRef = useRef<Point2D>(position);
  const activePointerIdRef = useRef<number | null>(null);

  const latestRef = useRef({
    elementSize,
    viewport,
    reserveMobileBottom,
    edgeSnapEnabled,
    magneticDockEnabled,
    reducedMotion,
    onDragStateChange,
    onMagneticZoneChange,
    onMagneticDockCommit,
    onCommit,
  });

  useEffect(() => {
    latestRef.current = {
      elementSize,
      viewport,
      reserveMobileBottom,
      edgeSnapEnabled,
      magneticDockEnabled,
      reducedMotion,
      onDragStateChange,
      onMagneticZoneChange,
      onMagneticDockCommit,
      onCommit,
    };
  });

  useEffect(() => {
    if (!isPointerDownRef.current) {
      livePosRef.current = position;
      if (targetRef.current) {
        targetRef.current.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      }
    }
  }, [position, targetRef]);

  const applyTransform = useCallback(
    (pos: Point2D) => {
      livePosRef.current = pos;
      if (targetRef.current) {
        targetRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      }
    },
    [targetRef],
  );

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          '[data-no-drag="true"], button[data-no-drag], input, textarea, select, option, a',
        )
      ) {
        return;
      }

      isPointerDownRef.current = true;
      didDragRef.current = false;
      activePointerIdRef.current = e.pointerId;
      startPointerRef.current = { x: e.clientX, y: e.clientY };
      startPosRef.current = livePosRef.current;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic test events may not support pointer capture.
      }
    },
    [disabled],
  );

  useEffect(() => {
    const handlePointerMove = (e: globalThis.PointerEvent) => {
      if (!isPointerDownRef.current) return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;

      const cfg = latestRef.current;
      const dx = e.clientX - startPointerRef.current.x;
      const dy = e.clientY - startPointerRef.current.y;

      if (!didDragRef.current) {
        if (Math.hypot(dx, dy) < ASSISTANT_WINDOW_DEFAULTS.dragThresholdPx) {
          return;
        }
        didDragRef.current = true;
        cfg.onDragStateChange?.(true);
      }

      const rawNext = {
        x: startPosRef.current.x + dx,
        y: startPosRef.current.y + dy,
      };
      const clamped = clampPositionToViewport(rawNext, cfg.elementSize, cfg.viewport, {
        reserveMobileBottom: cfg.reserveMobileBottom,
      });

      applyTransform(clamped);

      if (cfg.magneticDockEnabled && cfg.onMagneticZoneChange) {
        cfg.onMagneticZoneChange(detectMagneticDockZone(clamped, cfg.elementSize, cfg.viewport));
      }
    };

    const finishDrag = (e: globalThis.PointerEvent) => {
      if (!isPointerDownRef.current) return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;

      const cfg = latestRef.current;
      const wasDragged = didDragRef.current;
      isPointerDownRef.current = false;
      activePointerIdRef.current = null;

      if (!wasDragged) {
        cfg.onDragStateChange?.(false);
        return;
      }

      const finalRaw = livePosRef.current;
      cfg.onDragStateChange?.(false);

      if (cfg.magneticDockEnabled && cfg.onMagneticDockCommit) {
        const dockZone = detectMagneticDockZone(finalRaw, cfg.elementSize, cfg.viewport);
        cfg.onMagneticZoneChange?.(null);
        const movedHorizontally = Math.abs(finalRaw.x - startPosRef.current.x) > 12;
        if (dockZone && movedHorizontally) {
          cfg.onMagneticDockCommit(dockZone);
          return;
        }
      }

      let targetPos = finalRaw;
      if (cfg.edgeSnapEnabled) {
        const snapped = snapPositionToNearestEdge(finalRaw, cfg.elementSize, cfg.viewport);
        targetPos = snapped.position;
      }

      if (
        !cfg.reducedMotion &&
        targetRef.current &&
        (targetPos.x !== finalRaw.x || targetPos.y !== finalRaw.y)
      ) {
        gsap.to(livePosRef.current, {
          x: targetPos.x,
          y: targetPos.y,
          duration: 0.22,
          ease: 'power3.out',
          onUpdate: () => {
            if (targetRef.current) {
              targetRef.current.style.transform = `translate3d(${Math.round(livePosRef.current.x)}px, ${Math.round(livePosRef.current.y)}px, 0)`;
            }
          },
          onComplete: () => {
            cfg.onCommit(targetPos);
          },
        });
      } else {
        applyTransform(targetPos);
        cfg.onCommit(targetPos);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [applyTransform, targetRef]);

  const consumeDidDrag = useCallback(() => {
    const val = didDragRef.current;
    didDragRef.current = false;
    return val;
  }, []);

  const handleDragKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      const cfg = latestRef.current;
      const step = e.shiftKey ? 32 : 12;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      const next = clampPositionToViewport(
        { x: livePosRef.current.x + dx, y: livePosRef.current.y + dy },
        cfg.elementSize,
        cfg.viewport,
        { reserveMobileBottom: cfg.reserveMobileBottom },
      );
      applyTransform(next);
      cfg.onCommit(next);
    },
    [applyTransform, disabled],
  );

  return {
    handlePointerDown,
    handleDragKeyDown,
    consumeDidDrag,
  };
}
