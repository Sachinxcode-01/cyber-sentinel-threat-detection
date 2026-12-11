'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { HistoryFilters, HistoryScanRecord } from '@/core/history/types';

interface UseHistoryResult {
  records: HistoryScanRecord[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: HistoryFilters;
  setFilters: (f: Partial<HistoryFilters>) => void;
  refresh: () => void;
  deleteRecord: (id: string) => Promise<boolean>;
  bulkDelete: (ids: string[]) => Promise<boolean>;
  deleteAll: () => Promise<boolean>;
  toggleBookmark: (id: string, next: boolean) => Promise<boolean>;
  renameRecord: (id: string, title: string) => Promise<boolean>;
}

const DEFAULT_FILTERS: HistoryFilters = {
  page: 1,
  limit: 25,
  sortBy: 'newest',
};

function buildQueryString(f: HistoryFilters): string {
  const p = new URLSearchParams();
  if (f.search) p.set('search', f.search);
  if (f.scannerType) p.set('scannerType', f.scannerType);
  if (f.riskLevel) p.set('riskLevel', f.riskLevel);
  if (f.assessmentStatus) p.set('assessmentStatus', f.assessmentStatus);
  if (f.isBookmarked) p.set('isBookmarked', 'true');
  if (f.dateFrom) p.set('dateFrom', f.dateFrom);
  if (f.dateTo) p.set('dateTo', f.dateTo);
  if (f.page) p.set('page', String(f.page));
  if (f.limit) p.set('limit', String(f.limit));
  if (f.sortBy) p.set('sortBy', f.sortBy);
  return p.toString();
}

export function useHistory(): UseHistoryResult {
  const [records, setRecords] = useState<HistoryScanRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<HistoryFilters>(DEFAULT_FILTERS);
  const abortRef = useRef<AbortController | null>(null);

  const fetchHistory = useCallback((f: HistoryFilters) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const qs = buildQueryString(f);
    return fetch(`/api/history?${qs}`, {
      cache: 'no-store',
      signal: ctrl.signal,
    })
      .then(async (res) => {
        if (ctrl.signal.aborted) return;
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error?.message ?? 'Unable to load assessment history.');
          return;
        }
        setError(null);
        setRecords(json.data ?? []);
        setTotal(json.total ?? json.data?.length ?? 0);
      })
      .catch((e: unknown) => {
        if (e instanceof Error && e.name === 'AbortError') return;
        setError('Network error while loading history.');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    void fetchHistory(filters);
    return () => abortRef.current?.abort();
  }, [filters, fetchHistory]);

  const setFilters = useCallback((partial: Partial<HistoryFilters>) => {
    setLoading(true);
    setFiltersState((prev) => ({ ...prev, ...partial, page: partial.page ?? 1 }));
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    void fetchHistory(filters);
  }, [filters, fetchHistory]);

  const deleteRecord = useCallback(async (id: string): Promise<boolean> => {
    const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setTotal((t) => Math.max(0, t - 1));
      return true;
    }
    return false;
  }, []);

  const bulkDelete = useCallback(async (ids: string[]): Promise<boolean> => {
    const res = await fetch('/api/history/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      const idSet = new Set(ids);
      setRecords((prev) => prev.filter((r) => !idSet.has(r.id)));
      setTotal((t) => Math.max(0, t - ids.length));
      return true;
    }
    return false;
  }, []);

  const deleteAll = useCallback(async (): Promise<boolean> => {
    const res = await fetch('/api/history/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmDeleteAll: 'DELETE_ALL_HISTORY' }),
    });
    if (res.ok) {
      setRecords([]);
      setTotal(0);
      return true;
    }
    return false;
  }, []);

  const toggleBookmark = useCallback(async (id: string, next: boolean): Promise<boolean> => {
    const res = await fetch(`/api/history/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isBookmarked: next }),
    });
    if (res.ok) {
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, isBookmarked: next } : r)),
      );
      return true;
    }
    return false;
  }, []);

  const renameRecord = useCallback(async (id: string, title: string): Promise<boolean> => {
    const res = await fetch(`/api/history/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (res.ok) {
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, title } : r)),
      );
      return true;
    }
    return false;
  }, []);

  return {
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
  };
}
