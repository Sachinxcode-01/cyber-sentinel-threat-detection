'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import gsap from 'gsap';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { RETENTION_OPTIONS, isValidRetentionDays } from '@/core/history/retention-policy';
import type { RetentionDays } from '@/core/history/types';
import { DeleteScanDialog } from '@/features/scan-history/components/DeleteScanDialog';

interface DataOverview {
  totalScans: number;
  bookmarkedCount: number;
  collections: number;
}

export function PrivacyCentreWorkspace() {
  const { user } = useSupabaseAuth();
  const {
    hydrated,
    hydrate,
    cloudHistorySyncConsent,
    setCloudHistorySyncConsent,
  } = useComplianceStore();

  const [overview, setOverview] = useState<DataOverview | null>(null);
  const [retention, setRetention] = useState<RetentionDays>(90);
  const [retentionSaving, setRetentionSaving] = useState(false);
  const [retentionError, setRetentionError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => { hydrate(); }, [hydrate]);

  useEffect(() => {
    if (!user) return;
    void (async () => {
      const [historyRes, collectionsRes, prefsRes] = await Promise.all([
        fetch('/api/personal-analytics?limit=1', { cache: 'no-store' }),
        fetch('/api/collections', { cache: 'no-store' }),
        fetch('/api/account/preferences', { cache: 'no-store' }),
      ]);
      const [analytics, collections, prefs] = await Promise.all([
        historyRes.json(),
        collectionsRes.json(),
        prefsRes.json().catch(() => null),
      ]);
      setOverview({
        totalScans: analytics?.data?.totalScans ?? 0,
        bookmarkedCount: analytics?.data?.bookmarkedCount ?? 0,
        collections: collections?.data?.length ?? 0,
      });
      // Load the persisted retention preference so the selector reflects
      // the policy actually applied to new assessments.
      if (prefsRes.ok && isValidRetentionDays(prefs?.data?.retentionDays)) {
        setRetention(prefs.data.retentionDays);
      }
    })();
  }, [user]);

  const handleRetentionChange = async (value: RetentionDays) => {
    const previous = retention;
    setRetention(value);
    setRetentionSaving(true);
    setRetentionError(null);
    try {
      const res = await fetch('/api/account/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ retentionDays: value }),
      });
      if (!res.ok) {
        setRetention(previous);
        setRetentionError('Could not save the retention preference. Please try again.');
      }
    } catch {
      setRetention(previous);
      setRetentionError('Could not save the retention preference. Please try again.');
    } finally {
      setRetentionSaving(false);
    }
  };

  useEffect(() => {
    if (prefersReducedMotion || !panelRef.current) return;
    const sections = panelRef.current.querySelectorAll('[data-section]');
    gsap.fromTo(
      sections,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.3, stagger: 0.08, ease: 'power2.out', clearProps: 'transform,opacity' },
    );
  }, [hydrated, prefersReducedMotion]);

  const handleExport = async () => {
    setExporting(true);
    setExportDone(false);
    try {
      const res = await fetch('/api/account/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cybersentinel-data-export-${Date.now()}.json`;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportDone(true);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleteError(null);
    try {
      const res = await fetch('/api/history/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmDeleteAll: 'DELETE_ALL_HISTORY' }),
      });
      if (!res.ok) {
        // Keep the displayed counts and the confirmation dialog open so
        // the user can retry; only a successful deletion clears them.
        setDeleteError('Deletion failed. Your history has not been removed.');
        return;
      }
      setOverview((prev) => prev ? { ...prev, totalScans: 0, bookmarkedCount: 0 } : prev);
      setShowDeleteAll(false);
    } catch {
      setDeleteError('Deletion failed. Your history has not been removed.');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 text-center">
        <Shield className="mx-auto mb-3 h-10 w-10 text-[#5A6468]" aria-hidden="true" />
        <p className="text-[13.5px] font-medium text-[#E6EBEB]">Sign in to manage your privacy settings</p>
        <p className="mt-1 text-[12px] text-[#5A6468]">Guest sessions are transient — no data is stored.</p>
        <Link
          href="/login?next=/settings/privacy"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12.5px] font-medium text-[#37E5DB] hover:bg-[#193537]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div ref={panelRef} className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:px-6">
      {/* Data overview */}
      <section data-section className="cs-card p-5" aria-labelledby="privacy-overview-heading">
        <h2 id="privacy-overview-heading" className="cs-card-title mb-3">Data Overview</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Saved Assessments', value: overview?.totalScans ?? '—' },
            { label: 'Bookmarked', value: overview?.bookmarkedCount ?? '—' },
            { label: 'Collections', value: overview?.collections ?? '—' },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg border border-[#1C292B] bg-[#070E10] p-3 text-center">
              <div className="text-[22px] font-bold text-[#FBFBFB]">{value}</div>
              <div className="mt-0.5 text-[10.5px] text-[#5A6468]">{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11.5px] text-[#5A6468]">
          Cloud storage only receives data when cloud history sync is enabled. Supabase infrastructure
          backups may retain data for a limited period after deletion.
        </p>
      </section>

      {/* Cloud history toggle */}
      <section data-section className="cs-card p-5" aria-labelledby="privacy-cloud-heading">
        <div className="mb-2 flex items-center gap-2">
          {cloudHistorySyncConsent ? (
            <Cloud className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          ) : (
            <CloudOff className="h-4 w-4 text-[#5A6468]" aria-hidden="true" />
          )}
          <h2 id="privacy-cloud-heading" className="cs-card-title">Cloud History Sync</h2>
        </div>
        <p className="mb-3 text-[12px] text-[#9A9E9F]">
          When enabled, sanitized assessment summaries are saved to your private Supabase database.
          Sensitive content (messages, URLs, screenshots) is not stored by default. You control your data.
        </p>
        <div className="flex gap-2.5">
          <button
            type="button"
            aria-pressed={!cloudHistorySyncConsent}
            onClick={() => setCloudHistorySyncConsent(false)}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              !cloudHistorySyncConsent
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Local Only (Default)
          </button>
          <button
            type="button"
            aria-pressed={cloudHistorySyncConsent}
            onClick={() => setCloudHistorySyncConsent(true)}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              cloudHistorySyncConsent
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Enable Cloud Sync
          </button>
        </div>
      </section>

      {/* Retention */}
      <section data-section className="cs-card p-5" aria-labelledby="privacy-retention-heading">
        <h2 id="privacy-retention-heading" className="cs-card-title mb-2">Data Retention</h2>
        <p className="mb-3 text-[12px] text-[#9A9E9F]">
          Choose how long new assessments are retained in cloud storage. Existing records are not automatically
          deleted when you shorten this period — use &quot;Delete All History&quot; to remove them.
        </p>
        <div className="flex flex-wrap gap-2">
          {RETENTION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={retention === opt.value}
              disabled={retentionSaving}
              onClick={() => void handleRetentionChange(opt.value)}
              className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                retention === opt.value
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-[#5A6468]">
          {RETENTION_OPTIONS.find((o) => o.value === retention)?.description}
        </p>
        {retentionSaving && (
          <p className="mt-1.5 text-[11px] text-[#9A9E9F]" role="status">Saving…</p>
        )}
        {retentionError && (
          <p className="mt-1.5 text-[11px] text-[#FCA5A5]" role="alert">
            {retentionError}
          </p>
        )}
      </section>

      {/* Data controls */}
      <section data-section className="cs-card p-5" aria-labelledby="privacy-controls-heading">
        <h2 id="privacy-controls-heading" className="cs-card-title mb-3">Personal Data Controls</h2>

        <div className="space-y-3">
          {/* Export */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1C292B] bg-[#070E10] p-3">
            <div>
              <p className="text-[12.5px] font-medium text-[#FBFBFB]">Download My Data</p>
              <p className="text-[11.5px] text-[#5A6468]">
                Export your profile, preferences, assessments and collections as JSON.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB] disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{exporting ? 'Exporting…' : 'Export'}</span>
            </button>
          </div>

          {exportDone && (
            <p className="flex items-center gap-1.5 text-[11.5px] text-[#37E5DB]" role="status">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Export downloaded. The file contains your stored assessments and profile metadata.
            </p>
          )}

          {/* View history */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1C292B] bg-[#070E10] p-3">
            <div>
              <p className="text-[12.5px] font-medium text-[#FBFBFB]">Manage Assessments</p>
              <p className="text-[11.5px] text-[#5A6468]">View, search, delete and organize saved assessments.</p>
            </div>
            <Link
              href="/history"
              className="rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
            >
              Open History
            </Link>
          </div>

          {/* Delete all */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#4A1C20] bg-[#2B1215]/40 p-3">
            <div>
              <p className="text-[12.5px] font-medium text-[#FCA5A5]">Delete All Assessment History</p>
              <p className="text-[11.5px] text-[#7A3030]">
                Permanently removes all {overview?.totalScans ?? 0} cloud assessments, bookmarks and collection memberships.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setShowDeleteAll(true);
              }}
              disabled={!overview || overview.totalScans === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete All</span>
            </button>
          </div>

          {/* Delete account */}
          <div className="pt-1">
            <Link
              href="/settings/account#delete-account"
              className="text-[12px] text-[#FCA5A5] underline-offset-2 hover:underline"
            >
              <ShieldAlert className="inline h-3 w-3 mr-1" aria-hidden="true" />
              Delete CyberSentinel Account →
            </Link>
          </div>
        </div>
      </section>

      {/* Privacy explanation */}
      <section data-section className="cs-card p-5" aria-labelledby="privacy-info-heading">
        <h2 id="privacy-info-heading" className="cs-card-title mb-2">What Data CyberSentinel Stores</h2>
        <div className="space-y-2.5 text-[12px] text-[#9A9E9F]">
          <p><span className="text-[#6EE7B7] font-medium">On your device only:</span> Raw submitted messages, URL content, screenshots, camera frames, APK files. These are processed locally and never uploaded.</p>
          <p><span className="text-[#FDE68A] font-medium">In Supabase (opt-in):</span> Sanitized assessment summaries including risk score, threat categories, finding count, and redacted content preview.</p>
          <p><span className="text-[#9A9E9F] font-medium">External providers (opt-in):</span> URL domains may be sent to configured reputation providers (Google Safe Browsing, URLhaus) when you explicitly consent.</p>
          <p><span className="text-[#FCA5A5] font-medium">Never stored:</span> Passwords, banking details, OTPs, government ID numbers, unredacted QR payloads, complete email bodies.</p>
        </div>
      </section>

      {showDeleteAll && (
        <DeleteScanDialog
          count={overview?.totalScans ?? 0}
          deleteAll
          error={deleteError}
          onConfirm={() => void handleDeleteAll()}
          onCancel={() => {
            setDeleteError(null);
            setShowDeleteAll(false);
          }}
        />
      )}
    </div>
  );
}
