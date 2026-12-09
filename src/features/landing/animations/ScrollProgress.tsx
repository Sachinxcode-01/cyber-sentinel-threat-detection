'use client';

import { useScrollProgress } from '@/features/landing/hooks/use-scroll-progress';

interface ScrollProgressProps {
  sectionIds: readonly string[];
}

export function ScrollProgress({ sectionIds }: ScrollProgressProps) {
  const { progress } = useScrollProgress(sectionIds);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"
    >
      <div
        className="h-full origin-left bg-linear-to-r from-[#19C0BA] via-[#37E5DB] to-[#19C0BA] transition-transform duration-150 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
