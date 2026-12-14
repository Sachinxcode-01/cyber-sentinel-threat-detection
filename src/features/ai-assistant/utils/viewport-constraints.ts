import { ASSISTANT_WINDOW_DEFAULTS } from '@/features/ai-assistant/config/assistant-layout.config';
import type {
  AssistantDockSide,
  Point2D,
  ResizeDirection,
  ViewportSize,
  WindowSize,
} from '@/features/ai-assistant/types/assistant-window.types';

export function getResponsiveViewportPadding(viewport: ViewportSize): number {
  return viewport.width < 640 ? 10 : ASSISTANT_WINDOW_DEFAULTS.viewportPadding;
}

export function getBottomReservedSpace(viewport: ViewportSize): number {
  return viewport.width < 768
    ? ASSISTANT_WINDOW_DEFAULTS.mobileBottomReserved
    : ASSISTANT_WINDOW_DEFAULTS.viewportPadding;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function clampWindowSize(size: WindowSize, viewport: ViewportSize): WindowSize {
  const padding = getResponsiveViewportPadding(viewport);
  const maxAllowedWidth = Math.max(
    ASSISTANT_WINDOW_DEFAULTS.minSize.width,
    Math.min(ASSISTANT_WINDOW_DEFAULTS.maxDesktopWidth, viewport.width - padding * 2),
  );
  const maxAllowedHeight = Math.max(
    ASSISTANT_WINDOW_DEFAULTS.minSize.height,
    Math.min(ASSISTANT_WINDOW_DEFAULTS.maxDesktopHeight, viewport.height - padding * 2),
  );

  const minW = Math.min(ASSISTANT_WINDOW_DEFAULTS.minSize.width, maxAllowedWidth);
  const minH = Math.min(ASSISTANT_WINDOW_DEFAULTS.minSize.height, maxAllowedHeight);

  return {
    width: Math.round(clampNumber(size.width, minW, maxAllowedWidth)),
    height: Math.round(clampNumber(size.height, minH, maxAllowedHeight)),
  };
}

export function clampPositionToViewport(
  position: Point2D,
  elementSize: WindowSize,
  viewport: ViewportSize,
  options?: { reserveMobileBottom?: boolean },
): Point2D {
  const padding = getResponsiveViewportPadding(viewport);
  const bottomReserve = options?.reserveMobileBottom
    ? getBottomReservedSpace(viewport)
    : padding;

  const maxX = Math.max(padding, viewport.width - elementSize.width - padding);
  const maxY = Math.max(padding, viewport.height - elementSize.height - bottomReserve);

  return {
    x: Math.round(clampNumber(position.x, padding, maxX)),
    y: Math.round(clampNumber(position.y, padding, maxY)),
  };
}

export function getDefaultLauncherPosition(viewport: ViewportSize): Point2D {
  const padding = getResponsiveViewportPadding(viewport);
  const bottomReserve = getBottomReservedSpace(viewport);
  const size = ASSISTANT_WINDOW_DEFAULTS.launcherSize;
  // Offset slightly above cookie banner area when desktop viewport is tall enough
  const desktopBottomOffset = viewport.width >= 768 ? 28 : bottomReserve;
  return clampPositionToViewport(
    {
      x: viewport.width - size - padding,
      y: viewport.height - size - desktopBottomOffset,
    },
    { width: size, height: size },
    viewport,
    { reserveMobileBottom: true },
  );
}

export function getDefaultWindowPosition(size: WindowSize, viewport: ViewportSize): Point2D {
  const padding = getResponsiveViewportPadding(viewport);
  // Keep default floating window clear of the magnetic dock edge threshold
  const rightMargin = Math.max(padding, ASSISTANT_WINDOW_DEFAULTS.magneticDockThreshold + 16);
  return clampPositionToViewport(
    {
      x: viewport.width - size.width - rightMargin,
      y: viewport.height - size.height - padding - 12,
    },
    size,
    viewport,
  );
}

export function snapPositionToNearestEdge(
  position: Point2D,
  elementSize: WindowSize,
  viewport: ViewportSize,
  threshold = ASSISTANT_WINDOW_DEFAULTS.edgeSnapThreshold,
): { position: Point2D; snappedEdge: AssistantDockSide | null } {
  const padding = getResponsiveViewportPadding(viewport);
  const rightEdgeX = viewport.width - elementSize.width - padding;

  if (position.x <= padding + threshold) {
    return {
      position: clampPositionToViewport({ x: padding, y: position.y }, elementSize, viewport),
      snappedEdge: 'left',
    };
  }

  if (position.x >= rightEdgeX - threshold) {
    return {
      position: clampPositionToViewport({ x: rightEdgeX, y: position.y }, elementSize, viewport),
      snappedEdge: 'right',
    };
  }

  return { position, snappedEdge: null };
}

export function detectMagneticDockZone(
  position: Point2D,
  elementSize: WindowSize,
  viewport: ViewportSize,
  threshold = ASSISTANT_WINDOW_DEFAULTS.magneticDockThreshold,
): AssistantDockSide | null {
  const padding = getResponsiveViewportPadding(viewport);
  const edgeSnapBand = Math.min(threshold, 20);
  if (position.x <= padding + edgeSnapBand) {
    return 'left';
  }
  if (position.x + elementSize.width >= viewport.width - padding - edgeSnapBand) {
    return 'right';
  }
  return null;
}

export function computeResizedRect(params: {
  direction: ResizeDirection;
  startRect: { x: number; y: number; width: number; height: number };
  deltaX: number;
  deltaY: number;
  viewport: ViewportSize;
}): { position: Point2D; size: WindowSize } {
  const { direction, startRect, deltaX, deltaY, viewport } = params;
  const padding = getResponsiveViewportPadding(viewport);
  const minW = Math.min(ASSISTANT_WINDOW_DEFAULTS.minSize.width, viewport.width - padding * 2);
  const minH = Math.min(ASSISTANT_WINDOW_DEFAULTS.minSize.height, viewport.height - padding * 2);
  const maxW = Math.min(ASSISTANT_WINDOW_DEFAULTS.maxDesktopWidth, viewport.width - padding * 2);
  const maxH = Math.min(ASSISTANT_WINDOW_DEFAULTS.maxDesktopHeight, viewport.height - padding * 2);

  let left = startRect.x;
  let top = startRect.y;
  let right = startRect.x + startRect.width;
  let bottom = startRect.y + startRect.height;

  if (direction.includes('e')) {
    right = clampNumber(right + deltaX, left + minW, Math.min(left + maxW, viewport.width - padding));
  }
  if (direction.includes('s')) {
    bottom = clampNumber(
      bottom + deltaY,
      top + minH,
      Math.min(top + maxH, viewport.height - padding),
    );
  }
  if (direction.includes('w')) {
    const minLeft = Math.max(padding, right - maxW);
    const maxLeft = right - minW;
    left = clampNumber(left + deltaX, minLeft, maxLeft);
  }
  if (direction.includes('n')) {
    const minTop = Math.max(padding, bottom - maxH);
    const maxTop = bottom - minH;
    top = clampNumber(top + deltaY, minTop, maxTop);
  }

  const size = clampWindowSize({ width: right - left, height: bottom - top }, viewport);
  const position = clampPositionToViewport({ x: left, y: top }, size, viewport);
  return { position, size };
}
