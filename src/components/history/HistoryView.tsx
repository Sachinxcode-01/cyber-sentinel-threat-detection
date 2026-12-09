'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Cloud, LogIn, RefreshCw, Trash2 } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { RiskBadge } from '@/components/risk/risk-badge';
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

  const activeCloudRecords = user ? cloudRecords : [];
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

  const sessionScanIds = new Set(scans.map((s) => s.result.scanId));
  const archivedCloudOnly = activeCloudRecords.filter((rec) => !sessionScanIds.has(rec.scanId));

  return (
    <WorkspacePlaceholder
      title="Session Scan History"
      description="Inspect completed assessments in memory or sync sanitized summaries via Supabase."
      phaseTarget={user ? 'Supabase Sync Enabled · RLS Protected' : 'In-Memory Only · Guest Mode'}
    >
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
          <section className="cs-card p-6 text-center">
            <p className="text-[13px] font-medium text-[#E6EBEB]">No completed scans in this session</p>
            <p className="mt-1 text-[12px] text-[#9A9E9F]">
              Run an assessment in the Unified Threat Scanner to inspect evidence and session metrics.
            </p>
            <Link
              href="/scan"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
            >
              <span>Open Unified Scanner</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="space-y-2.5">
            {scans.map(({ result }) => (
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
                    {user && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#1B3A3C] bg-[#102627] px-1.5 py-0.5 text-[10px] text-[#19C0BA]">
                        <Cloud className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Synced</span>
                      </span>
                    )}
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

            {archivedCloudOnly.map((record) => (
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
        )}
      </div>
    </WorkspacePlaceholder>
  );
}
