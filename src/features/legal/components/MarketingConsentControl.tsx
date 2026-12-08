'use client';

import { useEffect, useState } from 'react';
import { Check, Mail, ShieldOff } from 'lucide-react';
import { useComplianceStore } from '@/stores/compliance-store';

export function MarketingConsentControl() {
  const {
    hydrated,
    hydrate,
    marketingConsent,
    updatedAt,
    updateMarketingConsent,
    withdrawMarketingConsent,
  } = useComplianceStore();

  const [draftSecurity, setDraftSecurity] = useState<boolean | null>(null);
  const [draftUpdates, setDraftUpdates] = useState<boolean | null>(null);
  const [draftBulletins, setDraftBulletins] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const securityAdvisories = draftSecurity ?? marketingConsent.securityAdvisories;
  const productUpdates = draftUpdates ?? marketingConsent.productUpdates;
  const researchBulletins = draftBulletins ?? marketingConsent.researchBulletins;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const anySelected = securityAdvisories || productUpdates || researchBulletins;

  const handleSave = () => {
    updateMarketingConsent({
      optedIn: anySelected,
      securityAdvisories,
      productUpdates,
      researchBulletins,
    });
    setDraftSecurity(null);
    setDraftUpdates(null);
    setDraftBulletins(null);
    setStatusMessage(
      anySelected
        ? 'Opt-in marketing preferences recorded.'
        : 'All marketing communications remain disabled.',
    );
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleWithdraw = () => {
    withdrawMarketingConsent();
    setDraftSecurity(null);
    setDraftUpdates(null);
    setDraftBulletins(null);
    setStatusMessage('Marketing consent withdrawn.');
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  return (
    <section
      aria-label="Marketing Consent Controls"
      className="cs-card border-[#1E3B3E] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="cs-card-title text-[#FBFBFB]">Opt-In Communication Preferences</h3>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          {!hydrated ? 'Loading…' : marketingConsent.optedIn ? 'Opted In' : 'Not Subscribed (Default)'}
        </span>
      </div>

      <p className="mb-3 text-[11.5px] leading-relaxed text-[#9A9E9F]">
        All marketing and advisory channels are disabled by default (GDPR Art. 7 unbundled opt-in).
        CyberSentinel does not collect email addresses in Public Guest Mode; preferences recorded here
        document your explicit browser-level consent state.
      </p>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3 hover:border-[#244145]">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Security Advisories &amp; Scam Alerts</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              Warnings on active phishing campaigns and digital arrest fraud patterns.
            </p>
          </div>
          <input
            type="checkbox"
            checked={securityAdvisories}
            onChange={(e) => setDraftSecurity(e.target.checked)}
            aria-label="Opt in to Security Advisories and Scam Alerts"
            className="mt-1 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3 hover:border-[#244145]">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Platform Feature Updates</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              Announcements about new detection engines and threat intelligence integrations.
            </p>
          </div>
          <input
            type="checkbox"
            checked={productUpdates}
            onChange={(e) => setDraftUpdates(e.target.checked)}
            aria-label="Opt in to Platform Feature Updates"
            className="mt-1 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#18292B] bg-[#081012] p-3 hover:border-[#244145]">
          <div>
            <p className="text-[12px] font-medium text-[#E6EBEB]">Awareness &amp; Research Bulletins</p>
            <p className="mt-0.5 text-[11px] text-[#8E9698]">
              Educational guides for citizens, students, and senior citizens.
            </p>
          </div>
          <input
            type="checkbox"
            checked={researchBulletins}
            onChange={(e) => setDraftBulletins(e.target.checked)}
            aria-label="Opt in to Awareness and Research Bulletins"
            className="mt-1 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save Consent Choice</span>
        </button>
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={!marketingConsent.optedIn && !anySelected}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-1.5 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] disabled:opacity-45"
        >
          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Withdraw All Marketing Consent</span>
        </button>
        {statusMessage && (
          <span className="cs-mono-meta text-[11px] text-[#37E5DB]" role="status">
            {statusMessage}
          </span>
        )}
      </div>

      {updatedAt && (
        <p className="cs-mono-meta mt-2.5 text-[10px] text-[#8A9496]">
          Consent record timestamp: {new Date(updatedAt).toLocaleString()}
        </p>
      )}
    </section>
  );
}
