'use client';

import Link from 'next/link';
import { ArrowRight, ExternalLink, PhoneCall, ShieldAlert } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { OFFICIAL_RESOURCES } from '@/features/landing/content/official-resources';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';

const IMMEDIATE_STEPS = [
  'Disconnect any active video call, voice call, or remote screen-sharing app (AnyDesk, TeamViewer, QuickSupport) immediately.',
  'Do not transfer money, scan refund QR codes, or read back OTPs/PINs under threat of arrest or account freeze.',
  'Call your bank using the official helpline on the back of your card to freeze compromised accounts or cards.',
  'Preserve evidence—screenshots, transaction IDs, URLs, and caller numbers—before reporting.',
] as const;

export function EmergencySection() {
  return (
    <section
      id="emergency"
      aria-labelledby="emergency-heading"
      className="scroll-mt-20 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div className="rounded-2xl border border-[#3E2225] bg-linear-to-b from-[#130A0C] to-[#08090B] p-6 md:p-8">
          <div id="emergency-heading">
            <SectionHeading
              eyebrow="IMMEDIATE SAFETY GUIDANCE"
              title="Already dealing with a suspected scam?"
              description="No login is required. If you are experiencing active coercion, digital arrest threats, or unauthorized financial transfers, act calmly through verified official channels."
              className="mb-6"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Containment Checklist */}
            <div className="rounded-xl border border-[#321D20] bg-[#0B0708] p-5 lg:col-span-5">
              <div className="flex items-center gap-2 text-[#FCA5A5]">
                <ShieldAlert className="h-4.5 w-4.5 text-[#EF4444]" aria-hidden="true" />
                <h3 className="text-[15px] font-medium text-[#FBFBFB]">
                  Immediate Containment Checklist
                </h3>
              </div>

              <ol className="mt-4 list-decimal space-y-2.5 pl-4 text-[12.5px] leading-relaxed text-[#D8CACA]">
                {IMMEDIATE_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#261618] pt-4">
                <a
                  href="tel:1930"
                  onClick={() =>
                    trackLandingInteraction('emergency_help_clicked', { action: 'call_1930' })
                  }
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-[12.5px] font-medium text-[#020607] transition-colors hover:bg-[#F87171]"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>Call India Helpline 1930</span>
                </a>
                <Link
                  href="/emergency"
                  onClick={() =>
                    trackLandingInteraction('emergency_help_clicked', {
                      action: 'open_emergency_page',
                    })
                  }
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#3E2225] bg-[#160D0F] px-3.5 py-2 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#221215]"
                >
                  <span>Full Emergency Guide</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Verified Official Channels */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {OFFICIAL_RESOURCES.map((res) => {
                const isExternal = res.href.startsWith('https://');
                const isTel = res.href.startsWith('tel:');
                return (
                  <div
                    key={res.id}
                    className="flex flex-col justify-between rounded-xl border border-[#1E2C2E] bg-[#080F11] p-4"
                  >
                    <div>
                      <span className="cs-mono-meta text-[10px] tracking-wider text-[#19C0BA] uppercase">
                        {res.jurisdiction}
                      </span>
                      <h3 className="mt-1 text-[14px] font-medium text-[#FBFBFB]">{res.name}</h3>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[#9A9E9F]">
                        {res.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[#142225] pt-3">
                      {isExternal || isTel ? (
                        <a
                          href={res.href}
                          target={isExternal ? '_blank' : undefined}
                          rel={isExternal ? 'noopener noreferrer' : undefined}
                          onClick={() =>
                            trackLandingInteraction('official_resource_clicked', {
                              resource: res.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#37E5DB] hover:underline"
                        >
                          <span className="cs-mono-meta">{res.displayValue}</span>
                          {isExternal && (
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </a>
                      ) : (
                        <Link
                          href={res.href}
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#37E5DB] hover:underline"
                        >
                          <span>{res.displayValue}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-5 text-[11.5px] leading-relaxed text-[#B4BEBF]">
            <strong className="font-medium text-[#FBFBFB]">Important Notice:</strong> CyberSentinel
            is an independent academic cybersecurity awareness platform—not an official government
            reporting service—and cannot freeze accounts or recover lost funds.
          </p>
        </div>
      </div>
    </section>
  );
}
