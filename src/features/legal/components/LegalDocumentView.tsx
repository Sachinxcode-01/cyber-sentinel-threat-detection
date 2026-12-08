import Link from 'next/link';
import { ArrowLeft, ArrowRight, Scale } from 'lucide-react';
import { LEGAL_DOCUMENTS, type LegalDocument } from '@/data/legal-compliance';
import { CookieConsentControl } from '@/features/legal/components/CookieConsentControl';
import { DataDeletionControl } from '@/features/legal/components/DataDeletionControl';
import { MarketingConsentControl } from '@/features/legal/components/MarketingConsentControl';

interface LegalDocumentViewProps {
  doc: LegalDocument;
}

export function LegalDocumentView({ doc }: LegalDocumentViewProps) {
  const index = LEGAL_DOCUMENTS.findIndex((d) => d.slug === doc.slug);
  const prevDoc = index > 0 ? LEGAL_DOCUMENTS[index - 1] : undefined;
  const nextDoc = index >= 0 && index < LEGAL_DOCUMENTS.length - 1 ? LEGAL_DOCUMENTS[index + 1] : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/legal"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Legal &amp; Compliance Center</span>
        </Link>
        <span className="cs-mono-meta text-[11px] text-[#7D8587]">
          Effective: {doc.effectiveDate}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Navigation Index of all 15 modules */}
        <aside
          aria-label="Legal and compliance directory"
          className="cs-card h-fit p-3 lg:sticky lg:top-20 lg:col-span-4 xl:col-span-3"
        >
          <div className="mb-2.5 flex items-center gap-2 px-1.5">
            <Scale className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span className="cs-card-title text-[#E6EBEB]">All 15 Modules</span>
          </div>
          <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {LEGAL_DOCUMENTS.map((item) => {
              const active = item.slug === doc.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/legal/${item.slug}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-[7px] border px-2.5 py-1.5 text-[11.5px] transition-colors ${
                    active
                      ? 'border-[#1E3B3E] bg-[#132728] font-medium text-[#2FE3DA]'
                      : 'border-transparent text-[#9A9E9F] hover:bg-[#0D1618] hover:text-[#FBFBFB]'
                  }`}
                >
                  <span className="cs-mono-meta shrink-0 text-[10px] text-[#19C0BA]">
                    {item.number}
                  </span>
                  <span className="truncate">{item.shortTitle}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Document Body */}
        <article className="space-y-4 lg:col-span-8 xl:col-span-9">
          <header className="cs-card p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10.5px] text-[#37E5DB]">
                Module {doc.number} / 15
              </span>
              <span className="rounded border border-[#1C292B] bg-[#0B1113] px-2 py-0.5 text-[10.5px] text-[#9A9E9F]">
                {doc.category}
              </span>
            </div>
            <h1 className="cs-title-page">{doc.title}</h1>
            <p className="cs-subtitle-page mt-1.5">{doc.summary}</p>
            <p className="mt-2.5 text-[11px] text-[#7D8587]">
              <strong className="font-medium text-[#B8C0C1]">Scope:</strong> {doc.appliesTo}
            </p>
          </header>

          {doc.sections.map((section) => (
            <section key={section.id} className="cs-card p-5">
              <h2 className="mb-2.5 text-[14px] font-medium text-[#FBFBFB]">{section.heading}</h2>

              <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[#B8C0C1]">
                {section.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-3 space-y-2 text-[12px] text-[#B8C0C1]">
                  {section.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="mt-3 overflow-x-auto rounded-lg border border-[#182628]">
                  <table className="w-full border-collapse text-left text-[11.5px]">
                    <thead>
                      <tr className="border-b border-[#182628] bg-[#081012] text-[#E6EBEB]">
                        {section.table.headers.map((h) => (
                          <th key={h} className="px-3 py-2 font-medium">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#142022] bg-[#050A0C]">
                      {section.table.rows.map((row, rowIdx) => (
                        <tr key={`${section.id}-row-${rowIdx}`} className="align-top">
                          {row.map((cell, cellIdx) => (
                            <td
                              key={`${section.id}-cell-${rowIdx}-${cellIdx}`}
                              className={`px-3 py-2 ${
                                cellIdx === 0 ? 'font-medium text-[#E6EBEB]' : 'text-[#9A9E9F]'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}

          {/* Embedded Interactive Controls for 03, 04, 06, 07 */}
          {doc.interactiveControl === 'cookie-consent' && <CookieConsentControl />}
          {doc.interactiveControl === 'marketing-consent' && <MarketingConsentControl />}
          {doc.interactiveControl === 'data-deletion' && <DataDeletionControl mode="deletion" />}
          {doc.interactiveControl === 'gdpr-rights' && <DataDeletionControl mode="gdpr" />}

          {/* Previous / Next Document Navigation */}
          <nav
            aria-label="Legal module pagination"
            className="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            {prevDoc ? (
              <Link
                href={`/legal/${prevDoc.slug}`}
                className="cs-card flex items-center gap-2 px-3.5 py-2.5 text-[12px] text-[#B8C0C1] transition-colors hover:border-[#1E3B3E] hover:text-[#37E5DB]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {prevDoc.number} · {prevDoc.shortTitle}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {nextDoc && (
              <Link
                href={`/legal/${nextDoc.slug}`}
                className="cs-card flex items-center gap-2 px-3.5 py-2.5 text-[12px] text-[#B8C0C1] transition-colors hover:border-[#1E3B3E] hover:text-[#37E5DB]"
              >
                <span>
                  {nextDoc.number} · {nextDoc.shortTitle}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </nav>
        </article>
      </div>
    </div>
  );
}
