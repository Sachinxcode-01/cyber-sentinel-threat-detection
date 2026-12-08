'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Download, Upload } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { trackEvent } from '@/lib/analytics';
import {
  buildSessionBackupPayload,
  parseSessionBackupJson,
} from '@/lib/session-backup';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function SettingsView() {
  const {
    dataMode,
    setDataMode,
    region,
    setRegion,
    category,
    setCategory,
    timeRange,
    setTimeRange,
  } = useWorkspaceStore();
  const scans = useSessionScanStore((s) => s.scans);
  const resetSession = useSessionScanStore((s) => s.resetSession);
  const {
    hydrated,
    hydrate,
    cookiePreferences,
    marketingConsent,
    acceptAllCookies,
    rejectNonEssentialCookies,
    saveCookiePreferences,
    updateMarketingConsent,
  } = useComplianceStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupNotice, setBackupNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const analyticsEnabled = hydrated && cookiePreferences.diagnostics;

  const handleEnableAnalytics = () => {
    acceptAllCookies();
    trackEvent('consent_updated', { analytics: true }, { bypassConsentCheck: true });
  };

  const handleExportBackup = () => {
    const payload = buildSessionBackupPayload({
      workspace: { dataMode, region, category, timeRange },
      consent: { cookiePreferences, marketingConsent },
      scans,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cybersentinel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupNotice({
      tone: 'success',
      text: `Exported local preferences and ${payload.sanitizedScans.length} sanitized scan summaries.`,
    });
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSessionBackupJson(text);
      if (!parsed.ok) {
        setBackupNotice({ tone: 'error', text: parsed.error });
        return;
      }
      setDataMode(parsed.data.workspace.dataMode);
      setRegion(parsed.data.workspace.region);
      setCategory(parsed.data.workspace.category);
      setTimeRange(parsed.data.workspace.timeRange);
      saveCookiePreferences({
        preferences: parsed.data.consent.cookiePreferences.preferences,
        diagnostics: parsed.data.consent.cookiePreferences.diagnostics,
      });
      updateMarketingConsent(parsed.data.consent.marketingConsent);
      setBackupNotice({
        tone: 'success',
        text: `Restored workspace filters and consent settings from backup (${parsed.data.sanitizedScans.length} scan summaries archived).`,
      });
    } catch {
      setBackupNotice({ tone: 'error', text: 'Unable to read the selected backup file.' });
    }
  };

  return (
    <WorkspacePlaceholder
      title="Workspace Settings"
      description="Configure dashboard operating mode, privacy consent, and transient session memory."
      phaseTarget="Privacy & Telemetry Controls"
    >
      <div className="space-y-3">
        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Dashboard Data Mode</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            Live Session mode starts at zero and updates strictly from completed scans in this
            browser tab. Sample Data mode displays clearly labeled illustrative demonstration figures.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setDataMode('live')}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                dataMode !== 'sample'
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Live Session (In-Memory)
            </button>

            <button
              type="button"
              onClick={() => setDataMode('sample')}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                dataMode === 'sample'
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Sample Data (Demo Mode)
            </button>
          </div>
        </section>

        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Cookie &amp; Analytics Consent</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            Anonymous product diagnostics &amp; analytics are opt-in only and never capture URLs,
            message text, or personal details. Review our{' '}
            <Link href="/privacy" className="text-[#19C0BA] hover:underline">
              Privacy Policy
            </Link>{' '}
            or{' '}
            <Link href="/legal/cookie-consent" className="text-[#19C0BA] hover:underline">
              Cookie Policy
            </Link>
            .
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={rejectNonEssentialCookies}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                !analyticsEnabled
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Essential Storage Only
            </button>

            <button
              type="button"
              onClick={handleEnableAnalytics}
              className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                analyticsEnabled
                  ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                  : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
              }`}
            >
              Allow Anonymous Analytics
            </button>
          </div>
        </section>

        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Transient Memory &amp; Reset</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            Active in-memory scans: <span className="cs-mono-meta text-[#FBFBFB]">{scans.length}</span>.
            Nothing is persisted across browser reloads.
          </p>
          <button
            type="button"
            disabled={scans.length === 0}
            onClick={resetSession}
            className="rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3.5 py-2 text-[12px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] disabled:opacity-45"
          >
            Clear All Session Scans
          </button>
        </section>

        <section className="cs-card max-w-2xl p-5">
          <h2 className="cs-card-title mb-2">Local Backup &amp; Restore</h2>
          <p className="mb-4 text-[12px] text-[#9A9E9F]">
            CyberSentinel stores zero user scan data on servers. Export a local JSON backup of your
            workspace preferences, consent choices, and redacted session summaries, or restore a
            previously saved backup file.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#2FE3DA] transition-colors hover:bg-[#193537]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Backup JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3.5 py-2 text-[12px] font-medium text-[#E6EBEB] transition-colors hover:border-[#2A4246] hover:text-[#37E5DB]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore from Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              aria-label="Restore CyberSentinel backup JSON file"
              className="sr-only"
            />
          </div>
          {backupNotice && (
            <p
              role={backupNotice.tone === 'error' ? 'alert' : 'status'}
              className={`mt-3 text-[11.5px] ${
                backupNotice.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]'
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
