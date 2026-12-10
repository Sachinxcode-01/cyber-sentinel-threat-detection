'use client';

import { FileCheck2 } from 'lucide-react';
import type { CertificateInspectionSummary } from '@/core/application/types';

export function CertificateInspector({
  summary,
}: {
  summary: CertificateInspectionSummary | null;
}) {
  if (!summary) {
    return (
      <section aria-label="Certificate inspection status" className="cs-card p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <FileCheck2 className="h-4 w-4 text-[#7D8587]" aria-hidden="true" />
            <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">Signing Certificate</h3>
          </div>
          <span className="cs-mono-meta rounded border border-[#1B2D30] bg-[#081012] px-1.5 py-0.5 text-[10px] text-[#8A9496]">
            Not checked
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-[#8A9496]">
          Select an APK file locally to inspect signing certificate metadata.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Signing certificate metadata" className="cs-card space-y-2.5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FileCheck2 className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">Signing Certificate Metadata</h3>
        </div>
        <span className="cs-mono-meta rounded border border-[#3F2A14] bg-[#1F150A] px-2 py-0.5 text-[10px] text-[#FBBF24]">
          {summary.statusLabel}
        </span>
      </div>

      {summary.schemesDetected.length > 0 && (
        <p className="text-[11px] text-[#9A9E9F]">
          Detected schemes:{' '}
          <span className="cs-mono-meta text-[#E6EBEB]">{summary.schemesDetected.join(', ')}</span>{' '}
          ({summary.certificateCount} certificate{summary.certificateCount === 1 ? '' : 's'})
        </p>
      )}

      {summary.certificates.length > 0 ? (
        <div className="space-y-2">
          {summary.certificates.map((cert) => (
            <div
              key={`${cert.slot}-${cert.sha256Fingerprint}`}
              className="rounded-lg border border-[#162527] bg-[#070E10] p-2.5 text-[11px]"
            >
              <p className="font-medium text-[#E6EBEB]">
                Certificate #{cert.slot} ({cert.sourceEntry})
              </p>
              <dl className="mt-1.5 space-y-1 text-[10.5px]">
                <div>
                  <dt className="inline text-[#7D8587]">Subject: </dt>
                  <dd className="cs-mono-meta inline break-all text-[#D2DADB]">{cert.subject}</dd>
                </div>
                <div>
                  <dt className="inline text-[#7D8587]">Issuer: </dt>
                  <dd className="cs-mono-meta inline break-all text-[#D2DADB]">{cert.issuer}</dd>
                </div>
                <div>
                  <dt className="inline text-[#7D8587]">Validity: </dt>
                  <dd className="cs-mono-meta inline text-[#D2DADB]">
                    {cert.notBefore ?? 'N/A'} → {cert.notAfter ?? 'N/A'}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-[#7D8587]">SHA-256: </dt>
                  <dd className="cs-mono-meta inline break-all text-[#37E5DB]">
                    {cert.sha256Fingerprint}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-[#8A9496]">
          No X.509 signing certificates could be extracted from this APK.
        </p>
      )}

      <p className="text-[10.5px] leading-snug text-[#7D8587]">
        {summary.limitations[0]}
      </p>
    </section>
  );
}
