'use client';

import Link from 'next/link';
import { ArrowRight, CloudOff, FilterX, ScanSearch } from 'lucide-react';

interface Props {
  hasFilters: boolean;
  onClearFilters: () => void;
}

export function HistoryEmptyState({ hasFilters, onClearFilters }: Props) {
  if (hasFilters) {
    return (
      <div className="cs-card flex flex-col items-center justify-center gap-3 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#1C292B] bg-[#0B1113]">
          <FilterX className="h-5 w-5 text-[#5A6468]" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[13.5px] font-medium text-[#E6EBEB]">No matching assessments</p>
          <p className="mt-1 text-[12px] text-[#5A6468]">
            No saved assessments match the active filters.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#070E10] px-3.5 py-2 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
        >
          <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="cs-card flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#1C292B] bg-[#0B1113]">
        <CloudOff className="h-6 w-6 text-[#5A6468]" aria-hidden="true" />
      </div>
      <div>
        <p className="text-[13.5px] font-medium text-[#E6EBEB]">No saved assessments</p>
        <p className="mt-1 max-w-xs text-[12px] text-[#5A6468]">
          Your cloud assessment history is empty. Enable cloud history sync and run a scan to save sanitized summaries.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/scan"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open Scanner</span>
        </Link>
        <Link
          href="/settings/privacy"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#070E10] px-3.5 py-2 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
        >
          <span>Privacy Settings</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
