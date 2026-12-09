'use client';

import { useEffect, useState } from 'react';

export function getReducedMotionPreference(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const htmlReduced =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-reduced-motion') === 'true';
  return mediaReduced || htmlReduced;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => getReducedMotionPreference());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(getReducedMotionPreference());

    sync();
    mediaQuery.addEventListener('change', sync);

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduced-motion'],
    });

    return () => {
      mediaQuery.removeEventListener('change', sync);
      observer.disconnect();
    };
  }, []);

  return reduced;
}
