'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { FAQ_CATEGORIES, FAQ_ITEMS } from '@/features/landing/content/faq';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import type { FaqCategory } from '@/features/landing/types';
import { cn } from '@/lib/utils';

export function FAQSection() {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0]!.id);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const handleToggle = (id: string) => {
    const nextOpen = openId === id ? '' : id;
    setOpenId(nextOpen);
    if (nextOpen) {
      trackLandingInteraction('faq_expanded', { questionId: id });
    }
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-20 border-y border-[#111E20] bg-[#04090B]/74 py-16 md:py-22"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="faq-heading">
          <SectionHeading
            eyebrow="FREQUENTLY ASKED QUESTIONS"
            title="Everything you need to know."
            description="Clear answers on how CyberSentinel evaluates threats, handles privacy and external services, supports guests and signed-in accounts, and directs emergency reporting."
          />
        </div>

        {/* Category Filter + Search */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="FAQ categories" className="flex flex-wrap gap-1.5">
            {FAQ_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                    active
                      ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                      : 'border-[#1C292B] bg-[#091113] text-[#9A9E9F] hover:text-[#FBFBFB]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="faq-search-input" className="sr-only">
              Search frequently asked questions
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A9496]"
              aria-hidden="true"
            />
            <input
              id="faq-search-input"
              type="search"
              maxLength={100}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter questions..."
              className="cs-header-search h-9 w-full rounded-lg border bg-[#081012] pr-3 pl-9 text-[12px] text-[#FBFBFB] focus:outline-none"
            />
          </div>
        </div>

        {/* Accessible Accordion */}
        {filteredItems.length === 0 ? (
          <div className="cs-card p-6 text-center text-[13px] text-[#9A9E9F]">
            No FAQ entries match &ldquo;{searchQuery}&rdquo;. Try clearing the search filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredItems.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const triggerId = `faq-trigger-${item.id}`;
              return (
                <div key={item.id} className="cs-card overflow-hidden">
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleToggle(item.id)}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-[#0D1618] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                        <span className="cs-mono-meta shrink-0 rounded border border-[#192F32] bg-[#071113] px-2 py-0.5 text-[10px] text-[#19C0BA]">
                          {item.category}
                        </span>
                        <span className="text-[14px] font-medium text-[#FBFBFB]">
                          {item.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#8A9496] transition-transform duration-200',
                          isOpen && 'rotate-180 text-[#37E5DB]',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isOpen}
                    className={cn(
                      'grid transition-[grid-template-rows] duration-200 ease-out',
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-[#142225] bg-[#070E10] px-4 py-3.5 text-[13px] leading-relaxed text-[#B8C4C5]">
                        <p>{item.answer}</p>
                        {item.relatedHref && item.relatedLabel && (
                          <Link
                            href={item.relatedHref}
                            tabIndex={isOpen ? 0 : -1}
                            className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#37E5DB] hover:underline"
                          >
                            <span>{item.relatedLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
