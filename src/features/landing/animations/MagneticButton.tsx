'use client';

import { useRef, type ReactNode } from 'react';
import { useReducedMotion } from '@/features/landing/hooks/use-reduced-motion';
import { cn } from '@/lib/utils';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Subtle magnetic pointer container for desktop fine-pointer devices only.
 * Never shifts layout bounds or activates when prefers-reduced-motion is enabled.
 */
export function MagneticButton({ children, className, strength = 0.18 }: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    wrapperRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handlePointerLeave = () => {
    if (!wrapperRef.current) return;
    wrapperRef.current.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        'inline-flex transition-transform duration-200 ease-out will-change-transform',
        className,
      )}
    >
      {children}
    </div>
  );
}
