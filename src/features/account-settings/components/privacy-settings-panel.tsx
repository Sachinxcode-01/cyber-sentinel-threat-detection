'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { updateUserPreferencesAction } from '@/features/account-settings/actions/settings.actions';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';
import { trackEvent } from '@/lib/analytics';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

interface PrivacySettingsPanelProps {
  profile: UserProfileViewData;
}

export function PrivacySettingsPanel({ profile }: PrivacySettingsPanelProps) {
  const scans = useSessionScanStore((s) => s.scans);
  const resetSession = useSessionScanStore((s) => s.resetSession);

  const {
    hydrated,
    hydrate,
    cookiePreferences,
    cloudHistorySyncConsent,
    setCloudHistorySyncConsent,
    acceptAllCookies,
    rejectNonEssentialCookies,
  } = useComplianceStore();

  const [extReputation, setExtReputation] = useState(profile.preferences.externalReputationConsent);
  const [savingPref, setSavingPref] = useState(false);
  const [prefNotice, setPrefNotice] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const analyticsEnabled = hydrated && cookiePreferences.diagnostics;

  const handleToggleExternalConsent = async (nextValue: boolean) => {
    setExtReputation(nextValue);
    setSavingPref(true);
    setPrefNotice(null);
    try {
      const outcome = await updateUserPreferencesAction({
        preferredLanguage: profile.preferences.preferredLanguage,
        reducedMotion: profile.preferences.reducedMotion,
        notificationsEnabled: profile.preferences.notificationsEnabled,
        externalReputationConsent: nextValue,
      });
      if (!outcome.ok) {
        setPrefNotice(outcome.message);
        return;
      }
      setPrefNotice('External reputation lookup preference saved.');
    } finally {
      setSavingPref(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="cs-card max-w-2xl p-5" aria-labelledby="privacy-local-heading">
        <div className="mb-2 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 id="privacy-local-heading" className="cs-card-title text-[14px]">
            Local-First Scan Processing
          </h2>
        </div>
        <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
          CyberSentinel runs heuristic phishing, digital arrest, and URL structure checks locally
          without saving raw message submissions. Cloud scan history sync requires explicit opt-in
          below and stores only redacted scan summaries and defanged URL previews.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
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
            Volatile Browser Memory Only (Default)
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
            Allow Sanitized Cloud History Sync
          </button>
        </div>
      </section>

      <section className="cs-card max-w-2xl p-5" aria-labelledby="privacy-reputation-heading">
        <h2 id="privacy-reputation-heading" className="cs-card-title mb-2 text-[14px]">
          External Reputation Lookup Consent
        </h2>
        <p className="mb-4 text-[12px] leading-relaxed text-[#9A9E9F]">
          External threat intelligence lookups (such as Google Safe Browsing or URLhaus) remain
          disabled by default until explicitly approved.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={savingPref}
            onClick={() => void handleToggleExternalConsent(false)}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              !extReputation
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Local Analysis Only (Default)
          </button>

          <button
            type="button"
            disabled={savingPref}
            onClick={() => void handleToggleExternalConsent(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              extReputation
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            {savingPref && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Allow Approved Reputation Lookups</span>
          </button>
        </div>

        {prefNotice && (
          <p role="status" className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[#37E5DB]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{prefNotice}</span>
          </p>
        )}
      </section>

      <section className="cs-card max-w-2xl p-5" aria-labelledby="privacy-cookies-heading">
        <h2 id="privacy-cookies-heading" className="cs-card-title mb-2 text-[14px]">
          Cookie &amp; Diagnostics Consent
        </h2>
        <p className="mb-4 text-[12px] text-[#9A9E9F]">
          Anonymous diagnostics never record submitted URLs or message contents. Review the{' '}
          <Link href="/privacy" className="text-[#19C0BA] hover:underline">
            Privacy Policy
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
            onClick={() => {
              acceptAllCookies();
              trackEvent('consent_updated', { analytics: true }, { bypassConsentCheck: true });
            }}
            className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors ${
              analyticsEnabled
                ? 'border-[#1E3B3E] bg-[#132728] text-[#2FE3DA]'
                : 'border-[#1C292B] bg-[#0B1113] text-[#9A9E9F] hover:text-[#FBFBFB]'
            }`}
          >
            Allow Anonymous Diagnostics
          </button>
        </div>
      </section>

      <section className="cs-card max-w-2xl p-5" aria-labelledby="privacy-local-reset-heading">
        <h2 id="privacy-local-reset-heading" className="cs-card-title mb-2 text-[14px]">
          Clear Current Local Analysis
        </h2>
        <p className="mb-3 text-[12px] text-[#9A9E9F]">
          Active in-memory scans in this browser tab:{' '}
          <span className="cs-mono-meta text-[#FBFBFB]">{scans.length}</span>.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={scans.length === 0}
            onClick={resetSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3.5 py-2 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D] disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Local Session Scans</span>
          </button>
          <Link
            href="/settings/account#delete-account"
            className="text-[12px] text-[#FCA5A5] underline-offset-2 hover:underline"
          >
            Delete CyberSentinel Account →
          </Link>
        </div>
      </section>
    </div>
  );
}
