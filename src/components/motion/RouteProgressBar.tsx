'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Top-edge glowing transition bar shown briefly on route changes
 * paired with a subtle scroll-progress hairline on long pages.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(maxScroll > 24 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5">
      {/* Route-change sweep */}
      <div
        key={pathname}
        className="cs-route-progress-bar absolute inset-0 bg-linear-to-r from-[#19C0BA] via-[#84FFF8] to-[#19C0BA] shadow-[0_0_8px_rgba(55,229,219,0.55)]"
      />
      {/* Passive scroll-depth hairline */}
      {scrollProgress > 0 && (
        <div
          className="absolute inset-0 origin-left bg-linear-to-r from-[#19C0BA]/80 via-[#37E5DB] to-[#19C0BA]/80 transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      )}
    </div>
  );
}
