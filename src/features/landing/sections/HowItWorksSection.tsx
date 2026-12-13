import { ScrollReveal } from '@/features/landing/animations/ScrollReveal';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { ThreatDetectionPipeline } from '@/features/landing/visualizations/ThreatDetectionPipeline';

const HUMAN_STEPS = [
  { num: '01', title: 'Submit', desc: 'Paste suspicious text, email headers, or a website URL.' },
  {
    num: '02',
    title: 'Understand',
    desc: 'Classify the input channel and extract security indicators.',
  },
  {
    num: '03',
    title: 'Analyse',
    desc: 'Inspect contextual rules, URL structure, and impersonation cues.',
  },
  { num: '04', title: 'Assess', desc: 'Deduplicate signal groups and compute a 0–100 risk score.' },
  { num: '05', title: 'Explain', desc: 'Display matched findings and plain-English reasoning.' },
  {
    num: '06',
    title: 'Act',
    desc: 'Follow prioritized safety steps and official reporting links.',
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="how-it-works-heading">
          <SectionHeading
            eyebrow="PROCESSING WORKFLOW"
            title="From suspicious content to actionable intelligence."
            description="Every submission moves through a deterministic 10-stage pipeline designed to prevent double-counting, preserve privacy, and explain why an indicator was flagged."
          />
        </div>

        {/* 6 Human-Readable Summary Steps */}
        <StaggerGroup
          stagger={0.07}
          className="mb-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          {HUMAN_STEPS.map((step) => (
            <div
              key={step.num}
              data-stagger-item
              className="cs-step-card rounded-lg border border-[#172629] bg-[#081012] p-3"
            >
              <span className="cs-step-num cs-mono-meta text-[10.5px] font-medium text-[#19C0BA]">
                Step {step.num}
              </span>
              <h3 className="mt-1 text-[13.5px] font-medium text-[#FBFBFB]">{step.title}</h3>
              <p className="mt-1 text-[11.5px] leading-snug text-[#9A9E9F]">{step.desc}</p>
            </div>
          ))}
        </StaggerGroup>

        {/* Interactive 10-Stage Pipeline */}
        <ScrollReveal>
          <ThreatDetectionPipeline />
        </ScrollReveal>
      </div>
    </section>
  );
}
