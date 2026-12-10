'use client';

import type { ApplicationSecurityReport } from '@/core/application/types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function ApplicationOverview({ report }: { report: ApplicationSecurityReport }) {
  const meta = report.apkMetadata;
  const displayLabel =
    meta?.appLabel ??
    (meta?.appLabelStatus === 'resource-ref-unresolved'
      ? 'Unavailable (resource ID unresolved)'
      : 'Unavailable');

  return (
    <section aria-label="Application overview metadata" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Application Overview</h2>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-2 py-0.5 text-[10px] uppercase text-[#37E5DB]">
          Mode: {report.mode}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-2.5 text-[11.5px] sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">Application Name</dt>
          <dd className="mt-0.5 truncate font-medium text-[#FBFBFB]">{displayLabel}</dd>
        </div>
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">Package Identifier</dt>
          <dd className="cs-mono-meta mt-0.5 truncate text-[#E6EBEB]">
            {meta?.packageName ?? 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">Version</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#E6EBEB]">
            {meta?.versionName
              ? `${meta.versionName}${meta.versionCode !== null ? ` (${meta.versionCode})` : ''}`
              : 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">Android SDK Targets</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#E6EBEB]">
            {meta
              ? `Min ${meta.minSdkVersion ?? 'N/A'} · Target ${meta.targetSdkVersion ?? 'N/A'}`
              : 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">File Size</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#E6EBEB]">
            {meta ? formatBytes(meta.fileSizeBytes) : 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5">
          <dt className="text-[10.5px] text-[#7D8587]">Assessment Coverage</dt>
          <dd className="mt-0.5 truncate text-[#9AC8C9]">{report.coverage.summaryLabel}</dd>
        </div>
      </dl>
    </section>
  );
}
