'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  Globe,
  MailCheck,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { StaggerGroup } from '@/features/landing/animations/StaggerGroup';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { BENTO_FEATURES } from '@/features/landing/content/features';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import type { BentoFeatureItem } from '@/features/landing/types';
import { cn } from '@/lib/utils';

function FeaturePreview({ type }: { type: BentoFeatureItem['visualType'] }) {
  if (type === 'phishing') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center justify-between text-[10px] text-[#8A9496]">
          <span className="cs-mono-meta">EVIDENCE INSPECTOR</span>
          <span className="rounded border border-[#482610] bg-[#2A180B] px-1.5 py-0.5 text-[#F97316]">
            Credential Lure
          </span>
        </div>
        <p className="mt-2 leading-relaxed text-[#C8D2D3]">
          &ldquo;Your KYC expires in{' '}
          <mark className="rounded bg-[#2B1D0A] px-1 text-[#FBBF24]">2 hours</mark>. Confirm{' '}
          <mark className="rounded bg-[#2B1215] px-1 text-[#FCA5A5]">OTP</mark> via{' '}
          <span className="cs-mono-meta text-[#37E5DB]">hxxps://kyc-check.example</span>&rdquo;
        </p>
      </div>
    );
  }

  if (type === 'url') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <p className="cs-mono-meta text-[10px] text-[#8A9496]">
          INTERACTIVE URL ANATOMY (DEFANGED)
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1 font-mono text-[10.5px]">
          <span className="rounded border border-[#1D3538] bg-[#0B191B] px-1.5 py-0.5 text-[#9A9E9F]">
            hxxps://
          </span>
          <span className="rounded border border-[#3F3412] bg-[#211B09] px-1.5 py-0.5 text-[#FDE047]">
            sbi-kyc.
          </span>
          <span className="rounded border border-[#4A1C20] bg-[#2B1215] px-1.5 py-0.5 text-[#FCA5A5]">
            paypa1-verify.example
          </span>
          <span className="rounded border border-[#1A292B] bg-[#0B1113] px-1.5 py-0.5 text-[#8A9496]">
            /auth/login
          </span>
        </div>
        <p className="mt-2 text-[10.5px] text-[#9A9E9F]">
          Subdomain mimics brand; registrable domain differs.
        </p>
      </div>
    );
  }

  if (type === 'digital-arrest') {
    return (
      <div className="rounded-lg border border-[#321E22] bg-[#0F090A] p-3 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#FCA5A5]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            <span>Authority Coercion Profile</span>
          </span>
          <span className="cs-mono-meta text-[10px] text-[#EF4444]">CRITICAL CUES</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
          <span className="rounded border border-[#4A1C20] bg-[#231013] px-1.5 py-0.5 text-[#FCA5A5]">
            Fake Warrant
          </span>
          <span className="rounded border border-[#4A1C20] bg-[#231013] px-1.5 py-0.5 text-[#FCA5A5]">
            Video Isolation
          </span>
          <span className="rounded border border-[#3F3412] bg-[#211B09] px-1.5 py-0.5 text-[#FDE047]">
            Escrow UPI
          </span>
        </div>
      </div>
    );
  }

  if (type === 'application') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center justify-between text-[10px] text-[#8A9496]">
          <span className="cs-mono-meta">PERMISSION METADATA</span>
          <span className="text-[#EAB308]">Sideload Risk</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
          <span className="rounded border border-[#1E3B3E] bg-[#0D1E20] px-1.5 py-0.5 text-[#37E5DB]">
            READ_SMS
          </span>
          <span className="rounded border border-[#1E3B3E] bg-[#0D1E20] px-1.5 py-0.5 text-[#37E5DB]">
            BIND_ACCESSIBILITY_SERVICE
          </span>
        </div>
      </div>
    );
  }

  if (type === 'email') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 font-mono text-[10.5px]">
        <div className="flex items-center gap-1.5 text-[#37E5DB]">
          <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>RFC 5322 HEADER CHECK</span>
        </div>
        <p className="mt-1.5 text-[#9A9E9F]">From: alerts@bank.example</p>
        <p className="text-[#F97316]">Reply-To: collect@unknown-host.example</p>
        <p className="text-[#8A9496]">Reported SPF: softfail (unverified DNS)</p>
      </div>
    );
  }

  if (type === 'messaging') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#19C0BA]">
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="cs-mono-meta text-[10px]">SMS &amp; WHATSAPP PATTERNS</span>
        </div>
        <p className="mt-1.5 text-[#B4BEBF]">
          Flags utility cutoff threats, courier fee lures, task-scam prepayments, and VIP group
          investment traps.
        </p>
      </div>
    );
  }

  if (type === 'intelligence') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[#37E5DB]">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="cs-mono-meta text-[10px]">PROVIDER STATUS</span>
          </span>
          <span className="text-[10px] text-[#9A9E9F]">Opt-in only</span>
        </div>
        <div className="mt-2 space-y-1 text-[10.5px] text-[#C5D0D1]">
          <div className="flex justify-between">
            <span>Local Rules Engine</span>
            <span className="text-[#37E5DB]">Active</span>
          </div>
          <div className="flex justify-between">
            <span>Google Safe Browsing v5 / URLhaus</span>
            <span className="text-[#9A9E9F]">Configurable</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'screenshot') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center justify-between text-[10px] text-[#8A9496]">
          <span className="cs-mono-meta">SCREENSHOT OCR · LOCAL</span>
          <span className="rounded border border-[#482610] bg-[#2A180B] px-1.5 py-0.5 text-[#F97316]">
            Evidence Mapped
          </span>
        </div>
        <div className="relative mt-2 rounded-md border border-[#1E3335] bg-[#081114] p-2.5 leading-relaxed text-[#C8D2D3]">
          <p>
            &ldquo;Sir your account will be{' '}
            <span className="rounded-sm border border-[#EF4444]/70 bg-[#EF4444]/10 px-0.5 text-[#FCA5A5]">
              blocked today
            </span>
            . Share OTP to verify at{' '}
            <span className="cs-mono-meta text-[#37E5DB]">hxxps://kyc-verify.example</span>
            &rdquo;
          </p>
        </div>
        <p className="mt-1.5 text-[10px] text-[#9A9E9F]">
          Browser-local OCR extracts text; matched phrases highlight on the image.
        </p>
      </div>
    );
  }

  if (type === 'qr-security') {
    return (
      <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
        <div className="flex items-center justify-between text-[10px] text-[#8A9496]">
          <span className="cs-mono-meta">QR PAYLOAD INSPECTOR</span>
          <span className="rounded border border-[#1B3A3C] bg-[#0D2123] px-1.5 py-0.5 text-[#37E5DB]">
            Inert · Never Auto-Opens
          </span>
        </div>
        <div className="mt-2 space-y-1 font-mono text-[10.5px]">
          <p className="text-[#9A9E9F]">
            type <span className="text-[#FDE047]">upi-payment</span>
          </p>
          <p className="text-[#C5D0D1]">
            pa=•••@okaxis · amount=INR 499 (unverified)
          </p>
          <p className="text-[#8A9496]">Nothing launched — review before any action.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#18292C] bg-[#060D0F] p-3 text-[11px]">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="font-medium text-[#E6EBEB]">Explainable Risk Contribution</span>
        <span className="cs-mono-meta text-[#37E5DB]">Capped Signal Groups</span>
      </div>
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-28 truncate text-[10px] text-[#9A9E9F]">Credential Ask</span>
          <div className="h-1.5 flex-1 rounded-full bg-[#122022]">
            <div className="h-full w-4/5 rounded-full bg-[#EF4444]" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-28 truncate text-[10px] text-[#9A9E9F]">Deceptive Domain</span>
          <div className="h-1.5 flex-1 rounded-full bg-[#122022]">
            <div className="h-full w-3/5 rounded-full bg-[#19C0BA]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="scroll-mt-20 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="features-heading">
          <SectionHeading
            eyebrow="PLATFORM CAPABILITIES"
            title="One platform. Multiple layers of cyber protection."
            description="Specialized assessment modules share one unified scoring core, giving users focused inspections for messages, links, emails, authority scams, and application prompts."
          />
        </div>

        <StaggerGroup
          stagger={0.05}
          className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-12"
        >
          {BENTO_FEATURES.map((feature) => {
            const spanClass =
              feature.span === 'wide'
                ? 'lg:col-span-7'
                : feature.span === 'tall'
                  ? 'lg:col-span-5'
                  : 'lg:col-span-4';

            return (
              <article
                key={feature.id}
                data-stagger-item
                className={cn(
                  'cs-card group flex flex-col justify-between gap-4 p-5 transition-colors hover:border-[#1E3B3E]',
                  spanClass,
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[16px] font-medium text-[#FBFBFB]">{feature.title}</h3>
                    <span
                      className={cn(
                        'cs-mono-meta rounded border px-2 py-0.5 text-[10px] uppercase',
                        feature.status === 'operational'
                          ? 'border-[#1B3A3C] bg-[#0D2123] text-[#37E5DB]'
                          : 'border-[#3F3412] bg-[#211C0A] text-[#FDE047]',
                      )}
                    >
                      {feature.status === 'operational' ? 'Operational' : 'Opt-In / Config'}
                    </span>
                  </div>

                  <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">{feature.subtitle}</p>

                  <FeaturePreview type={feature.visualType} />

                  <ul className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
                    {feature.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5 text-[11.5px] text-[#C5D0D1]">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]"
                          aria-hidden="true"
                        />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#142225] pt-3">
                  <Link
                    href={feature.href}
                    onClick={() =>
                      trackLandingInteraction('feature_opened', {
                        feature: feature.id,
                        source: 'bento',
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#37E5DB] transition-colors hover:text-[#84FFF8]"
                  >
                    <span>{feature.ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
