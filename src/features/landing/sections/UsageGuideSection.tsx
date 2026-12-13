'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, History, Lock, ScanSearch, ShieldAlert } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { USAGE_GUIDE_STEPS } from '@/features/landing/content/landing-content';
import type { UsageStep } from '@/features/landing/types';
import { cn } from '@/lib/utils';

function StepPreviewCard({ step }: { step: UsageStep }) {
  return (
    <div className="cs-card overflow-hidden p-5">
      <div className="flex items-center justify-between border-b border-[#142225] pb-3">
        <span className="cs-mono-meta text-[11px] font-medium text-[#37E5DB]">
          {step.stepNumber} · Workspace Preview
        </span>
        <span className="rounded border border-[#1B3336] bg-[#0B191B] px-2 py-0.5 text-[10px] text-[#9A9E9F]">
          {step.routeHref}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {step.previewType === 'open' && (
          <div className="rounded-lg border border-[#17282A] bg-[#060C0E] p-4">
            <p className="text-[12px] font-medium text-[#FBFBFB]">Public Guest Access Active</p>
            <p className="mt-1 text-[11.5px] text-[#9A9E9F]">
              Works directly in desktop, tablet, and mobile browsers with zero mandatory sign-up.
            </p>
            <div className="mt-3 flex gap-2">
              <span className="rounded bg-[#132728] px-2 py-1 text-[10.5px] text-[#37E5DB]">
                /dashboard
              </span>
              <span className="rounded bg-[#0D1618] px-2 py-1 text-[10.5px] text-[#B4BEBF]">
                /scan
              </span>
            </div>
          </div>
        )}

        {step.previewType === 'select' && (
          <div className="grid grid-cols-2 gap-2">
            {['Unified', 'Phishing', 'URL Anatomy', 'Email', 'SMS', 'Digital Arrest'].map((w) => (
              <div
                key={w}
                className="flex items-center gap-1.5 rounded-md border border-[#18292C] bg-[#060D0F] px-2.5 py-2 text-[11.5px] text-[#D8E0E0]"
              >
                <ScanSearch className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {step.previewType === 'submit' && (
          <div className="rounded-lg border border-[#17282A] bg-[#060C0E] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[11px] text-[#37E5DB]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Automatic Redaction &amp; Defanging</span>
            </div>
            <p className="cs-mono-meta rounded border border-[#162325] bg-[#0A1113] p-2.5 text-[11px] text-[#9A9E9F]">
              hxxps://verify-portal.example/login?otp=[REDACTED]
            </p>
          </div>
        )}

        {step.previewType === 'review' && (
          <div className="rounded-lg border border-[#17282A] bg-[#060C0E] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#FBFBFB]">Indicator Risk Index</span>
              <span className="cs-mono-meta text-[15px] font-medium text-[#F97316]">74 / 100</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#132022]">
              <div className="h-full w-3/4 rounded-full bg-[#F97316]" />
            </div>
            <p className="text-[11px] text-[#9A9E9F]">
              Includes plain-English signal explanations, coverage status, and limitations.
            </p>
          </div>
        )}

        {step.previewType === 'act' && (
          <div className="rounded-lg border border-[#341E22] bg-[#120A0C] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[#FCA5A5]">
              <ShieldAlert className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
              <span>Prioritized Safety Actions</span>
            </div>
            <ul className="space-y-1 text-[11.5px] text-[#D8CACA]">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Disconnect coercive call &amp; do not transfer money</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                <span>Report via Helpline 1930 or cybercrime.gov.in</span>
              </li>
            </ul>
          </div>
        )}

        {step.previewType === 'manage' && (
          <div className="rounded-lg border border-[#17282A] bg-[#060C0E] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[#37E5DB]">
              <History className="h-4 w-4" aria-hidden="true" />
              <span>Authenticated History &amp; Privacy Controls</span>
            </div>
            <p className="text-[11.5px] text-[#9A9E9F]">
              Signed-in users can review RLS-protected redacted summaries (/history) and delete
              accounts anytime (/settings/account).
            </p>
          </div>
        )}

        <div>
          <h3 className="text-[16px] font-medium text-[#FBFBFB]">{step.title}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#B4BEBF]">{step.detail}</p>
        </div>

        <div className="border-t border-[#142225] pt-3">
          <Link
            href={step.routeHref}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#37E5DB] hover:underline"
          >
            <span>{step.routeLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function UsageGuideSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const top = visible[0];
        if (top) {
          const idx = Number(top.target.getAttribute('data-step-idx'));
          if (Number.isInteger(idx)) {
            setActiveIndex(idx);
          }
        }
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0.3, 0.6] },
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const activeStep = USAGE_GUIDE_STEPS[activeIndex] ?? USAGE_GUIDE_STEPS[0]!;

  return (
    <section
      id="usage-guide"
      aria-labelledby="usage-guide-heading"
      className="border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="usage-guide-heading">
          <SectionHeading
            eyebrow="USAGE WALKTHROUGH"
            title="Cybersecurity assessment in a few simple steps."
            description="Follow a clear six-step workflow from opening CyberSentinel to reviewing evidence and taking protective action."
          />
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Scrollable Step List (never traps scroll) */}
          <div className="space-y-3 lg:col-span-6">
            {USAGE_GUIDE_STEPS.map((step, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-idx={idx}
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    'w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                    active
                      ? 'border-[#19C0BA] bg-[#0E2124]'
                      : 'border-[#1B2B2E] bg-[#081012] hover:border-[#244347]',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="cs-mono-meta text-[11px] font-medium text-[#19C0BA]">
                      {step.stepNumber}
                    </span>
                    <span className="text-[11px] text-[#8A9496]">{step.routeHref}</span>
                  </div>
                  <h3 className="mt-1 text-[15px] font-medium text-[#FBFBFB]">{step.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#9A9E9F]">
                    {step.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Desktop Sticky Visual Panel (stacks naturally on mobile) */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <StepPreviewCard step={activeStep} />
          </div>
        </div>
      </div>
    </section>
  );
}
