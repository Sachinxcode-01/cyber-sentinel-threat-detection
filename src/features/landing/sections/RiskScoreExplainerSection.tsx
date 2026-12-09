import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { InteractiveRiskGauge } from '@/features/landing/visualizations/InteractiveRiskGauge';

export function RiskScoreExplainerSection() {
  return (
    <section
      id="risk-explainer"
      aria-labelledby="risk-explainer-heading"
      className="border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="risk-explainer-heading">
          <SectionHeading
            eyebrow="SCORING METHODOLOGY"
            title="Understand what your risk score actually means."
            description="Every assessment maps deduplicated heuristic indicators onto a centralized 0–100 scale. Explore each band below to see how CyberSentinel classifies warning strength and where automated checks have limits."
          />
        </div>

        <InteractiveRiskGauge />
      </div>
    </section>
  );
}
