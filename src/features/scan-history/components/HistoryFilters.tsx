'use client';

import { X } from 'lucide-react';
import type { HistoryFilters } from '@/core/history/types';

const SCANNER_TYPES = ['text', 'url', 'apk', 'mixed', 'email', 'sms', 'whatsapp', 'phishing', 'digital-arrest'];
const RISK_LEVELS = ['low', 'caution', 'suspicious', 'high', 'critical'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest_risk', label: 'Highest risk' },
  { value: 'lowest_risk', label: 'Lowest risk' },
  { value: 'recently_updated', label: 'Recently updated' },
];

interface Props {
  filters: HistoryFilters;
  onChange: (f: Partial<HistoryFilters>) => void;
  onClose: () => void;
}

export function HistoryFiltersPanel({ filters, onChange, onClose }: Props) {
  return (
    <div className="mb-4 rounded-xl border border-[#1C292B] bg-[#070E10] p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] font-medium text-[#FBFBFB]">Filter Assessments</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          className="text-[#5A6468] hover:text-[#FBFBFB]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Scanner type */}
        <div>
          <label className="mb-1 block text-[11px] text-[#5A6468]">Scanner</label>
          <select
            value={filters.scannerType ?? ''}
            onChange={(e) => onChange({ scannerType: e.target.value || undefined })}
            className="w-full rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] outline-none focus:border-[#19C0BA]"
          >
            <option value="">All scanners</option>
            {SCANNER_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Risk level */}
        <div>
          <label className="mb-1 block text-[11px] text-[#5A6468]">Risk Level</label>
          <select
            value={filters.riskLevel ?? ''}
            onChange={(e) => onChange({ riskLevel: e.target.value || undefined })}
            className="w-full rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] outline-none focus:border-[#19C0BA]"
          >
            <option value="">All levels</option>
            {RISK_LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>

        {/* Date from */}
        <div>
          <label className="mb-1 block text-[11px] text-[#5A6468]">From Date</label>
          <input
            type="date"
            value={filters.dateFrom ?? ''}
            onChange={(e) => onChange({ dateFrom: e.target.value || undefined })}
            className="w-full rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] outline-none focus:border-[#19C0BA]"
          />
        </div>

        {/* Date to */}
        <div>
          <label className="mb-1 block text-[11px] text-[#5A6468]">To Date</label>
          <input
            type="date"
            value={filters.dateTo ?? ''}
            onChange={(e) => onChange({ dateTo: e.target.value || undefined })}
            className="w-full rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] outline-none focus:border-[#19C0BA]"
          />
        </div>

        {/* Sort */}
        <div>
          <label className="mb-1 block text-[11px] text-[#5A6468]">Sort By</label>
          <select
            value={filters.sortBy ?? 'newest'}
            onChange={(e) => onChange({ sortBy: e.target.value as HistoryFilters['sortBy'] })}
            className="w-full rounded-lg border border-[#1C292B] bg-[#0B1113] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] outline-none focus:border-[#19C0BA]"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Bookmarked */}
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#9A9E9F]">
            <input
              type="checkbox"
              checked={filters.isBookmarked ?? false}
              onChange={(e) => onChange({ isBookmarked: e.target.checked || undefined })}
              className="accent-[#19C0BA]"
            />
            <span>Bookmarked only</span>
          </label>
        </div>

        {/* Clear */}
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => onChange({
              scannerType: undefined,
              riskLevel: undefined,
              dateFrom: undefined,
              dateTo: undefined,
              isBookmarked: undefined,
              sortBy: 'newest',
            })}
            className="text-[11.5px] text-[#FCA5A5] underline-offset-2 hover:underline"
          >
            Clear all filters
          </button>
        </div>
      </div>
    </div>
  );
}
