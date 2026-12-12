import Link from 'next/link';
import { ArrowRight, BookOpenCheck } from 'lucide-react';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { AWARENESS_ARTICLES } from '@/features/landing/content/official-resources';

export function AwarenessSection() {
  return (
    <section
      id="awareness"
      aria-labelledby="awareness-heading"
      className="scroll-mt-20 border-y border-[#111E20] bg-[#04090B]/45 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="awareness-heading">
          <SectionHeading
            eyebrow="CYBERSECURITY AWARENESS"
            title="Better decisions begin with better awareness."
            description="Practical defensive guides covering suspicious messages, sender verification, OTP hygiene, deceptive links, app safety, financial pressure, digital arrest coercion, and official reporting."
            action={
              <Link
                href="/awareness"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0B1517] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:border-[#19C0BA]"
              >
                <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Awareness Centre</span>
              </Link>
            }
          />
        </div>

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {AWARENESS_ARTICLES.map((article) => (
            <article
              key={article.id}
              data-stagger-item
              className="cs-card flex flex-col justify-between gap-4 p-4 transition-colors hover:border-[#1E3B3E]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B191B] px-2 py-0.5 text-[#37E5DB]">
                    {article.category}
                  </span>
                  <span className="text-[#8A9496]">Reviewed {article.reviewedDate}</span>
                </div>

                <h3 className="text-[14.5px] font-medium text-[#FBFBFB]">{article.title}</h3>
                <p className="text-[12px] leading-relaxed text-[#9A9E9F]">{article.summary}</p>

                <ul className="space-y-1.5 border-t border-[#142225] pt-2.5 text-[11.5px] text-[#C5D0D1]">
                  {article.keyTakeaways.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#19C0BA]" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#142225] pt-2.5">
                <Link
                  href={article.href}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#37E5DB] hover:underline"
                >
                  <span>{article.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
