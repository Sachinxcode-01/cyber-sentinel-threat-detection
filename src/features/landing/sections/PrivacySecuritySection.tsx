'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Database, Laptop, Lock, ShieldCheck } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { PRIVACY_ARCHITECTURE_NODES } from '@/features/landing/content/landing-content';
import { cn } from '@/lib/utils';

export function PrivacySecuritySection() {
  const [selectedId, setSelectedId] = useState(PRIVACY_ARCHITECTURE_NODES[0]!.id);
  const selected =
    PRIVACY_ARCHITECTURE_NODES.find((n) => n.id === selectedId) ?? PRIVACY_ARCHITECTURE_NODES[0]!;

  return (
    <section
      id="privacy-security"
      aria-labelledby="privacy-security-heading"
      className="py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="privacy-security-heading">
          <SectionHeading
            eyebrow="PRIVACY & DATA ARCHITECTURE"
            title="Your security begins with how we handle your data."
            description="CyberSentinel processes core message and URL checks locally in transient memory by default, masks sensitive parameters, and isolates optional server services behind explicit consent and Row Level Security."
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Data-Flow Diagram */}
          <div className="space-y-3 lg:col-span-7">
            <div className="rounded-xl border border-[#1B2D30] bg-[#060C0E] p-4">
              <p className="cs-mono-meta mb-3 text-[10.5px] uppercase tracking-wider text-[#19C0BA]">
                Verified Data-Flow Architecture (Click a boundary to inspect)
              </p>

              <div className="space-y-3">
                {/* Device Zone */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PRIVACY_ARCHITECTURE_NODES.slice(0, 2).map((node) => {
                    const active = node.id === selectedId;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedId(node.id)}
                        className={cn(
                          'rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                          active
                            ? 'border-[#19C0BA] bg-[#0F2225]'
                            : 'border-[#1B2B2E] bg-[#0A1214] hover:border-[#244347]',
                        )}
                      >
                        <div className="flex items-center gap-2 text-[11px] font-medium text-[#37E5DB]">
                          {node.id === 'user-device' ? (
                            <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>On-Device Boundary</span>
                        </div>
                        <p className="mt-1 text-[13.5px] font-medium text-[#FBFBFB]">
                          {node.title}
                        </p>
                        <p className="mt-1 text-[11.5px] text-[#9A9E9F]">{node.summary}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Consent & Auth Connector */}
                <div className="flex items-center justify-center gap-3 py-1" aria-hidden="true">
                  <div className="h-px flex-1 bg-[#1B2E31]" />
                  <span className="cs-mono-meta rounded border border-[#1E3B3E] bg-[#0B191B] px-2.5 py-0.5 text-[10px] text-[#37E5DB]">
                    Explicit Consent / Auth Boundary
                  </span>
                  <div className="h-px flex-1 bg-[#1B2E31]" />
                </div>

                {/* Optional Server Services */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PRIVACY_ARCHITECTURE_NODES.slice(2).map((node) => {
                    const active = node.id === selectedId;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedId(node.id)}
                        className={cn(
                          'rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                          active
                            ? 'border-[#19C0BA] bg-[#0F2225]'
                            : 'border-[#1B2B2E] bg-[#0A1214] hover:border-[#244347]',
                        )}
                      >
                        <div className="flex items-center gap-2 text-[11px] font-medium text-[#EAB308]">
                          <Database className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {node.zone === 'server-optional'
                              ? 'Optional Server Lookup'
                              : 'Authenticated Account Store'}
                          </span>
                        </div>
                        <p className="mt-1 text-[13.5px] font-medium text-[#FBFBFB]">
                          {node.title}
                        </p>
                        <p className="mt-1 text-[11.5px] text-[#9A9E9F]">{node.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Boundary Details & Legal Links */}
          <div
            key={selected.id}
            className="cs-card cs-tab-panel-enter flex flex-col justify-between gap-4 p-5 lg:col-span-5"
          >
            <div className="space-y-3">
              <span className="cs-mono-meta text-[10.5px] uppercase tracking-wider text-[#19C0BA]">
                Selected Privacy Boundary
              </span>
              <h3 className="text-[18px] font-medium text-[#FBFBFB]">{selected.title}</h3>
              <p className="text-[13px] leading-relaxed text-[#B4BEBF]">{selected.summary}</p>

              <ul className="space-y-2 border-t border-[#142225] pt-3 text-[12px] text-[#D2DADB]">
                {selected.controls.map((ctrl) => (
                  <li key={ctrl} className="flex items-start gap-2">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]"
                      aria-hidden="true"
                    />
                    <span>{ctrl}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-lg border border-[#18292C] bg-[#070E10] p-3 text-[11.5px] text-[#9A9E9F]">
                <strong className="font-medium text-[#E6EBEB]">Data Boundary:</strong>{' '}
                {selected.dataBoundary}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#142225] pt-3 text-[12px]">
              <Link href="/privacy" className="inline-flex items-center gap-1 font-medium text-[#37E5DB] hover:underline">
                <span>Privacy Policy</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/legal" className="text-[#B4BEBF] hover:text-[#37E5DB] hover:underline">
                Legal &amp; Compliance
              </Link>
              <Link href="/legal/data-deletion" className="text-[#B4BEBF] hover:text-[#37E5DB] hover:underline">
                Data Deletion Controls
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
