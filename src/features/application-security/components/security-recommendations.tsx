'use client';

import Link from 'next/link';
import { PhoneCall, ShieldCheck } from 'lucide-react';
import type { SafetyRecommendation } from '@/core/detection/types';

export function SecurityRecommendations({
  recommendations,
}: {
  recommendations: SafetyRecommendation[];
}) {
  return (
    <section aria-label="Application safety recommendations" className="cs-card space-y-2.5 p-3.5">
      <div className="flex items-center gap-1.5">
        <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">Safety Recommendations</h3>
      </div>

      <ul className="space-y-2 text-[11.5px]">
        {recommendations.slice(0, 5).map((rec) => (
          <li
            key={rec.id}
            className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-[#FBFBFB]">{rec.title}</p>
              <span className="cs-mono-meta shrink-0 rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[9.5px] uppercase text-[#37E5DB]">
                {rec.priority}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#9A9E9F]">{rec.description}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142325] pt-2 text-[11px]">
        <Link href="/awareness" className="text-[#37E5DB] hover:underline">
          Awareness Guides →
        </Link>
        <Link
          href="/emergency?situation=suspicious-app-installed"
          className="inline-flex items-center gap-1 text-[#FCA5A5] hover:underline"
        >
          <PhoneCall className="h-3 w-3" aria-hidden="true" />
          <span>Already installed? Emergency Help</span>
        </Link>
      </div>
    </section>
  );
}
