import { Code2 } from 'lucide-react';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { TECHNOLOGY_STACK } from '@/features/landing/content/technology-stack';

export function TechnologyStackSection() {
  return (
    <section
      id="technology-stack"
      aria-labelledby="technology-stack-heading"
      className="scroll-mt-20 border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="technology-stack-heading">
          <SectionHeading
            eyebrow="VERIFIED ENGINEERING STACK"
            title="Engineered with modern, reliable technologies."
            description="Every module listed below reflects verified dependencies and architecture layers currently running inside the CyberSentinel repository."
          />
        </div>

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {TECHNOLOGY_STACK.map((group) => (
            <div key={group.id} data-stagger-item className="cs-card flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2 border-b border-[#142225] pb-2.5">
                <Code2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <h3 className="text-[13.5px] font-medium text-[#FBFBFB]">
                  {group.responsibility}
                </h3>
              </div>

              <ul className="space-y-3">
                {group.items.map((item) => (
                  <li key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium text-[#E6EBEB]">{item.name}</span>
                      {item.version && (
                        <span className="cs-mono-meta rounded border border-[#192B2E] bg-[#070E10] px-1.5 py-0.5 text-[10px] text-[#37E5DB]">
                          v{item.version}
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] leading-snug text-[#9A9E9F]">{item.role}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
