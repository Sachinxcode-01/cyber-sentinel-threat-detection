'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PersonalAnalyticsSummary } from '@/core/history/types';

type DateRange = 'today' | '7d' | '30d' | '90d' | 'all';

interface UsePersonalAnalyticsResult {
  summary: PersonalAnalyticsSummary | null;
  loading: boolean;
  error: string | null;
  dateRange: DateRange;
  setDateRange: (r: DateRange) => void;
  refresh: () => void;
}

function rangeToParams(range: DateRange): { dateFrom?: string; dateTo?: string } {
  const now = new Date();
  const to = now.toISOString();
  if (range === 'all') return {};
  if (range === 'today') {
    const from = new Date(now);
    from.setUTCHours(0, 0, 0, 0);
    return { dateFrom: from.toISOString(), dateTo: to };
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() - days);
  return { dateFrom: from.toISOString(), dateTo: to };
}

export function usePersonalAnalytics(): UsePersonalAnalyticsResult {
  const [summary, setSummary] = useState<PersonalAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRangeState] = useState<DateRange>('30d');

  const setDateRange = useCallback((r: DateRange) => {
    setLoading(true);
    setDateRangeState(r);
  }, []);

  const fetchAnalytics = useCallback((range: DateRange) => {
    const params = rangeToParams(range);
    const qs = new URLSearchParams();
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);

    return fetch(`/api/personal-analytics?${qs.toString()}`, { cache: 'no-store' })
      .then((res) => res.json().then((json) => ({ res, json })))
      .then(({ res, json }) => {
        if (!res.ok || !json.success) {
          setError(json.error?.message ?? 'Unable to load analytics.');
          return;
        }
        setError(null);
        setSummary(json.data);
      })
      .catch(() => {
        setError('Network error while loading analytics.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    void fetchAnalytics(dateRange);
  }, [dateRange, fetchAnalytics]);

  const refresh = useCallback(() => {
    setLoading(true);
    void fetchAnalytics(dateRange);
  }, [dateRange, fetchAnalytics]);

  return { summary, loading, error, dateRange, setDateRange, refresh };
}
