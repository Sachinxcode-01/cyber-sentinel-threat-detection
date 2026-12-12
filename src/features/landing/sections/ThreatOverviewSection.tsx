'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { THREAT_OVERVIEW_STRIP } from '@/features/landing/content/landing-content';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';

export function ThreatOverviewSection() {
  return (
    <section
      id="threat-overview"
      aria-label="Supported threat categories"
      className="border-b border-[#111E20] bg-[#04090B]/74 py-8"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="cs-mono-meta text-[11px] font-medium uppercase tracking-[0.14em] text-[#19C0BA]">
            Supported Assessment Coverage · 8 Threat Domains
          </p>
          <Link
            href="/scan"
            className="text-[11.5px] font-medium text-[#9A9E9F] transition-colors hover:text-[#37E5DB]"
          >
            Open Unified Scanner &rarr;
          </Link>
        </div>

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {THREAT_OVERVIEW_STRIP.map((item) => (
            <Link
              key={item.id}
              data-stagger-item
              href={item.href}
              onClick={() =>
                trackLandingInteraction('feature_opened', { feature: item.id, source: 'threat_strip' })
              }
              className="group flex flex-col justify-between rounded-lg border border-[#172629] bg-[#091012] p-3.5 transition-colors hover:border-[#19C0BA]/70 hover:bg-[#0C1719] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13px] font-medium text-[#FBFBFB] group-hover:text-[#37E5DB]">
                  {item.title}
                </h2>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[#6F7B7D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#37E5DB]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#B4C1C3]">
                {item.shortDesc}
              </p>
            </Link>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
