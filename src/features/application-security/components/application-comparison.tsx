'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, GitCompareArrows, Info, ShieldCheck } from 'lucide-react';
import { compareApkMetadata } from '@/core/application/application-comparator';
import { ApkFileSelector } from '@/features/application-security/components/apk-file-selector';
import { useApkInspection } from '@/features/application-security/hooks/use-apk-inspection';

export function ApplicationComparison() {
  const apkA = useApkInspection();
  const apkB = useApkInspection();

  const diff = useMemo(() => {
    if (!apkA.metadata || !apkB.metadata) return null;
    return compareApkMetadata(apkA.metadata, apkB.metadata, {
      baselineLabel: apkA.selectedInfo?.name ?? 'Baseline APK',
      candidateLabel: apkB.selectedInfo?.name ?? 'Comparison APK',
    });
  }, [apkA.metadata, apkA.selectedInfo, apkB.metadata, apkB.selectedInfo]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/scan/application"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] hover:text-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Application Security Inspector</span>
        </Link>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>100% Browser-Local Comparison</span>
        </span>
      </div>

      <div className="mb-5">
        <h1 className="cs-title-page">APK Static Metadata Comparison</h1>
        <p className="cs-subtitle-page mt-1">
          Compare two locally selected Android APK files side by side for package identifier,
          version, target SDK, requested permissions, components, and certificate fingerprint
          differences. Neither file leaves your device.
        </p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="cs-card p-4">
          <h2 className="cs-card-title mb-2.5">Baseline APK (File A)</h2>
          <ApkFileSelector
            inputId="compare-apk-a"
            selectedInfo={apkA.selectedInfo}
            status={apkA.status}
            stage={apkA.stage}
            errorMessage={apkA.errorMessage}
            onSelectFile={apkA.selectFile}
            onStartInspection={() => void apkA.inspectSelectedFile()}
            onCancelInspection={apkA.cancelInspection}
            onClear={apkA.clearSelection}
          />
        </section>

        <section className="cs-card p-4">
          <h2 className="cs-card-title mb-2.5">Comparison APK (File B)</h2>
          <ApkFileSelector
            inputId="compare-apk-b"
            selectedInfo={apkB.selectedInfo}
            status={apkB.status}
            stage={apkB.stage}
            errorMessage={apkB.errorMessage}
            onSelectFile={apkB.selectFile}
            onStartInspection={() => void apkB.inspectSelectedFile()}
            onCancelInspection={apkB.cancelInspection}
            onClear={apkB.clearSelection}
          />
        </section>
      </div>

      {diff && apkA.metadata && apkB.metadata && (
        <section aria-label="APK comparison diff results" className="cs-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#142325] pb-3">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#37E5DB]" aria-hidden="true" />
              <h2 className="cs-card-title">Static Metadata Differences</h2>
            </div>
            <span className="cs-mono-meta text-[11px] text-[#9A9E9F]">
              +{diff.addedPermissions.length} perms · -{diff.removedPermissions.length} perms
            </span>
          </div>

          {/* Side-by-side summary table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11.5px]">
              <thead>
                <tr className="border-b border-[#18282A] text-[#7D8587]">
                  <th className="py-2 pr-3 font-medium">Attribute</th>
                  <th className="py-2 pr-3 font-medium">{diff.baselineLabel}</th>
                  <th className="py-2 font-medium">{diff.candidateLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#142224]">
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">Package ID</td>
                  <td className="cs-mono-meta py-2 pr-3 text-[#E6EBEB]">
                    {apkA.metadata.packageName ?? 'Unavailable'}
                  </td>
                  <td className="cs-mono-meta py-2 text-[#E6EBEB]">
                    {apkB.metadata.packageName ?? 'Unavailable'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">App Label</td>
                  <td className="py-2 pr-3 text-[#E6EBEB]">
                    {apkA.metadata.appLabel ?? 'Unavailable'}
                  </td>
                  <td className="py-2 text-[#E6EBEB]">
                    {apkB.metadata.appLabel ?? 'Unavailable'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">Version</td>
                  <td className="cs-mono-meta py-2 pr-3 text-[#E6EBEB]">
                    {apkA.metadata.versionName ?? 'N/A'} ({apkA.metadata.versionCode ?? 'N/A'})
                  </td>
                  <td className="cs-mono-meta py-2 text-[#E6EBEB]">
                    {apkB.metadata.versionName ?? 'N/A'} ({apkB.metadata.versionCode ?? 'N/A'})
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">Target / Min SDK</td>
                  <td className="cs-mono-meta py-2 pr-3 text-[#E6EBEB]">
                    Target {apkA.metadata.targetSdkVersion ?? 'N/A'} · Min{' '}
                    {apkA.metadata.minSdkVersion ?? 'N/A'}
                  </td>
                  <td className="cs-mono-meta py-2 text-[#E6EBEB]">
                    Target {apkB.metadata.targetSdkVersion ?? 'N/A'} · Min{' '}
                    {apkB.metadata.minSdkVersion ?? 'N/A'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">SHA-256</td>
                  <td className="cs-mono-meta py-2 pr-3 break-all text-[#37E5DB]">
                    {apkA.metadata.sha256 ?? 'Unavailable'}
                  </td>
                  <td className="cs-mono-meta py-2 break-all text-[#37E5DB]">
                    {apkB.metadata.sha256 ?? 'Unavailable'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-[#9A9E9F]">Cert SHA-256</td>
                  <td className="cs-mono-meta py-2 pr-3 break-all text-[#C5CDCE]">
                    {diff.baselineCertFingerprints.join(', ') || 'None extracted'}
                  </td>
                  <td className="cs-mono-meta py-2 break-all text-[#C5CDCE]">
                    {diff.candidateCertFingerprints.join(', ') || 'None extracted'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-[#193335] bg-[#070E10] p-3">
              <h3 className="text-[12px] font-medium text-[#37E5DB]">
                Added Permissions in File B ({diff.addedPermissions.length})
              </h3>
              {diff.addedPermissions.length === 0 ? (
                <p className="mt-1 text-[11px] text-[#8A9496]">No added permissions.</p>
              ) : (
                <ul className="cs-mono-meta mt-1.5 space-y-1 text-[10.5px] text-[#E6EBEB]">
                  {diff.addedPermissions.map((p) => (
                    <li key={p}>+ {p}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-[#1B2D30] bg-[#070E10] p-3">
              <h3 className="text-[12px] font-medium text-[#FBBF24]">
                Removed Permissions from File A ({diff.removedPermissions.length})
              </h3>
              {diff.removedPermissions.length === 0 ? (
                <p className="mt-1 text-[11px] text-[#8A9496]">No removed permissions.</p>
              ) : (
                <ul className="cs-mono-meta mt-1.5 space-y-1 text-[10.5px] text-[#C5CDCE]">
                  {diff.removedPermissions.map((p) => (
                    <li key={p}>- {p}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {diff.notes.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-[#182729] bg-[#081012] p-3 text-[11.5px] text-[#D2DADB]">
              {diff.notes.map((n) => (
                <li key={n} className="flex items-start gap-1.5">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#37E5DB]" aria-hidden="true" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          )}

          <ul className="space-y-1 text-[10.5px] text-[#7D8587]">
            {diff.limitations.map((l) => (
              <li key={l}>• {l}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
