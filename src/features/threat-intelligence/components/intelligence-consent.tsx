'use client';

import { ShieldCheck, ShieldAlert, XCircle } from 'lucide-react';
import {
  REPUTATION_PROVIDER_IDS,
  type ReputationProviderId,
} from '@/core/security/validation';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';

interface IntelligenceConsentProps {
  defangedUrl: string;
  selectedProviders: ReputationProviderId[];
  onToggleProvider: (id: ReputationProviderId) => void;
  providerStatuses: ProviderStatusMetadata[];
  onApprove: () => void;
  onDecline: () => void;
  isLoading?: boolean;
}

const PROVIDER_DISCLOSURES: Record<
  ReputationProviderId,
  { title: string; shared: string; purpose: string }
> = {
  'google-safe-browsing': {
    title: 'Google Safe Browsing (v5 Hash-Prefix)',
    shared: '4-byte SHA-256 hash prefixes of canonicalized host-suffix/path-prefix expressions',
    purpose: 'Check against known malware, social engineering, and unwanted software lists',
  },
  urlhaus: {
    title: 'abuse.ch URLhaus (Read-Only)',
    shared: 'Sanitized URL string submitted to URLhaus /v1/url/ lookup API',
    purpose: 'Check whether the URL is listed for active malware distribution',
  },
  virustotal: {
    title: 'VirusTotal v3 (Read-Only)',
    shared: 'Base64url-encoded URL identifier queried against existing VirusTotal reports',
    purpose: 'Correlate existing multi-engine malicious and suspicious verdicts',
  },
  'alienvault-otx': {
    title: 'AlienVault OTX (Read-Only)',
    shared: 'Sanitized URL indicator queried against OTX threat pulse records',
    purpose: 'Check community and analyst threat intelligence pulses with allowlist filtering',
  },
};

export function IntelligenceConsent({
  defangedUrl,
  selectedProviders,
  onToggleProvider,
  providerStatuses,
  onApprove,
  onDecline,
  isLoading = false,
}: IntelligenceConsentProps) {
  return (
    <section
      role="region"
      aria-label="External Threat Intelligence Consent"
      className="cs-card border-[#1E4448] bg-[#081316] p-4"
    >
      <div className="mb-2.5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#37E5DB]" aria-hidden="true" />
          <h2 className="cs-card-title text-[#FBFBFB]">
            Optional External Threat Intelligence Consent
          </h2>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          Local Scan Complete
        </span>
      </div>

      <p className="text-[12px] leading-relaxed text-[#B8C0C1]">
        Local URL analysis is complete. Before transmitting lookup data to external reputation
        providers, review what will be shared for{' '}
        <span className="cs-mono-meta break-all text-[#37E5DB]">{defangedUrl}</span>:
      </p>

      <div className="mt-3 space-y-2">
        {REPUTATION_PROVIDER_IDS.map((id) => {
          const info = PROVIDER_DISCLOSURES[id];
          const statusMeta = providerStatuses.find((p) => p.providerId === id);
          const checked = selectedProviders.includes(id);

          return (
            <label
              key={id}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#18292B] bg-[#0A1417] p-2.5 text-[11.5px] transition-colors hover:border-[#244145]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleProvider(id)}
                disabled={isLoading}
                className="mt-0.5 h-3.5 w-3.5 accent-[#19C0BA]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-medium text-[#E6EBEB]">{info.title}</span>
                  <span className="cs-mono-meta text-[10px] text-[#7D8587]">
                    {statusMeta
                      ? statusMeta.availabilityState === 'configured'
                        ? 'Server Configured'
                        : statusMeta.availabilityState === 'not-configured'
                          ? 'Not Configured on Server'
                          : 'Disabled on Server'
                      : 'Server Status Pending'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#9A9E9F]">
                  <strong className="font-medium text-[#C5CDCE]">Shared:</strong> {info.shared}
                </p>
                <p className="text-[11px] text-[#7D8587]">
                  <strong className="font-medium text-[#9A9E9F]">Purpose:</strong> {info.purpose}
                </p>
              </div>
            </label>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-[#8E9698]">
        External checks are strictly optional. Submitted URLs may contain sensitive context;
        declining keeps all analysis local without penalty. Consent applies only to this lookup.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onApprove}
          disabled={isLoading || selectedProviders.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#19C0BA] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:ring-2 focus-visible:ring-[#37E5DB] focus-visible:outline-none disabled:opacity-50"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isLoading ? 'Checking Reputation...' : 'Approve & Check Reputation'}</span>
        </button>

        <button
          type="button"
          onClick={onDecline}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0C191B] px-3 py-1.5 text-[11.5px] font-medium text-[#C5CDCE] transition-colors hover:border-[#2E585D] hover:text-[#FBFBFB] focus-visible:ring-2 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
        >
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Keep Local Only (Decline)</span>
        </button>
      </div>
    </section>
  );
}
