'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AlertCircle, CheckCircle2, HelpCircle, ShieldOff } from 'lucide-react';
import type { FileReputationResult } from '@/core/application/types';

gsap.registerPlugin(useGSAP);

export function ReputationResults({ result }: { result: FileReputationResult }) {
  const barRef = useRef<HTMLDivElement>(null);

  const mal = result.maliciousCount ?? 0;
  const susp = result.suspiciousCount ?? 0;
  const harm = result.harmlessCount ?? 0;
  const undet = result.undetectedCount ?? 0;
  const total = mal + susp + harm + undet;

  useGSAP(
    () => {
      if (!barRef.current || result.status !== 'report-found') return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          barRef.current,
          { scaleX: 0, transformOrigin: 'left center' },
          { scaleX: 1, duration: 0.45, ease: 'power2.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: barRef, dependencies: [result.status, result.sha256, mal, susp, harm, undet] },
  );

  return (
    <section aria-label="File reputation lookup result" className="cs-card p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[12.5px] font-medium text-[#E6EBEB]">
          {result.providerName ?? result.providerId}
        </h3>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[10px] uppercase text-[#37E5DB]">
          {result.status.replace(/-/g, ' ')}
        </span>
      </div>

      {result.status === 'report-found' && total > 0 ? (
        <div className="space-y-2.5">
          {/* Segmented horizontal bar */}
          <div
            ref={barRef}
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#111D1F]"
            role="img"
            aria-label={`Engine classification breakdown: ${mal} malicious, ${susp} suspicious, ${harm} harmless, ${undet} undetected`}
          >
            {mal > 0 && (
              <div style={{ width: `${(mal / total) * 100}%` }} className="bg-[#EF4444]" />
            )}
            {susp > 0 && (
              <div style={{ width: `${(susp / total) * 100}%` }} className="bg-[#F59E0B]" />
            )}
            {harm > 0 && (
              <div style={{ width: `${(harm / total) * 100}%` }} className="bg-[#19C0BA]" />
            )}
            {undet > 0 && (
              <div style={{ width: `${(undet / total) * 100}%` }} className="bg-[#293E41]" />
            )}
          </div>

          <dl className="grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-4">
            <div className="rounded border border-[#3B191D] bg-[#190C0E] p-2">
              <dt className="text-[#FCA5A5]">Malicious</dt>
              <dd className="cs-mono-meta mt-0.5 text-[14px] font-medium text-[#FBFBFB]">{mal}</dd>
            </div>
            <div className="rounded border border-[#3F2A14] bg-[#1C140A] p-2">
              <dt className="text-[#FBBF24]">Suspicious</dt>
              <dd className="cs-mono-meta mt-0.5 text-[14px] font-medium text-[#FBFBFB]">{susp}</dd>
            </div>
            <div className="rounded border border-[#193335] bg-[#0A181A] p-2">
              <dt className="text-[#37E5DB]">Harmless</dt>
              <dd className="cs-mono-meta mt-0.5 text-[14px] font-medium text-[#FBFBFB]">{harm}</dd>
            </div>
            <div className="rounded border border-[#1B2B2D] bg-[#081012] p-2">
              <dt className="text-[#9A9E9F]">Undetected</dt>
              <dd className="cs-mono-meta mt-0.5 text-[14px] font-medium text-[#FBFBFB]">{undet}</dd>
            </div>
          </dl>

          <p className="text-[10.5px] text-[#8A9496]">
            {result.analysisDate
              ? `Last provider analysis: ${new Date(result.analysisDate).toLocaleString()} · `
              : ''}
            {result.attribution ?? 'VirusTotal API v3'}
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-lg border border-[#17282A] bg-[#070E10] p-2.5 text-[11.5px] text-[#B8C0C1]">
          {result.status === 'not-found' ? (
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
          ) : result.status === 'not-checked' ? (
            <ShieldOff className="mt-0.5 h-4 w-4 shrink-0 text-[#8A9496]" aria-hidden="true" />
          ) : result.status === 'unavailable' || result.status === 'rate-limited' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
          )}
          <p>{result.statusDetail ?? 'Reputation details unavailable.'}</p>
        </div>
      )}

      <ul className="mt-2 space-y-1 text-[10.5px] text-[#7D8587]">
        {result.limitations.slice(0, 2).map((l) => (
          <li key={l}>• {l}</li>
        ))}
      </ul>
    </section>
  );
}
