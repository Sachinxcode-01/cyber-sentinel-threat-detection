'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { KeyRound } from 'lucide-react';
import type { PermissionAnalysisResult } from '@/core/application/types';
import { RiskBadge } from '@/components/risk/risk-badge';
import { PermissionRiskCard } from '@/features/application-security/components/permission-risk-card';

gsap.registerPlugin(useGSAP);

export function PermissionInspector({
  analysis,
  scanId,
}: {
  analysis: PermissionAnalysisResult;
  scanId: string;
}) {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!containerRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-perm-card',
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.24,
            stagger: 0.03,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [scanId] },
  );

  return (
    <section ref={containerRef} aria-label="Android permission analysis" className="cs-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h3 className="cs-card-title">
            Requested Permissions &amp; Capability Intelligence (
            {analysis.requestedPermissions.length})
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          <span className="cs-mono-meta rounded border border-[#4A1C20] bg-[#2B1215] px-1.5 py-0.5 text-[#FCA5A5]">
            {analysis.specialCapabilityCount} Special
          </span>
          <span className="cs-mono-meta rounded border border-[#532B14] bg-[#24130A] px-1.5 py-0.5 text-[#FB923C]">
            {analysis.runtimeSensitiveCount} Runtime
          </span>
          <span className="cs-mono-meta rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[#37E5DB]">
            {analysis.normalCount} Normal
          </span>
        </div>
      </div>

      {/* Contextual Permission Combinations */}
      {analysis.combinations.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium tracking-wide text-[#8A9496] uppercase">
            Correlated Capability Combinations
          </p>
          {analysis.combinations.map((combo) => (
            <div
              key={combo.id}
              className="rounded-lg border border-[#3F2A14] bg-[#16110A] p-3 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#FBFBFB]">{combo.title}</span>
                <RiskBadge level={combo.severity} />
              </div>
              <p className="mt-1 text-[#C5CDCE]">{combo.explanation}</p>
              <p className="cs-mono-meta mt-1 text-[10.5px] text-[#FBBF24]">
                Permissions: {combo.matchedPermissions.join(' + ')}
              </p>
              <p className="mt-1 text-[10.5px] text-[#8A9496]">
                Legitimate possibilities: {combo.legitimatePossibilities.join('; ')}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Individual Permission Cards */}
      {analysis.requestedPermissions.length === 0 ? (
        <p className="text-[12px] text-[#9A9E9F]">
          No declared Android permissions were found in this submission.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {analysis.requestedPermissions.map((perm) => (
            <PermissionRiskCard key={perm.rawName} permission={perm} />
          ))}
        </div>
      )}

      <p className="text-[10.5px] text-[#7D8587]">
        Manifest declarations identify requested capabilities only; they do not establish which
        permissions the user has granted or how the app behaves at runtime.
      </p>
    </section>
  );
}
