import {
  BookOpen,
  Eye,
  GraduationCap,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Zap,
} from 'lucide-react';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { ADVANTAGES_LIST } from '@/features/landing/content/advantages';
import type { AdvantageItem } from '@/features/landing/types';

const ICON_MAP: Record<AdvantageItem['iconKey'], typeof Lock> = {
  lock: Lock,
  eye: Eye,
  layers: Layers,
  book: BookOpen,
  zap: Zap,
  scale: Scale,
  shield: ShieldCheck,
  'user-check': UserCheck,
  smartphone: Smartphone,
  graduation: GraduationCap,
};

export function AdvantagesSection() {
  return (
    <section id="advantages" aria-labelledby="advantages-heading" className="py-16 md:py-22">
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="advantages-heading">
          <SectionHeading
            eyebrow="DESIGN ADVANTAGES"
            title="Built to make digital security more accessible."
            description="CyberSentinel balances technical transparency with everyday usability—giving non-specialists clear warning explanations without sacrificing privacy."
          />
        </div>

        {/* Alternating Two-Column Editorial Rows (distinct from Bento Grid) */}
        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2"
        >
          {ADVANTAGES_LIST.map((item, idx) => {
            const Icon = ICON_MAP[item.iconKey];
            return (
              <div
                key={item.id}
                data-stagger-item
                className="flex items-start gap-4 border-b border-[#142225] py-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1B3336] bg-[#091618] text-[#37E5DB]">
                  <Icon className="h-4.5 w-4.5" strokeWidth={1.7} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[15px] font-medium text-[#FBFBFB]">
                      <span className="cs-mono-meta mr-2 text-[11px] text-[#19C0BA]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {item.title}
                    </h3>
                    <span className="cs-mono-meta rounded border border-[#1A2D30] bg-[#081214] px-2 py-0.5 text-[10px] text-[#9A9E9F]">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#9A9E9F]">
                    {item.summary}
                  </p>
                </div>
              </div>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
