import { LayoutGrid, PhoneCall, ScanSearch } from 'lucide-react';
import { ScrollReveal } from '@/features/landing/animations/ScrollReveal';
import { LandingCTA } from '@/features/landing/components/LandingCTA';

export function FinalCTASection() {
  return (
    <section
      id="final-cta"
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden border-t border-[#142225] bg-[#020607]/62 py-16 md:py-24"
    >
      {/* Restrained technical grid & turquoise glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_50%_50%,rgba(25,192,186,0.14)_0%,rgba(2,6,7,0)_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#182A2D_1px,transparent_1px),linear-gradient(to_bottom,#182A2D_1px,transparent_1px)] bg-size-[44px_44px]"
      />

      <ScrollReveal className="relative z-10 mx-auto max-w-3xl px-4 text-center md:px-8">
        <p className="cs-mono-meta text-[11px] font-medium uppercase tracking-[0.14em] text-[#19C0BA]">
          DETECT · DEFEND · EMPOWER
        </p>
        <h2
          id="final-cta-heading"
          className="mt-3 text-[clamp(1.85rem,3.6vw,2.85rem)] font-medium leading-[1.12] tracking-[-0.028em] text-[#FBFBFB]"
        >
          Think before you click.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#B4BEBF]">
          A few moments of verification can help you make a more informed security decision.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <LandingCTA
            href="/scan"
            label="Start Threat Assessment"
            variant="primary"
            event="hero_scan_clicked"
            eventMeta={{ source: 'final_cta' }}
            icon={<ScanSearch className="h-4 w-4" aria-hidden="true" />}
            className="px-5 py-2.5 text-[13.5px]"
          />
          <LandingCTA
            href="/dashboard"
            label="Explore Cybersecurity Dashboard"
            variant="secondary"
            event="dashboard_clicked"
            eventMeta={{ source: 'final_cta' }}
            icon={<LayoutGrid className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />}
            className="px-5 py-2.5 text-[13.5px]"
          />
          <LandingCTA
            href="/emergency"
            label="Get Emergency Help"
            variant="danger"
            event="emergency_help_clicked"
            eventMeta={{ source: 'final_cta' }}
            icon={<PhoneCall className="h-4 w-4" aria-hidden="true" />}
            className="px-4 py-2.5 text-[13px]"
          />
        </div>
      </ScrollReveal>
    </section>
  );
}
