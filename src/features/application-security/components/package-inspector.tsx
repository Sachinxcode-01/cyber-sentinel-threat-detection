'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, Layers, ShieldAlert } from 'lucide-react';
import type {
  ApkStaticMetadata,
  ComponentInspectionSummary,
  PackageIdentityAssessment,
} from '@/core/application/types';
import { RiskBadge } from '@/components/risk/risk-badge';

interface PackageInspectorProps {
  apkMetadata: ApkStaticMetadata | null;
  identity: PackageIdentityAssessment | null;
}

export function PackageInspector({ apkMetadata, identity }: PackageInspectorProps) {
  const [componentsOpen, setComponentsOpen] = useState(false);
  const comps: ComponentInspectionSummary | null = apkMetadata?.components ?? null;

  return (
    <section aria-label="Package identity and components inspector" className="cs-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="cs-card-title">Package Identity &amp; Declared Components</h3>
        </div>
        {identity && (
          <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-2 py-0.5 text-[10px] uppercase text-[#37E5DB]">
            {identity.status.replace(/-/g, ' ')}
          </span>
        )}
      </div>

      {/* Package Identity Assessment */}
      {identity && (
        <div className="space-y-2 rounded-lg border border-[#162527] bg-[#070E10] p-3 text-[11.5px]">
          {identity.matchedReference && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[#D2DADB]">
                Matched Reference:{' '}
                <strong className="text-[#FBFBFB]">{identity.matchedReference.appName}</strong> (
                {identity.matchedReference.organization})
              </p>
              <a
                href={identity.matchedReference.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[#37E5DB] hover:underline"
              >
                <span>Official Listing</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          )}

          {identity.impersonationSignals.length > 0 ? (
            <ul className="space-y-1.5">
              {identity.impersonationSignals.map((sig) => (
                <li
                  key={sig.id}
                  className="rounded border border-[#3D1C22] bg-[#190B0E] p-2.5 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#FCA5A5]">{sig.title}</span>
                    <RiskBadge level={sig.severity} />
                  </div>
                  <p className="mt-1 text-[#C5CDCE]">{sig.explanation}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#9A9E9F]">
              No impersonation mismatch flagged from available package metadata. Note: a package
              identifier alone never confirms publisher authenticity.
            </p>
          )}
        </div>
      )}

      {/* Application Manifest Flags & Component Summary */}
      {apkMetadata && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5 text-[10.5px]">
            <span className="cs-mono-meta rounded border border-[#1B2D30] bg-[#081012] px-2 py-0.5 text-[#C5CDCE]">
              debuggable: {String(apkMetadata.applicationFlags.debuggable ?? 'unspecified')}
            </span>
            <span className="cs-mono-meta rounded border border-[#1B2D30] bg-[#081012] px-2 py-0.5 text-[#C5CDCE]">
              allowBackup: {String(apkMetadata.applicationFlags.allowBackup ?? 'unspecified')}
            </span>
            <span className="cs-mono-meta rounded border border-[#1B2D30] bg-[#081012] px-2 py-0.5 text-[#C5CDCE]">
              cleartextTraffic:{' '}
              {String(apkMetadata.applicationFlags.usesCleartextTraffic ?? 'unspecified')}
            </span>
          </div>

          {comps && (
            <div className="rounded-lg border border-[#162527] bg-[#070E10] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11.5px] text-[#D2DADB]">
                  <span>
                    <strong className="text-[#FBFBFB]">{comps.totalComponents}</strong> declared
                    components ({comps.activities.length} activities · {comps.services.length}{' '}
                    services · {comps.receivers.length} receivers · {comps.providers.length}{' '}
                    providers)
                  </span>
                  <p className="mt-0.5 text-[10.5px] text-[#8A9496]">
                    {comps.exportedCount} exported ({comps.unprotectedExportedCount} without
                    explicit permission guard). Exported declarations alone do not establish
                    exploitability.
                  </p>
                </div>

                {comps.totalComponents > 0 && (
                  <button
                    type="button"
                    aria-expanded={componentsOpen}
                    onClick={() => setComponentsOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded border border-[#1E3B3E] bg-[#0D1E20] px-2.5 py-1 text-[11px] font-medium text-[#37E5DB] hover:bg-[#132728]"
                  >
                    {componentsOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{componentsOpen ? 'Hide Components' : 'Inspect Components'}</span>
                  </button>
                )}
              </div>

              {(comps.accessibilityServices.length > 0 || comps.deviceAdminReceivers.length > 0) && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px]">
                  {comps.accessibilityServices.map((s) => (
                    <span
                      key={s.name}
                      className="inline-flex items-center gap-1 rounded border border-[#4A1C20] bg-[#2B1215] px-2 py-0.5 text-[#FCA5A5]"
                    >
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      <span>Accessibility Service: {s.name}</span>
                    </span>
                  ))}
                  {comps.deviceAdminReceivers.map((r) => (
                    <span
                      key={r.name}
                      className="inline-flex items-center gap-1 rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[#FBBF24]"
                    >
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      <span>Device Admin Receiver: {r.name}</span>
                    </span>
                  ))}
                </div>
              )}

              {componentsOpen && (
                <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                  {[...comps.services, ...comps.receivers, ...comps.providers, ...comps.activities]
                    .slice(0, 60)
                    .map((c, idx) => (
                      <div
                        key={`${c.type}-${c.name}-${idx}`}
                        className="rounded border border-[#182729] bg-[#0A1315] px-2.5 py-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="cs-mono-meta truncate font-medium text-[#E6EBEB]">
                            [{c.type}] {c.name}
                          </span>
                          <span className="cs-mono-meta text-[10px] text-[#8A9496]">
                            exported={String(c.exported ?? 'unset')}
                            {c.permission ? ` · perm=${c.permission}` : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-[#8A9496]">{c.exposureNote}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
