'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type {
  Point2D,
  ResizeDirection,
  ViewportSize,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';
import { computeResizedRect } from '@/features/ai-assistant/utils/viewport-constraints';

interface UseResizableOptions {
  targetRef: RefObject<HTMLElement | null>;
  position: Point2D;
  size: WindowSize;
  viewport: ViewportSize;
  disabled?: boolean;
  onResizeStateChange?: (resizing: boolean) => void;
  onCommit: (nextPos: Point2D, nextSize: WindowSize) => void;
}

export function useResizable({
  targetRef,
  position,
  size,
  viewport,
  disabled = false,
  onResizeStateChange,
  onCommit,
}: UseResizableOptions) {
  const activeDirRef = useRef<ResizeDirection | null>(null);
  const startPointerRef = useRef<Point2D>({ x: 0, y: 0 });
  const startRectRef = useRef({
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
  });
  const liveRectRef = useRef({
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
  });

  const latestRef = useRef({
    position,
    size,
    viewport,
    onResizeStateChange,
    onCommit,
  });

  useEffect(() => {
    latestRef.current = {
      position,
      size,
      viewport,
      onResizeStateChange,
      onCommit,
    };
  });

  useEffect(() => {
    if (!activeDirRef.current) {
      liveRectRef.current = {
        x: position.x,
        y: position.y,
        width: size.width,
        height: size.height,
      };
      if (targetRef.current) {
        targetRef.current.style.width = `${size.width}px`;
        targetRef.current.style.height = `${size.height}px`;
        targetRef.current.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      }
    }
  }, [position, size, targetRef]);

  const startResize = useCallback(
    (direction: ResizeDirection) => (e: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();

      const cfg = latestRef.current;
      activeDirRef.current = direction;
      startPointerRef.current = { x: e.clientX, y: e.clientY };
      startRectRef.current = {
        x: cfg.position.x,
        y: cfg.position.y,
        width: cfg.size.width,
        height: cfg.size.height,
      };
      liveRectRef.current = { ...startRectRef.current };
      cfg.onResizeStateChange?.(true);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore in synthetic test environments.
      }
    },
    [disabled],
  );

  useEffect(() => {
    const handlePointerMove = (e: globalThis.PointerEvent) => {
      const dir = activeDirRef.current;
      if (!dir) return;

      const cfg = latestRef.current;
      const deltaX = e.clientX - startPointerRef.current.x;
      const deltaY = e.clientY - startPointerRef.current.y;
      const computed = computeResizedRect({
        direction: dir,
        startRect: startRectRef.current,
        deltaX,
        deltaY,
        viewport: cfg.viewport,
      });

      liveRectRef.current = {
        x: computed.position.x,
        y: computed.position.y,
        width: computed.size.width,
        height: computed.size.height,
      };

      if (targetRef.current) {
        targetRef.current.style.width = `${computed.size.width}px`;
        targetRef.current.style.height = `${computed.size.height}px`;
        targetRef.current.style.transform = `translate3d(${computed.position.x}px, ${computed.position.y}px, 0)`;
      }
    };

    const finishResize = () => {
      if (!activeDirRef.current) return;
      const cfg = latestRef.current;
      activeDirRef.current = null;
      cfg.onResizeStateChange?.(false);
      cfg.onCommit(
        { x: liveRectRef.current.x, y: liveRectRef.current.y },
        { width: liveRectRef.current.width, height: liveRectRef.current.height },
      );
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', finishResize);
    window.addEventListener('pointercancel', finishResize);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishResize);
      window.removeEventListener('pointercancel', finishResize);
    };
  }, [targetRef]);

  const handleResizeKeyDown = useCallback(
    (direction: ResizeDirection) => (e: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      const step = e.shiftKey ? 32 : 16;
      let deltaX = 0;
      let deltaY = 0;

      if (e.key === 'ArrowRight') deltaX = step;
      else if (e.key === 'ArrowLeft') deltaX = -step;
      else if (e.key === 'ArrowDown') deltaY = step;
      else if (e.key === 'ArrowUp') deltaY = -step;
      else return;

      e.preventDefault();
      const cfg = latestRef.current;
      const computed = computeResizedRect({
        direction,
        startRect: {
          x: cfg.position.x,
          y: cfg.position.y,
          width: cfg.size.width,
          height: cfg.size.height,
        },
        deltaX,
        deltaY,
        viewport: cfg.viewport,
      });
      cfg.onCommit(computed.position, computed.size);
    },
    [disabled],
  );

  return {
    startResize,
    handleResizeKeyDown,
  };
}
