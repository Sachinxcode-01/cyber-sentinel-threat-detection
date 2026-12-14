import Link from 'next/link';
import { ArrowRight, Compass, Layers, ShieldCheck } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';

const PROJECT_PILLARS = [
  {
    title: 'Project Background & Social Relevance',
    body: 'Developed as a Computer-Based Project (CBP) to bridge the gap between complex enterprise SOC tools and everyday digital safety for citizens, students, families, and senior citizens.',
  },
  {
    title: 'Proposed Solution & Software Architecture',
    body: 'Combines a modular Next.js / TypeScript application with a pure-TypeScript deterministic heuristic engine, WHATWG + tldts URL inspection, consent-gated threat feeds, and optional Supabase user history.',
  },
  {
    title: 'Current Limitations',
    body: 'Primary rule sets target English, Hindi, and Hinglish scam patterns; email header checks rely on submitted text without live DNS verification; and APK checks analyze metadata rather than binary execution.',
  },
  {
    title: 'Future Development Scope',
    body: 'Expanding multilingual regional scam coverage, broader verified evaluation datasets, and deeper automated testing while preserving local-first privacy defaults.',
  },
] as const;

export function AboutProjectSection() {
  return (
    <section id="about-project" aria-labelledby="about-project-heading" className="py-16 md:py-22">
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="about-project-heading">
          <SectionHeading
            eyebrow="ABOUT THE PROJECT · COMPUTER-BASED PROJECT (CBP)"
            title="Technology with a purpose."
            description="CyberSentinel applies modern software engineering and explainable cybersecurity rules to online fraud awareness—built as an independent academic initiative."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PROJECT_PILLARS.map((item) => (
            <article key={item.title} className="cs-card p-5">
              <h3 className="text-[15px] font-medium text-[#FBFBFB]">{item.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#9A9E9F]">{item.body}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1B2D30] bg-[#081012] p-5">
          <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[#B8C4C5]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span>Repository: cyber-sentinel-threat-detection</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span>Public Cybersecurity Awareness Platform</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium">
            <a href="#methodology" className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Methodology</span>
            </a>
            <Link href="/privacy" className="text-[#E6EBEB] hover:text-[#37E5DB] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/contact" className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline">
              <span>Contact Desk</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
