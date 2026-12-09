'use client';

import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { ScrollReveal } from '@/features/landing/animations/ScrollReveal';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import {
  PROBLEM_COMPARISON_EXAMPLES,
  PROBLEM_LANDSCAPE_POINTS,
} from '@/features/landing/content/landing-content';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';

export function ProblemSection() {
  return (
    <section id="problem" aria-labelledby="problem-heading" className="py-16 md:py-22">
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="problem-heading">
          <SectionHeading
            eyebrow="THE DIGITAL THREAT LANDSCAPE"
            title="Cyber threats are evolving. Awareness must evolve with them."
            description="Modern scams rely on impersonation, artificial urgency, and deceptive links rather than technical exploits alone. Non-technical users often lack clear, accessible tools to evaluate warning signs before acting."
          />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Verified Problem Areas & Official Public Advisories */}
          <ScrollReveal className="space-y-5 lg:col-span-5">
            <div className="cs-card p-5">
              <h3 className="text-[14px] font-medium text-[#FBFBFB]">
                Challenges everyday users face online
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-[13px] leading-relaxed text-[#B4BEBF]">
                {PROBLEM_LANDSCAPE_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#1B2D30] bg-[#081012] p-4 text-[12px] leading-relaxed text-[#9A9E9F]">
              <p className="cs-mono-meta text-[10.5px] font-medium uppercase tracking-wider text-[#37E5DB]">
                Verified Public Safety Context
              </p>
              <p className="mt-1.5">
                Public advisories from India&apos;s National Cyber Crime Reporting Portal (I4C / MHA)
                and CERT-In repeatedly warn citizens against authority impersonation (&ldquo;digital
                arrest&rdquo;), fraudulent KYC links, and remote-access app scams.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackLandingInteraction('official_resource_clicked', {
                      resource: 'cybercrime_gov_in',
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#37E5DB] hover:underline"
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href="https://www.cert-in.org.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackLandingInteraction('official_resource_clicked', {
                      resource: 'cert_in',
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#37E5DB] hover:underline"
                >
                  <span>CERT-In Advisories</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </ScrollReveal>

          {/* Right: Ordinary Interaction vs. Suspicious Warning Indicators */}
          <ScrollReveal delay={0.08} className="space-y-3.5 lg:col-span-7">
            {PROBLEM_COMPARISON_EXAMPLES.map((example) => (
              <article
                key={example.id}
                className="cs-card overflow-hidden p-4 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="cs-mono-meta rounded border border-[#1B3336] bg-[#0B191B] px-2 py-0.5 text-[10.5px] text-[#37E5DB]">
                    {example.channel}
                  </span>
                  <span className="text-[11px] text-[#8A9496]">Educational Pattern Comparison</span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-[#162C2B] bg-[#071314] p-3">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#37E5DB]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Ordinary Digital Interaction</span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#C5D0D1]">
                      {example.ordinaryCue}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#3E2420] bg-[#160D0C] p-3">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#F97316]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Suspicious Warning Indicators</span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#E7D8D6]">
                      {example.suspiciousCue}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11.5px] leading-relaxed text-[#9A9E9F]">
                  <strong className="font-medium text-[#DDE5E6]">Why it matters:</strong>{' '}
                  {example.whyItMatters}
                </p>
              </article>
            ))}
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
