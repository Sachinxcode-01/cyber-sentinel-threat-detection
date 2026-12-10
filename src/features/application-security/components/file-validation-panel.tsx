'use client';

import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { ArchiveValidationSummary } from '@/core/application/types';

export function FileValidationPanel({ archive }: { archive: ArchiveValidationSummary }) {
  return (
    <section aria-label="APK archive validation status" className="cs-card p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {archive.valid ? (
            <CheckCircle2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
          )}
          <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">Archive Validation &amp; Bounds</h3>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[10px] text-[#37E5DB]">
          {archive.valid ? 'VALID ZIP/APK' : archive.errorCode ?? 'REJECTED'}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
        <div className="rounded border border-[#162527] bg-[#070E10] p-2">
          <dt className="text-[#7D8587]">Entries Scanned</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#FBFBFB]">
            {archive.entryCount.toLocaleString('en-US')}
          </dd>
        </div>
        <div className="rounded border border-[#162527] bg-[#070E10] p-2">
          <dt className="text-[#7D8587]">Manifest</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#FBFBFB]">
            {archive.hasAndroidManifest ? 'Present' : 'Missing'}
          </dd>
        </div>
        <div className="rounded border border-[#162527] bg-[#070E10] p-2">
          <dt className="text-[#7D8587]">DEX / Native ABIs</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#FBFBFB]">
            {archive.dexCount} DEX · {archive.nativeLibAbis.length} ABI
          </dd>
        </div>
        <div className="rounded border border-[#162527] bg-[#070E10] p-2">
          <dt className="text-[#7D8587]">Nested Archives</dt>
          <dd className="cs-mono-meta mt-0.5 text-[#FBFBFB]">
            {archive.nestedArchives.length}
          </dd>
        </div>
      </dl>

      {archive.warnings.length > 0 && (
        <ul className="mt-2.5 space-y-1 text-[11px] text-[#FBBF24]">
          {archive.warnings.map((w) => (
            <li key={w} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}

      {archive.nestedArchives.length === 0 && archive.warnings.length === 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[#8A9496]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          <span>
            Path-traversal, duplicate-entry, compression-ratio, and entry-count limits enforced in
            memory.
          </span>
        </p>
      )}
    </section>
  );
}
