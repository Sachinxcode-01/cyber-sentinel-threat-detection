'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { MagneticButton } from '@/features/landing/animations/MagneticButton';
import {
  trackLandingInteraction,
  type LandingAnalyticsEvent,
} from '@/features/landing/services/landing-analytics.service';
import { cn } from '@/lib/utils';

interface LandingCTAProps {
  href: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: ReactNode;
  event?: LandingAnalyticsEvent;
  eventMeta?: Record<string, string | number | boolean>;
  className?: string;
}

export function LandingCTA({
  href,
  label,
  variant = 'primary',
  icon,
  event,
  eventMeta,
  className,
}: LandingCTAProps) {
  const variantClasses =
    variant === 'primary'
      ? 'bg-[#19C0BA] text-[#020607] border border-[#2CE0D6]/50 hover:bg-[#37E5DB] shadow-[0_8px_24px_rgba(25,192,186,0.2)] focus-visible:ring-[#37E5DB]'
      : variant === 'danger'
        ? 'border border-[#4A1C20] bg-[#1A0D10] text-[#FCA5A5] hover:bg-[#291318] focus-visible:ring-[#EF4444]'
        : 'border border-[#1E3B3E] bg-[#0B1517] text-[#E6EBEB] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:ring-[#19C0BA]';

  return (
    <MagneticButton>
      <Link
        href={href}
        onClick={() => {
          if (event) {
            trackLandingInteraction(event, eventMeta);
          }
        }}
        className={cn(
          'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
          variantClasses,
          className,
        )}
      >
        {icon}
        <span>{label}</span>
      </Link>
    </MagneticButton>
  );
}
