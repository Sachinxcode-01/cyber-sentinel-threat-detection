'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Loader2, RotateCcw, Upload } from 'lucide-react';
import { updateUserPreferencesAction } from '@/features/account-settings/actions/settings.actions';
import { useAssistantLayoutStore } from '@/features/ai-assistant/stores/assistant-layout.store';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import {
  buildSessionBackupPayload,
  parseSessionBackupJson,
} from '@/lib/session-backup';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { SupportedLanguage } from '@/types/database.types';

interface PreferencesSettingsPanelProps {
  profile: UserProfileViewData;
}

export function PreferencesSettingsPanel({ profile }: PreferencesSettingsPanelProps) {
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
  const {
    hydrate,
    cookiePreferences,
    marketingConsent,
    saveCookiePreferences,
    updateMarketingConsent,
  } = useComplianceStore();

  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(
    profile.preferences.preferredLanguage,
  );
  const [reducedMotion, setReducedMotion] = useState(profile.preferences.reducedMotion);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile.preferences.notificationsEnabled,
  );
  const [saving, setSaving] = useState(false);
  const [prefStatus, setPrefStatus] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupNotice, setBackupNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const handleSaveAccountPreferences = async () => {
    setSaving(true);
    setPrefStatus(null);
    try {
      const outcome = await updateUserPreferencesAction({
        preferredLanguage,
        reducedMotion,
        notificationsEnabled,
        externalReputationConsent: profile.preferences.externalReputationConsent,
      });

      if (!outcome.ok) {
        setPrefStatus({ tone: 'error', text: outcome.message });
        return;
      }

      if (typeof document !== 'undefined') {
        document.documentElement.dataset.reducedMotion = String(reducedMotion);
        document.documentElement.lang = preferredLanguage;
      }

      setPrefStatus({ tone: 'success', text: 'Your preferences have been saved.' });
    } finally {
      setSaving(false);
    }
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

  const resetChatbotLayout = useAssistantLayoutStore((s) => s.resetLayout);
  const [chatbotLayoutResetDone, setChatbotLayoutResetDone] = useState(false);

  return (
    <div className="space-y-4">
      <section className="cs-card max-w-2xl p-5" aria-labelledby="pref-account-heading">
        <h2 id="pref-account-heading" className="cs-card-title mb-3 text-[14px]">
          Accessibility &amp; Interface Preferences
        </h2>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="pref-language"
              className="mb-1.5 block text-[11.5px] font-medium text-[#C5CDCE]"
            >
              Preferred language
            </label>
            <select
              id="pref-language"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
              className="cs-auth-input h-10 w-full max-w-xs rounded-lg border bg-[#070D0E] px-3 text-[12.5px] text-[#FBFBFB] focus:outline-none"
            >
              <option value="en">English (en)</option>
              <option value="hi">Hindi (hi)</option>
            </select>
          </div>

          <label className="flex items-start gap-2.5 text-[12px] text-[#C5CDCE]">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
            />
            <span>
              <strong className="font-medium text-[#FBFBFB]">Reduce interface motion</strong>
              <span className="block text-[11px] text-[#8A9496]">
                Minimizes GSAP entrance transitions and chart animations across your workspace.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-[12px] text-[#C5CDCE]">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[#233B3E] bg-[#070D0E] accent-[#19C0BA]"
            />
            <span>
              <strong className="font-medium text-[#FBFBFB]">In-app threat alert indicators</strong>
              <span className="block text-[11px] text-[#8A9496]">
                Show completed scan risk notifications in the Operations Center header bell menu.
              </span>
            </span>
          </label>

          {prefStatus && (
            <p
              role={prefStatus.tone === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-1.5 text-[11.5px] ${
                prefStatus.tone === 'error' ? 'text-[#FCA5A5]' : 'text-[#37E5DB]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{prefStatus.text}</span>
            </p>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAccountPreferences()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 text-[12px] font-medium text-[#37E5DB] hover:bg-[#183B3E] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Save Preferences</span>
          </button>
        </div>
      </section>

      <section className="cs-card max-w-2xl p-5" aria-labelledby="pref-datamode-heading">
        <h2 id="pref-datamode-heading" className="cs-card-title mb-2 text-[14px]">
          Dashboard Data Mode
        </h2>
        <p className="mb-4 text-[12px] text-[#9A9E9F]">
          Live Session mode starts at zero and updates strictly from completed scans. Sample Data
          mode displays clearly labeled illustrative figures.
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

      <section className="cs-card max-w-2xl p-5" aria-labelledby="pref-backup-heading">
        <h2 id="pref-backup-heading" className="cs-card-title mb-2 text-[14px]">
          Local Backup &amp; Restore
        </h2>
        <p className="mb-4 text-[12px] text-[#9A9E9F]">
          Export a local JSON backup of your workspace preferences, consent choices, and sanitized
          session summaries, or restore a previously saved backup file.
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

      <section className="cs-card max-w-2xl p-5" aria-labelledby="pref-assistant-layout-heading">
        <h2 id="pref-assistant-layout-heading" className="cs-card-title mb-2 text-[14px]">
          Floating AI Assistant Layout
        </h2>
        <p className="mb-4 text-[12px] text-[#9A9E9F]">
          Restore the floating CyberSentinel AI bubble position, window dimensions, and docking
          preferences back to default viewport coordinates.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const vp =
                typeof window !== 'undefined'
                  ? { width: window.innerWidth, height: window.innerHeight }
                  : { width: 1280, height: 800 };
              resetChatbotLayout(vp);
              setChatbotLayoutResetDone(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#2FE3DA] transition-colors hover:bg-[#193537]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Chatbot Layout</span>
          </button>
          {chatbotLayoutResetDone && (
            <span role="status" className="text-[11.5px] text-[#37E5DB]">
              Chatbot layout restored to defaults.
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
