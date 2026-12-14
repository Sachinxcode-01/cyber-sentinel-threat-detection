'use client';

import { useEffect, useState } from 'react';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import type { ViewportSize } from '@/features/ai-assistant/types/assistant-window.types';

function readViewport(): ViewportSize {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaReduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const attrReduce = document.documentElement.getAttribute('data-reduced-motion') === 'true';
  return mediaReduce || attrReduce;
}

export function useViewportBounds() {
  const [viewport, setViewport] = useState<ViewportSize>(() => readViewport());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => readReducedMotion());
  const [keyboardInset, setKeyboardInset] = useState(0);

  const hydrate = useAssistantLayoutStore((s) => s.hydrate);
  const reclampToViewport = useAssistantLayoutStore((s) => s.reclampToViewport);

  useEffect(() => {
    const initialVp = readViewport();
    hydrate(initialVp);

    const handleResize = () => {
      const nextVp = readViewport();
      setViewport(nextVp);
      reclampToViewport(nextVp);
    };

    const rafId = window.requestAnimationFrame(() => {
      setViewport(readViewport());
      setReducedMotion(readReducedMotion());
    });

    window.addEventListener('resize', handleResize, { passive: true });

    const vv = window.visualViewport;
    const handleVisualViewport = () => {
      if (!vv) return;
      const diff = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardInset(diff > 40 ? diff : 0);
    };
    vv?.addEventListener('resize', handleVisualViewport);
    vv?.addEventListener('scroll', handleVisualViewport);

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const updateMotion = () => setReducedMotion(readReducedMotion());
    mq?.addEventListener?.('change', updateMotion);

    const observer = new MutationObserver(updateMotion);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduced-motion'],
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      vv?.removeEventListener('resize', handleVisualViewport);
      vv?.removeEventListener('scroll', handleVisualViewport);
      mq?.removeEventListener?.('change', updateMotion);
      observer.disconnect();
    };
  }, [hydrate, reclampToViewport]);

  return {
    viewport,
    isMobile: viewport.width < 768,
    isTablet: viewport.width >= 768 && viewport.width < 1024,
    isDesktop: viewport.width >= 1024,
    reducedMotion,
    keyboardInset,
  };
}
