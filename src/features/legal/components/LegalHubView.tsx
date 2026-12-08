'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Scale } from 'lucide-react';
import {
  LEGAL_CATEGORIES,
  LEGAL_DOCUMENTS,
  type LegalCategory,
} from '@/data/legal-compliance';
import { CookieConsentControl } from '@/features/legal/components/CookieConsentControl';
import { DataDeletionControl } from '@/features/legal/components/DataDeletionControl';
import { MarketingConsentControl } from '@/features/legal/components/MarketingConsentControl';

export function LegalHubView() {
  const [selectedCategory, setSelectedCategory] = useState<'All' | LegalCategory>('All');

  const filteredDocs =
    selectedCategory === 'All'
      ? LEGAL_DOCUMENTS
      : LEGAL_DOCUMENTS.filter((doc) => doc.category === selectedCategory);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Legal, Privacy &amp; Compliance Center</h1>
          <p className="cs-subtitle-page mt-1">
            All 15 governance, privacy, consent, security, open-source licensing, and commercial
            policies for CyberSentinel.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3B3E] bg-[#0B191B] px-2.5 py-1 text-[11px] font-medium text-[#19C0BA]">
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          <span>15 Compliance Modules</span>
        </span>
      </div>

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter compliance documents by category"
        className="mb-5 flex flex-wrap gap-2"
      >
        {(['All', ...LEGAL_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                active
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Directory Grid of all 15 Modules */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filteredDocs.map((doc) => (
          <Link
            key={doc.slug}
            href={`/legal/${doc.slug}`}
            className="cs-card group flex flex-col justify-between p-4 transition-colors hover:border-[#1E3B3E]"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10.5px] text-[#37E5DB]">
                  {doc.number}
                </span>
                <span className="text-[10.5px] text-[#7D8587]">{doc.category}</span>
              </div>
              <h2 className="text-[13.5px] font-medium text-[#FBFBFB] transition-colors group-hover:text-[#37E5DB]">
                {doc.title}
              </h2>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#9A9E9F]">{doc.summary}</p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#142022] pt-2.5 text-[11px] text-[#19C0BA]">
              <span>Read policy &amp; controls</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Interactive Controls */}
      <div className="mt-6 space-y-3">
        <h2 className="cs-card-title text-[#E6EBEB]">Self-Service Privacy &amp; Consent Controls</h2>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <CookieConsentControl />
          <MarketingConsentControl />
        </div>
        <DataDeletionControl mode="gdpr" />
      </div>
    </div>
  );
}
