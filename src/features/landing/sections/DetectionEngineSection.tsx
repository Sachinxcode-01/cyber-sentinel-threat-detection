import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { SecurityArchitectureDiagram } from '@/features/landing/visualizations/SecurityArchitectureDiagram';

export function DetectionEngineSection() {
  return (
    <section
      id="detection-engine"
      aria-labelledby="detection-engine-heading"
      className="border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="detection-engine-heading">
          <SectionHeading
            eyebrow="SYSTEM ARCHITECTURE"
            title="Intelligence built on evidence, not guesswork."
            description="CyberSentinel's core detection pipeline uses deterministic rules, contextual heuristics, and structural URL/email inspection—clearly separated from optional external reputation lookups and optional consent-gated AI guidance."
          />
        </div>

        <SecurityArchitectureDiagram />
      </div>
    </section>
  );
}
