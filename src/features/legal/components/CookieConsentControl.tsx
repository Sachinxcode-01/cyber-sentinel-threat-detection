'use client';

import { useEffect, useState } from 'react';
import { Check, Cookie, RotateCcw } from 'lucide-react';
import { useComplianceStore } from '@/stores/compliance-store';

export function CookieConsentControl() {
  const {
    hydrated,
    hydrate,
    bannerDismissed,
    cookiePreferences,
    updatedAt,
    acceptAllCookies,
    rejectNonEssentialCookies,
    saveCookiePreferences,
  } = useComplianceStore();

  const [draftPreferences, setDraftPreferences] = useState<boolean | null>(null);
  const [draftDiagnostics, setDraftDiagnostics] = useState<boolean | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const preferences = draftPreferences ?? cookiePreferences.preferences;
  const diagnostics = draftDiagnostics ?? cookiePreferences.diagnostics;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const notifySaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section
      aria-label="Cookie and Storage Consent Controls"
      className="cs-card border-[#1E3B3E] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cookie className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="cs-card-title text-[#FBFBFB]">Interactive Cookie &amp; Storage Preferences</h3>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          {!hydrated
            ? 'Loading…'
            : bannerDismissed
              ? cookiePreferences.preferences || cookiePreferences.diagnostics
                ? 'Custom / Opted-In'
                : 'Essential Only'
              : 'Default (Essential Only)'}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Strictly Necessary Runtime State</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              In-memory session stores required for local scanning and navigation. Cannot be disabled.
            </p>
          </div>
          <span className="cs-mono-meta shrink-0 rounded border border-[#1E3B3E] bg-[#132728] px-2 py-0.5 text-[10px] text-[#37E5DB]">
            Always Active
          </span>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3 hover:border-[#244145]">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Workspace UI Preferences</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              Optional storage of non-sensitive workspace preferences across visits.
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences}
            onChange={(e) => setDraftPreferences(e.target.checked)}
            aria-label="Enable Workspace UI Preferences storage"
            className="mt-1 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3 hover:border-[#244145]">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Anonymous Reliability Diagnostics</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              Optional non-identifying client diagnostic preference (zero tracking or ad cookies).
            </p>
          </div>
          <input
            type="checkbox"
            checked={diagnostics}
            onChange={(e) => setDraftDiagnostics(e.target.checked)}
            aria-label="Enable Anonymous Reliability Diagnostics"
            className="mt-1 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            saveCookiePreferences({ preferences, diagnostics });
            setDraftPreferences(null);
            setDraftDiagnostics(null);
            notifySaved();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save Preferences</span>
        </button>
        <button
          type="button"
          onClick={() => {
            acceptAllCookies();
            setDraftPreferences(null);
            setDraftDiagnostics(null);
            notifySaved();
          }}
          className="rounded-lg border border-[#1E3B3E] bg-[#132728] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537]"
        >
          Accept Optional
        </button>
        <button
          type="button"
          onClick={() => {
            rejectNonEssentialCookies();
            setDraftPreferences(null);
            setDraftDiagnostics(null);
            notifySaved();
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-1.5 text-[11.5px] text-[#B8C0C1] transition-colors hover:text-[#FBFBFB]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Essential Only</span>
        </button>
        {savedNotice && (
          <span className="cs-mono-meta text-[11px] text-[#37E5DB]" role="status">
            Preferences saved
          </span>
        )}
      </div>

      {updatedAt && (
        <p className="cs-mono-meta mt-2.5 text-[10px] text-[#8A9496]">
          Last updated: {new Date(updatedAt).toLocaleString()}
        </p>
      )}
    </section>
  );
}
