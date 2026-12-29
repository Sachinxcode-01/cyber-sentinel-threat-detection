'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Globe2 } from 'lucide-react';
import {
  RULES_VERSION,
  SCORING_ENGINE_VERSION,
  SIGNAL_GROUP_LABELS,
} from '@/core/scoring/risk-weights';
import { IntelligenceActivity } from '@/features/threat-intelligence/components/intelligence-activity';
import { IntelligenceLimitations } from '@/features/threat-intelligence/components/intelligence-limitations';
import { IntelligenceOverview } from '@/features/threat-intelligence/components/intelligence-overview';
import { ProviderStatusCards } from '@/features/threat-intelligence/components/provider-status';
import {
  ThreatCategoryChart,
  type ThreatCategoryDatum,
} from '@/features/threat-intelligence/components/threat-category-chart';
import type { ProviderStatusMetadata } from '@/services/intelligence/providers/provider.interface';
import { useSessionScanStore } from '@/stores/session-scan.store';

export function IntelligenceDashboard() {
  const scans = useSessionScanStore((s) => s.scans);
  const intelligenceRecords = useSessionScanStore((s) => s.intelligenceRecords);
  const [providers, setProviders] = useState<ProviderStatusMetadata[]>([]);
  const [auxiliaryProviders, setAuxiliaryProviders] = useState<ProviderStatusMetadata[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/health', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            providers?: ProviderStatusMetadata[];
            auxiliaryProviders?: ProviderStatusMetadata[];
          } | null,
        ) => {
          if (active && data?.providers) {
            setProviders(data.providers);
          }
          if (active && data?.auxiliaryProviders) {
            setAuxiliaryProviders(data.auxiliaryProviders);
          }
        },
      )
      .catch(() => {
        // Keep empty list; UI handles gracefully
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });
    return () => {
      active = false;
    };
  }, [intelligenceRecords.length]);

  const urlScans = useMemo(
    () => scans.filter((s) => s.result.inputType === 'url' || s.result.urlDetails.length > 0),
    [scans],
  );

  const categoryData = useMemo<ThreatCategoryDatum[]>(() => {
    const counts = {
      'Phishing Listings': 0,
      'Malware Listings': 0,
      'Structural Warnings': 0,
      'Brand Impersonation': 0,
    };

    for (const entry of scans) {
      const r = entry.result;
      if (r.reputation?.providers) {
        for (const p of r.reputation.providers) {
          if (p.status !== 'listed') continue;
          for (const cat of p.threatCategories) {
            const lower = cat.toLowerCase();
            if (lower.includes('phish') || lower.includes('social')) {
              counts['Phishing Listings'] += 1;
            }
            if (
              lower.includes('malware') ||
              lower.includes('unwanted') ||
              lower.includes('harmful')
            ) {
              counts['Malware Listings'] += 1;
            }
          }
        }
      }

      if (r.urlAnalyses) {
        for (const ua of r.urlAnalyses) {
          if (ua.indicators.length > 0) {
            counts['Structural Warnings'] += 1;
          }
          if (ua.brandInfo.matches.length > 0) {
            counts['Brand Impersonation'] += 1;
          }
        }
      }
    }

    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([category, count]) => ({ category, count }));
  }, [scans]);

  const signalEntries = Object.entries(SIGNAL_GROUP_LABELS);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Operations Center</span>
        </Link>

        <Link
          href="/scan/url"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#132728]"
        >
          <span>Open URL Security Scanner</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Threat Intelligence</h1>
          <p className="cs-subtitle-page mt-1">
            Honest provider configuration status, consented session reputation checks, and
            explainable rule coverage.
          </p>
        </div>
        <span className="cs-mono-meta rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          Engine v{SCORING_ENGINE_VERSION.replace(/-phase\d+/i, '')} · Rules{' '}
          {RULES_VERSION.replace(/-phase\d+/i, '')}
        </span>
      </header>

      <IntelligenceOverview
        records={intelligenceRecords}
        providers={providers}
        totalUrlScans={urlScans.length}
      />

      <section aria-label="Intelligence Provider Status">
        <h2 className="cs-card-title mb-2.5">Provider Availability &amp; Scope</h2>
        <ProviderStatusCards providers={providers} isLoading={loadingProviders} />
      </section>

      {auxiliaryProviders.length > 0 && (
        <section aria-label="Deep-Scan and Telemetry Providers">
          <h2 className="cs-card-title mb-2.5">Deep-Scan &amp; Telemetry Providers</h2>
          <ProviderStatusCards providers={auxiliaryProviders} isLoading={false} />
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ThreatCategoryChart data={categoryData} />
        </div>

        <section
          aria-label="Geographic Attribution Policy"
          className="cs-card flex flex-col justify-between p-4 lg:col-span-5"
        >
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <h2 className="cs-card-title">Geographic Telemetry Policy</h2>
              </div>
              <span className="rounded border border-[#193335] bg-[#0B1618] px-1.5 py-0.5 text-[9.5px] text-[#9A9E9F]">
                No Inferred Geo
              </span>
            </div>
            <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
              CyberSentinel never infers attacker origin countries from domain suffixes (e.g.,{' '}
              <span className="cs-mono-meta text-[#C5CDCE]">.in</span>,{' '}
              <span className="cs-mono-meta text-[#C5CDCE]">.xyz</span>), URL text, or threat-list
              matches. The 3D Operations Center globe remains strictly reserved for explicitly
              labelled illustrative sample arcs.
            </p>
          </div>

          <div className="mt-3 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11px] text-[#7D8587]">
            Session reputation checks stay strictly in transient browser memory and reset on
            refresh.
          </div>
        </section>
      </div>

      <IntelligenceActivity records={intelligenceRecords} />

      <section aria-label="Signal Group Weight Caps" className="cs-card p-4">
        <h2 className="cs-card-title mb-3">Versioned Signal Group Caps (Heuristic &amp; Intel)</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {signalEntries.map(([key, meta]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-[7px] border border-[#182628] bg-[#081012] px-3 py-2 text-[11.5px]"
            >
              <span className="truncate text-[#C5CDCE]">{meta.label}</span>
              <span className="cs-mono-meta ml-2 shrink-0 text-[#37E5DB]">cap +{meta.cap}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="External Reputation Provider Setup" className="cs-card p-4">
        <h2 className="cs-card-title mb-2">Optional Provider Configuration</h2>
        <p className="mb-3 text-[12px] leading-relaxed text-[#9A9E9F]">
          External threat reputation checks are strictly optional and opt-in per scan. Local
          deterministic analysis works even when 0 external providers are configured. To enable
          live external reputation checks in self-hosted environments, configure server-only
          environment variables (never prefix API keys with <code className="cs-mono-meta">NEXT_PUBLIC_</code>):
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">Google Safe Browsing v5</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              GOOGLE_SAFE_BROWSING_ENABLED=true + GOOGLE_SAFE_BROWSING_API_KEY
            </p>
          </div>
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">abuse.ch URLhaus</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              URLHAUS_ENABLED=true + URLHAUS_AUTH_KEY
            </p>
          </div>
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">VirusTotal (URL &amp; File Hash)</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              FILE_REPUTATION_ENABLED=true + VIRUSTOTAL_API_KEY
            </p>
          </div>
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">AlienVault OTX</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              ALIENVAULT_OTX_API_KEY
            </p>
          </div>
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">abuse.ch MalwareBazaar</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              MALWAREBAZAAR_AUTH_KEY (or URLHAUS_AUTH_KEY)
            </p>
          </div>
          <div className="rounded-[7px] border border-[#182628] bg-[#081012] p-2.5">
            <p className="font-medium text-[#E6EBEB]">Chainabuse Crypto Reports</p>
            <p className="cs-mono-meta mt-1 text-[#7D8587]">
              CHAINABUSE_API_KEY
            </p>
          </div>
        </div>
      </section>

      <IntelligenceLimitations />
    </div>
  );
}
