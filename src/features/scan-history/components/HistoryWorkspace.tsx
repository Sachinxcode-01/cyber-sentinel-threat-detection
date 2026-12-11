'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Filter,
  FolderPlus,
  GitCompareArrows,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import gsap from 'gsap';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { HistoryScanRecord } from '@/core/history/types';
import { useHistory } from '../hooks/useHistory';
import { DeleteScanDialog } from './DeleteScanDialog';
import { HistoryEmptyState } from './HistoryEmptyState';
import { HistoryFiltersPanel } from './HistoryFilters';

export function HistoryWorkspace() {
  const router = useRouter();
  const {
    records,
    total,
    loading,
    error,
    filters,
    setFilters,
    refresh,
    deleteRecord,
    bulkDelete,
    deleteAll,
    toggleBookmark,
    renameRecord,
  } = useHistory();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [collections, setCollections] = useState<Array<{ id: string; name: string }>>([]);
  const [collectionsLoaded, setCollectionsLoaded] = useState(false);
  const [collectionMenuForId, setCollectionMenuForId] = useState<string | null>(null);
  const [addingToCollectionId, setAddingToCollectionId] = useState<string | null>(null);
  const [collectionNotice, setCollectionNotice] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(filters.search ?? '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // Animate table rows on load
  useEffect(() => {
    if (prefersReducedMotion.current || loading || records.length === 0) return;
    if (!tableRef.current) return;
    const rows = tableRef.current.querySelectorAll('[data-row]');
    gsap.fromTo(
      rows,
      { opacity: 0, y: 8 },
      {
        opacity: 1,
        y: 0,
        duration: 0.3,
        stagger: { each: 0.04, from: 'start' },
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      },
    );
  }, [loading, records.length]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (searchInput !== filters.search) {
        setFilters({ search: searchInput || undefined, page: 1 });
      }
    }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchInput, filters.search, setFilters]);

  const activeFilterCount = [
    filters.scannerType,
    filters.riskLevel,
    filters.assessmentStatus,
    filters.isBookmarked,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length;

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selected);
    const ok = await bulkDelete(ids);
    if (ok) setSelected(new Set());
  };

  const handleDeleteAll = async () => {
    await deleteAll();
    setShowDeleteAll(false);
  };

  const startRename = (record: HistoryScanRecord) => {
    setRenamingId(record.id);
    setRenameValue(record.title ?? record.analyzedContentPreview.slice(0, 60));
  };

  const commitRename = async () => {
    if (!renamingId) return;
    await renameRecord(renamingId, renameValue.trim().slice(0, 200));
    setRenamingId(null);
  };

  const openCollectionMenu = async (scanId: string) => {
    setCollectionNotice(null);
    if (collectionMenuForId === scanId) {
      setCollectionMenuForId(null);
      return;
    }
    setCollectionMenuForId(scanId);
    if (!collectionsLoaded) {
      try {
        const res = await fetch('/api/collections', { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          setCollections(json.data ?? []);
          setCollectionsLoaded(true);
        } else {
          setCollectionNotice(json?.error?.message ?? 'Unable to load collections.');
        }
      } catch {
        setCollectionNotice('Unable to load collections.');
      }
    }
  };

  const addToCollection = async (collection: { id: string; name: string }) => {
    const scanId = collectionMenuForId;
    if (!scanId) return;
    setAddingToCollectionId(collection.id);
    setCollectionNotice(null);
    try {
      const res = await fetch(`/api/collections/${collection.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // record.id is scan_history.id (UUID), the FK target of collection_items.scan_id.
        body: JSON.stringify({ scanId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setCollectionNotice(`Added to “${collection.name}”.`);
        setCollectionMenuForId(null);
      } else if (res.status === 409) {
        setCollectionNotice(`Already in “${collection.name}”.`);
      } else {
        setCollectionNotice(json?.error?.message ?? 'Unable to add assessment to collection.');
      }
    } catch {
      setCollectionNotice('Unable to add assessment to collection.');
    } finally {
      setAddingToCollectionId(null);
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const totalPages = Math.ceil(total / (filters.limit ?? 25));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      {/* Page heading */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Assessment History</h1>
          <p className="cs-subtitle-page mt-1">
            Review, organize and manage your previous cybersecurity assessments.
          </p>
        </div>
        <Link
          href="/scan"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12.5px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Scan</span>
        </Link>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative min-w-50 flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A9496]" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search assessments…"
            aria-label="Search assessments"
            className="w-full rounded-lg border border-[#1C292B] bg-[#070E10] py-1.5 pl-8 pr-3 text-[12.5px] text-[#FBFBFB] placeholder:text-[#4A5558] outline-none focus:border-[#19C0BA] focus:ring-1 focus:ring-[#19C0BA]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8A9496] hover:text-[#FBFBFB]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Filters toggle */}
        <button
          type="button"
          onClick={() => setShowFilters((p) => !p)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
            showFilters || activeFilterCount > 0
              ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
              : 'border-[#1C292B] bg-[#070E10] text-[#9A9E9F] hover:text-[#FBFBFB]'
          }`}
          aria-expanded={showFilters}
          aria-label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}`}
        >
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="ml-0.5 rounded-full bg-[#19C0BA] px-1.5 py-0.5 text-[10px] font-semibold text-[#05090A]">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Refresh */}
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh history"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#1C292B] bg-[#070E10] text-[#9A9E9F] hover:text-[#FBFBFB] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>

        {/* View mode */}
        <div className="flex overflow-hidden rounded-lg border border-[#1C292B]">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            aria-label="Table view"
            className={`flex h-7 w-7 items-center justify-center text-[#9A9E9F] transition-colors ${
              viewMode === 'table' ? 'bg-[#132728] text-[#37E5DB]' : 'bg-[#070E10] hover:text-[#FBFBFB]'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            aria-label="Card view"
            className={`flex h-7 w-7 items-center justify-center text-[#9A9E9F] transition-colors ${
              viewMode === 'cards' ? 'bg-[#132728] text-[#37E5DB]' : 'bg-[#070E10] hover:text-[#FBFBFB]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Compare */}
        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={() => router.push(`/history/compare?ids=${compareIds.join(',')}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-1.5 text-[12px] font-medium text-[#37E5DB]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compare ({compareIds.length})</span>
          </button>
        )}

        {/* Bulk delete */}
        {selected.size > 0 && (
          <button
            type="button"
            onClick={() => void handleBulkDelete()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete ({selected.size})</span>
          </button>
        )}

        {/* Delete all */}
        {records.length > 0 && (
          <button
            type="button"
            onClick={() => setShowDeleteAll(true)}
            className="ml-auto text-[11.5px] text-[#FCA5A5] underline-offset-2 hover:underline"
          >
            Delete All History
          </button>
        )}
      </div>

      {/* Filters panel */}
      {showFilters && (
        <HistoryFiltersPanel
          filters={filters}
          onChange={setFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Add-to-collection menu */}
      {collectionMenuForId && (
        <div className="mb-4 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] p-3" role="region" aria-label="Add assessment to collection">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#E6EBEB]">Add assessment to collection</p>
            <button
              type="button"
              onClick={() => setCollectionMenuForId(null)}
              aria-label="Close collection menu"
              className="text-[#5A6468] hover:text-[#FBFBFB]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {collections.length === 0 ? (
            <p className="text-[12px] text-[#9A9E9F]">
              No collections yet.{' '}
              <Link href="/collections" className="text-[#37E5DB] hover:underline">
                Create a collection
              </Link>{' '}
              first, then add this assessment.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  type="button"
                  disabled={addingToCollectionId === collection.id}
                  onClick={() => void addToCollection(collection)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-1.5 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537] disabled:opacity-50"
                >
                  <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{addingToCollectionId === collection.id ? 'Adding…' : collection.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {collectionNotice && (
        <p className="mb-4 text-[12px] text-[#37E5DB]" role="status">
          {collectionNotice}
        </p>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-[#4A1C20] bg-[#2B1215]/70 p-3 text-[12px] text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && records.length === 0 && (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-lg border border-[#1C292B] bg-[#0B1113]"
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && records.length === 0 && !error && (
        <HistoryEmptyState hasFilters={activeFilterCount > 0} onClearFilters={() => setFilters({ ...filters, search: undefined, scannerType: undefined, riskLevel: undefined, assessmentStatus: undefined, isBookmarked: undefined, dateFrom: undefined, dateTo: undefined })} />
      )}

      {/* Table view */}
      {!loading && records.length > 0 && viewMode === 'table' && (
        <div ref={tableRef} className="cs-card overflow-hidden">
          <table className="w-full text-[12px]" aria-label="Assessment history">
            <thead>
              <tr className="border-b border-[#1C292B] text-[11px] text-[#5A6468] uppercase">
                <th className="p-3 text-left w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={selected.size === records.length && records.length > 0}
                    onChange={() => {
                      if (selected.size === records.length) setSelected(new Set());
                      else setSelected(new Set(records.map((r) => r.id)));
                    }}
                    className="accent-[#19C0BA]"
                  />
                </th>
                <th className="p-3 text-left">Assessment</th>
                <th className="p-3 text-left hidden sm:table-cell">Scanner</th>
                <th className="p-3 text-left hidden md:table-cell">Score</th>
                <th className="p-3 text-left">Classification</th>
                <th className="p-3 text-left hidden lg:table-cell">Date</th>
                <th className="p-3 text-left hidden lg:table-cell">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr
                  key={record.id}
                  data-row
                  className="border-b border-[#0E1A1C] hover:bg-[#0A1416] transition-colors"
                >
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selected.has(record.id)}
                      onChange={() => toggleSelect(record.id)}
                      aria-label={`Select assessment ${record.title ?? record.scanId}`}
                      className="accent-[#19C0BA]"
                    />
                  </td>
                  <td className="p-3 max-w-50">
                    <div className="flex flex-col gap-0.5">
                      {renamingId === record.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void commitRename();
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            autoFocus
                            maxLength={200}
                            className="flex-1 rounded border border-[#19C0BA] bg-[#070E10] px-2 py-0.5 text-[11.5px] text-[#FBFBFB] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void commitRename()}
                            className="text-[#19C0BA] hover:text-[#37E5DB]"
                            aria-label="Save name"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <span className="truncate font-medium text-[#E6EBEB]">
                          {record.title ?? record.analyzedContentPreview.slice(0, 60)}
                        </span>
                      )}
                      <span className="cs-mono-meta truncate text-[10.5px] text-[#5A6468]">
                        {record.scanId.slice(0, 16)}…
                      </span>
                    </div>
                  </td>
                  <td className="p-3 hidden sm:table-cell">
                    <span className="rounded border border-[#1C292B] bg-[#0B1113] px-1.5 py-0.5 text-[10.5px] text-[#9A9E9F]">
                      {record.scannerType ?? record.inputType}
                    </span>
                  </td>
                  <td className="p-3 hidden md:table-cell">
                    <span className={`cs-mono-meta font-medium ${
                      record.riskScore === null
                        ? 'text-[#5A6468]'
                        : record.riskScore >= 70
                        ? 'text-[#FCA5A5]'
                        : record.riskScore >= 40
                        ? 'text-[#FDE68A]'
                        : 'text-[#6EE7B7]'
                    }`}>
                      {record.riskScore !== null ? `${record.riskScore}/100` : 'N/A'}
                    </span>
                  </td>
                  <td className="p-3">
                    <RiskBadge level={record.riskLevel as Parameters<typeof RiskBadge>[0]['level']} />
                  </td>
                  <td className="p-3 hidden lg:table-cell text-[#9A9E9F]">
                    {new Date(record.analyzedAt).toLocaleDateString(undefined, {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </td>
                  <td className="p-3 hidden lg:table-cell">
                    <span className={`text-[10.5px] ${
                      record.assessmentStatus === 'complete' ? 'text-[#6EE7B7]'
                      : record.assessmentStatus === 'partial' ? 'text-[#FDE68A]'
                      : 'text-[#9A9E9F]'
                    }`}>
                      {record.assessmentStatus}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1">
                      {/* Bookmark */}
                      <button
                        type="button"
                        onClick={() => void toggleBookmark(record.id, !record.isBookmarked)}
                        aria-label={record.isBookmarked ? 'Remove bookmark' : 'Bookmark assessment'}
                        className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                          record.isBookmarked ? 'text-[#FDE68A]' : 'text-[#5A6468] hover:text-[#FDE68A]'
                        }`}
                      >
                        {record.isBookmarked ? (
                          <BookmarkCheck className="h-3.5 w-3.5" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {/* Add to collection */}
                      <button
                        type="button"
                        onClick={() => void openCollectionMenu(record.id)}
                        aria-pressed={collectionMenuForId === record.id}
                        aria-label="Add assessment to collection"
                        className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                          collectionMenuForId === record.id ? 'text-[#37E5DB]' : 'text-[#5A6468] hover:text-[#37E5DB]'
                        }`}
                      >
                        <FolderPlus className="h-3 w-3" />
                      </button>

                      {/* Compare toggle */}
                      <button
                        type="button"
                        onClick={() => toggleCompare(record.id)}
                        aria-pressed={compareIds.includes(record.id)}
                        aria-label="Add to comparison"
                        className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                          compareIds.includes(record.id) ? 'text-[#37E5DB]' : 'text-[#5A6468] hover:text-[#37E5DB]'
                        }`}
                      >
                        <GitCompareArrows className="h-3 w-3" />
                      </button>

                      {/* Rename */}
                      <button
                        type="button"
                        onClick={() => startRename(record)}
                        aria-label="Rename assessment"
                        className="flex h-6 w-6 items-center justify-center rounded text-[#5A6468] hover:text-[#FBFBFB] transition-colors"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => setDeletingId(record.id)}
                        aria-label="Delete assessment"
                        className="flex h-6 w-6 items-center justify-center rounded text-[#5A6468] hover:text-[#FCA5A5] transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>

                      {/* View */}
                      <Link
                        href={`/history/${record.id}`}
                        aria-label="View assessment details"
                        className="flex h-6 w-6 items-center justify-center rounded text-[#5A6468] hover:text-[#37E5DB] transition-colors"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Card view */}
      {!loading && records.length > 0 && viewMode === 'cards' && (
        <div ref={tableRef} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((record) => (
            <article
              key={record.id}
              data-row
              className="cs-card flex flex-col gap-2.5 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <RiskBadge level={record.riskLevel as Parameters<typeof RiskBadge>[0]['level']} />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(record.id, !record.isBookmarked)}
                    aria-label={record.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                    className={`${record.isBookmarked ? 'text-[#FDE68A]' : 'text-[#5A6468] hover:text-[#FDE68A]'}`}
                  >
                    {record.isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void openCollectionMenu(record.id)}
                    aria-label="Add assessment to collection"
                    aria-pressed={collectionMenuForId === record.id}
                    className={`${collectionMenuForId === record.id ? 'text-[#37E5DB]' : 'text-[#5A6468] hover:text-[#37E5DB]'}`}
                  >
                    <FolderPlus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingId(record.id)}
                    aria-label="Delete"
                    className="text-[#5A6468] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="line-clamp-2 text-[12px] font-medium text-[#E6EBEB]">
                {record.title ?? record.analyzedContentPreview.slice(0, 100)}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#5A6468]">
                <span>{record.scannerType ?? record.inputType}</span>
                <span>·</span>
                <span>{record.findingsCount} finding{record.findingsCount !== 1 ? 's' : ''}</span>
                <span>·</span>
                <span>{new Date(record.analyzedAt).toLocaleDateString()}</span>
              </div>
              <Link
                href={`/history/${record.id}`}
                className="mt-auto inline-flex items-center gap-1 text-[11.5px] text-[#19C0BA] hover:text-[#37E5DB]"
              >
                <span>View details</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2 text-[12px]">
          <button
            type="button"
            disabled={(filters.page ?? 1) <= 1}
            onClick={() => setFilters({ page: (filters.page ?? 1) - 1 })}
            className="rounded-lg border border-[#1C292B] bg-[#070E10] px-3 py-1.5 text-[#9A9E9F] hover:text-[#FBFBFB] disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-[#5A6468]">
            Page {filters.page ?? 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={(filters.page ?? 1) >= totalPages}
            onClick={() => setFilters({ page: (filters.page ?? 1) + 1 })}
            className="rounded-lg border border-[#1C292B] bg-[#070E10] px-3 py-1.5 text-[#9A9E9F] hover:text-[#FBFBFB] disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deletingId && (
        <DeleteScanDialog
          count={1}
          onConfirm={async () => {
            await deleteRecord(deletingId);
            setDeletingId(null);
          }}
          onCancel={() => setDeletingId(null)}
        />
      )}

      {showDeleteAll && (
        <DeleteScanDialog
          count={total}
          deleteAll
          onConfirm={() => void handleDeleteAll()}
          onCancel={() => setShowDeleteAll(false)}
        />
      )}
    </div>
  );
}
