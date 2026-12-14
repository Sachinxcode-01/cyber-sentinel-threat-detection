'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, ChevronUp, Cloud, LogIn, RefreshCw, Search, Trash2 } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { InputType, RiskLevel } from '@/core/detection/types';
import type { ScanHistoryRecord } from '@/lib/supabase/history-schema';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

export function HistoryView() {
  const scans = useSessionScanStore((s) => s.scans);
  const selectScan = useSessionScanStore((s) => s.selectScan);
  const resetSession = useSessionScanStore((s) => s.resetSession);
  const { user, isLoading: authLoading } = useSupabaseAuth();
  const {
    hydrated: consentHydrated,
    hydrate: hydrateConsent,
    cloudHistorySyncConsent,
    setCloudHistorySyncConsent,
  } = useComplianceStore();

  useEffect(() => {
    hydrateConsent();
  }, [hydrateConsent]);

  const [cloudRecords, setCloudRecords] = useState<ScanHistoryRecord[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | InputType>('all');
  const [expandedArchiveId, setExpandedArchiveId] = useState<string | null>(null);

  const fetchCloudHistory = useCallback(async () => {
    const res = await fetch('/api/history', { cache: 'no-store' });
    const json = (await res.json()) as {
      success: boolean;
      data?: ScanHistoryRecord[];
      error?: { message?: string };
    };
    if (!res.ok || !json.success) {
      return { ok: false as const, error: json.error?.message ?? 'Unable to load synced scan history.' };
    }
    return { ok: true as const, data: json.data ?? [] };
  }, []);

  const loadCloudHistory = useCallback(async () => {
    if (!user) return;
    setCloudLoading(true);
    setCloudError(null);
    try {
      const outcome = await fetchCloudHistory();
      if (!outcome.ok) {
        setCloudError(outcome.error);
        return;
      }
      setCloudRecords(outcome.data);
    } catch {
      setCloudError('Network error while loading synced scan history.');
    } finally {
      setCloudLoading(false);
    }
  }, [user, fetchCloudHistory]);

  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;
    async function syncFromServer() {
      try {
        const outcome = await fetchCloudHistory();
        if (cancelled) return;
        if (!outcome.ok) {
          setCloudError(outcome.error);
          return;
        }
        setCloudError(null);
        setCloudRecords(outcome.data);
      } catch {
        if (!cancelled) {
          setCloudError('Network error while loading synced scan history.');
        }
      }
    }

    void syncFromServer();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, scans.length, fetchCloudHistory]);

  const activeCloudRecords = useMemo(() => (user ? cloudRecords : []), [user, cloudRecords]);
  const activeCloudError = user ? cloudError : null;

  const handleDeleteCloudItem = async (scanId: string) => {
    try {
      const res = await fetch(`/api/history?scanId=${encodeURIComponent(scanId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setCloudRecords((prev) => prev.filter((item) => item.scanId !== scanId));
      }
    } catch {
      setCloudError('Unable to delete synced record.');
    }
  };

  const handleClearCloudHistory = async () => {
    try {
      const res = await fetch('/api/history', { method: 'DELETE' });
      if (res.ok) {
        setCloudRecords([]);
      }
    } catch {
      setCloudError('Unable to clear synced history.');
    }
  };

  const sessionScanIds = useMemo(
    () => new Set(scans.map((s) => s.result.scanId)),
    [scans],
  );
  const archivedCloudOnly = useMemo(
    () => activeCloudRecords.filter((rec) => !sessionScanIds.has(rec.scanId)),
    [activeCloudRecords, sessionScanIds],
  );

  const filteredSessionScans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scans.filter(({ result }) => {
      if (riskFilter !== 'all' && result.riskLevel !== riskFilter) return false;
      if (typeFilter !== 'all' && result.inputType !== typeFilter) return false;
      if (!q) return true;
      return (
        result.analyzedContentPreview.toLowerCase().includes(q) ||
        result.categories.some((c) => c.toLowerCase().includes(q)) ||
        result.scanId.toLowerCase().includes(q)
      );
    });
  }, [scans, searchQuery, riskFilter, typeFilter]);

  const filteredArchivedCloud = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return archivedCloudOnly.filter((record) => {
      if (riskFilter !== 'all' && record.riskLevel !== riskFilter) return false;
      if (typeFilter !== 'all' && record.inputType !== typeFilter) return false;
      if (!q) return true;
      return (
        record.analyzedContentPreview.toLowerCase().includes(q) ||
        record.categories.some((c) => c.toLowerCase().includes(q)) ||
        record.scanId.toLowerCase().includes(q)
      );
    });
  }, [archivedCloudOnly, searchQuery, riskFilter, typeFilter]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 md:px-6">
      <PageHeader
        eyebrow={user ? 'Supabase Sync Ready · RLS Protected' : 'In-Memory Only · Guest Mode'}
        title="Scan History & Reports"
        description="Inspect completed assessments in browser memory or optionally sync sanitized summaries to your private account."
      />
      <div className="space-y-3">
        <section className="cs-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h2 className="cs-card-title">
              {user ? 'Synced Sanitized Scan History' : 'Privacy-First Session Memory'}
            </h2>
            <p className="mt-1 text-[12px] text-[#9A9E9F]">
              {user
                ? cloudHistorySyncConsent
                  ? 'Cloud history sync is enabled. Only redacted scan summaries and defanged URL previews are synced to your private Supabase Postgres history protected by Row Level Security.'
                  : 'Cloud history sync is paused by default. Scans stay in volatile browser memory until you opt in below.'
                : 'Completed scans are held strictly in volatile memory during this guest session. Sign in with Google or email to sync sanitized summaries across sessions.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && consentHydrated && (
              <button
                type="button"
                aria-pressed={cloudHistorySyncConsent}
                onClick={() => setCloudHistorySyncConsent(!cloudHistorySyncConsent)}
                className={
                  cloudHistorySyncConsent
                    ? 'inline-flex items-center gap-1.5 rounded-lg border border-[#19C0BA] bg-[#132728] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB]'
                    : 'inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] font-medium text-[#DDE4E4] hover:border-[#19C0BA]'
                }
              >
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {cloudHistorySyncConsent ? 'Cloud Sync: Enabled' : 'Enable Cloud Sync'}
                </span>
              </button>
            )}
            {!user && !authLoading && (
              <Link
                href="/login?next=/history"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#193537]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}

            {user && (
              <button
                type="button"
                onClick={() => void loadCloudHistory()}
                disabled={cloudLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] font-medium text-[#DDE4E4] hover:border-[#19C0BA] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${cloudLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh Sync</span>
              </button>
            )}

            {scans.length > 0 && (
              <button
                type="button"
                onClick={resetSession}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Session ({scans.length})</span>
              </button>
            )}

            {user && activeCloudRecords.length > 0 && (
              <button
                type="button"
                onClick={() => void handleClearCloudHistory()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Cloud ({activeCloudRecords.length})</span>
              </button>
            )}
          </div>
        </section>

        {activeCloudError && (
          <section className="rounded-lg border border-[#4A1C20] bg-[#2B1215]/70 p-3 text-[12px] text-[#FCA5A5]">
            {activeCloudError}
          </section>
        )}

        {scans.length === 0 && archivedCloudOnly.length === 0 ? (
          <EmptyState
            title="No completed scans in this session"
            description="Run an assessment in the Unified Threat Scanner to inspect evidence and session metrics."
            action={
              <Link
                href="/scan"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
              >
                <span>Open Unified Scanner</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {/* Search & Filters */}
            <section aria-label="Filter scan history" className="cs-card flex flex-wrap items-center gap-2.5 p-3">
              <div className="relative min-w-52 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8587]"
                  aria-hidden="true"
                />
                <label htmlFor="history-search" className="sr-only">
                  Search scan history
                </label>
                <input
                  id="history-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search preview, category, or scan ID..."
                  className="cs-auth-input h-9 w-full rounded-lg border bg-[#070D0E] pr-3 pl-8 text-[12px] text-[#FBFBFB] focus:outline-none"
                />
              </div>

              <label htmlFor="history-risk-filter" className="sr-only">
                Filter by risk level
              </label>
              <select
                id="history-risk-filter"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as 'all' | RiskLevel)}
                className="cs-auth-input h-9 rounded-lg border bg-[#070D0E] px-2.5 text-[11.5px] text-[#DDE4E4] focus:outline-none"
              >
                <option value="all">All Risk Levels</option>
                <option value="critical">Critical</option>
                <option value="high">High Risk</option>
                <option value="suspicious">Suspicious</option>
                <option value="caution">Caution</option>
                <option value="low">Low</option>
              </select>

              <label htmlFor="history-type-filter" className="sr-only">
                Filter by input type
              </label>
              <select
                id="history-type-filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | InputType)}
                className="cs-auth-input h-9 rounded-lg border bg-[#070D0E] px-2.5 text-[11.5px] text-[#DDE4E4] focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="url">URL</option>
                <option value="text">Text</option>
                <option value="mixed">Mixed</option>
                <option value="apk">APK / App</option>
              </select>
            </section>

            {filteredSessionScans.length === 0 && filteredArchivedCloud.length === 0 ? (
              <EmptyState
                title="No matching scan records"
                description="Try adjusting your search query or risk/type filters."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setRiskFilter('all');
                      setTypeFilter('all');
                    }}
                    className="rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132728]"
                  >
                    Clear Filters
                  </button>
                }
              />
            ) : (
              <>
                {/* Desktop Analytical Table */}
                <div className="cs-card hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-[12px]">
                    <thead className="border-b border-[#162325] bg-[#081012] text-[10.5px] tracking-wider text-[#7D8587] uppercase">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Risk &amp; Score</th>
                        <th className="px-4 py-2.5 font-medium">Type &amp; Findings</th>
                        <th className="px-4 py-2.5 font-medium">Sanitized Preview</th>
                        <th className="px-4 py-2.5 font-medium">Storage</th>
                        <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#132022]">
                      {filteredSessionScans.map(({ result }) => {
                        const targetHref = result.categories.includes('digital-arrest')
                          ? '/scan/digital-arrest'
                          : result.inputType === 'apk'
                            ? '/scan/application'
                            : result.channel === 'email'
                              ? '/scan/email'
                              : result.channel === 'sms'
                                ? '/scan/sms'
                                : result.channel === 'whatsapp'
                                  ? '/scan/whatsapp'
                                  : result.inputType === 'url'
                                    ? '/scan/url'
                                    : '/scan/phishing';
                        return (
                          <tr key={result.scanId} className="hover:bg-[#091214]">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <RiskBadge level={result.riskLevel} />
                                <span className="cs-mono-meta font-medium text-[#FBFBFB]">
                                  {result.riskScore}/100
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="cs-mono-meta text-[11px] uppercase text-[#9A9E9F]">
                                {result.inputType} · {result.findings.length}
                              </span>
                            </td>
                            <td className="max-w-xs px-4 py-3">
                              <p className="cs-mono-meta truncate text-[11.5px] text-[#C5CDCE]">
                                {result.analyzedContentPreview}
                              </p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="rounded border border-[#193335] bg-[#0B1618] px-1.5 py-0.5 text-[10px] text-[#19C0BA]">
                                {user && cloudHistorySyncConsent ? 'Session + Synced' : 'In-Memory'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <Link
                                href={targetHref}
                                onClick={() => selectScan(result.scanId)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#1E3B3E] bg-[#0D1E20] px-2.5 py-1 text-[11px] font-medium text-[#37E5DB] hover:bg-[#132728]"
                              >
                                <span>Inspect</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredArchivedCloud.map((record) => {
                        const expanded = expandedArchiveId === record.id;
                        return (
                          <tr key={record.id} className="hover:bg-[#091214]">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <RiskBadge level={record.riskLevel} />
                                <span className="cs-mono-meta font-medium text-[#FBFBFB]">
                                  {record.riskScore}/100
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="cs-mono-meta text-[11px] uppercase text-[#9A9E9F]">
                                {record.inputType} · {record.findingsCount}
                              </span>
                            </td>
                            <td className="max-w-xs px-4 py-3">
                              <p
                                className={
                                  expanded
                                    ? 'cs-mono-meta text-[11.5px] wrap-break-word text-[#C5CDCE]'
                                    : 'cs-mono-meta truncate text-[11.5px] text-[#C5CDCE]'
                                }
                              >
                                {record.analyzedContentPreview}
                              </p>
                              {expanded && (
                                <p className="mt-1 text-[10.5px] text-[#7D8587]">
                                  Categories: {record.categories.join(', ') || 'none'} · ID: {record.scanId}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 rounded border border-[#1B3A3C] bg-[#102627] px-1.5 py-0.5 text-[10px] text-[#19C0BA]">
                                <Cloud className="h-2.5 w-2.5" aria-hidden="true" />
                                <span>Cloud Archive</span>
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedArchiveId(expanded ? null : record.id)
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-[#1C292B] bg-[#0B1113] px-2 py-1 text-[11px] text-[#DDE4E4] hover:border-[#19C0BA]"
                                >
                                  <span>{expanded ? 'Less' : 'Details'}</span>
                                  {expanded ? (
                                    <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteCloudItem(record.scanId)}
                                  aria-label={`Delete cloud scan ${record.scanId}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#4A1C20] bg-[#2B1215] px-2 py-1 text-[11px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List */}
                <div className="space-y-2.5 md:hidden">
                  {filteredSessionScans.map(({ result }) => (
                    <article
                      key={result.scanId}
                      className="cs-card flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <RiskBadge level={result.riskLevel} />
                          <span className="cs-mono-meta text-[12px] font-medium text-[#FBFBFB]">
                            {result.riskScore} / 100
                          </span>
                          <span className="cs-mono-meta text-[10.5px] uppercase text-[#7D8587]">
                            {result.inputType} · {result.findings.length} findings
                          </span>
                        </div>
                        <p className="cs-mono-meta truncate text-[11.5px] text-[#B8C0C1]">
                          {result.analyzedContentPreview}
                        </p>
                      </div>

                      <Link
                        href={
                          result.categories.includes('digital-arrest')
                            ? '/scan/digital-arrest'
                            : result.inputType === 'apk'
                              ? '/scan/application'
                              : result.channel === 'email'
                                ? '/scan/email'
                                : result.channel === 'sms'
                                  ? '/scan/sms'
                                  : result.channel === 'whatsapp'
                                    ? '/scan/whatsapp'
                                    : result.inputType === 'url'
                                      ? '/scan/url'
                                      : '/scan/phishing'
                        }
                        onClick={() => selectScan(result.scanId)}
                        className="inline-flex items-center gap-1 rounded-[7px] border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132728]"
                      >
                        <span>Inspect Report</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </article>
                  ))}

                  {filteredArchivedCloud.map((record) => (
                    <article
                      key={record.id}
                      className="cs-card flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <RiskBadge level={record.riskLevel} />
                          <span className="cs-mono-meta text-[12px] font-medium text-[#FBFBFB]">
                            {record.riskScore} / 100
                          </span>
                          <span className="cs-mono-meta text-[10.5px] uppercase text-[#7D8587]">
                            {record.inputType} · {record.findingsCount} findings
                          </span>
                          <span className="inline-flex items-center gap-1 rounded border border-[#1B3A3C] bg-[#102627] px-1.5 py-0.5 text-[10px] text-[#19C0BA]">
                            <Cloud className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Cloud Archive</span>
                          </span>
                        </div>
                        <p className="cs-mono-meta truncate text-[11.5px] text-[#B8C0C1]">
                          {record.analyzedContentPreview}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleDeleteCloudItem(record.scanId)}
                        aria-label={`Delete cloud scan ${record.scanId}`}
                        className="inline-flex items-center gap-1 rounded-[7px] border border-[#4A1C20] bg-[#2B1215] px-2.5 py-1.5 text-[11px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
