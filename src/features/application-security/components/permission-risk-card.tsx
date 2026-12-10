'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import type { ClassifiedPermission } from '@/core/application/types';
import { cn } from '@/lib/utils';

const SENSITIVITY_STYLES: Record<ClassifiedPermission['sensitivity'], string> = {
  low: 'border-[#193335] bg-[#0D1E20] text-[#37E5DB]',
  moderate: 'border-[#3F2A14] bg-[#1F150A] text-[#FBBF24]',
  high: 'border-[#532B14] bg-[#24130A] text-[#FB923C]',
  special: 'border-[#4A1C20] bg-[#2B1215] text-[#FCA5A5]',
};

const APPROVAL_LABELS: Record<ClassifiedPermission['approvalType'], string> = {
  normal: 'Normal',
  'runtime-dangerous': 'Runtime Permission',
  'special-access': 'Special App Access',
  'manifest-service': 'Manifest Service / Capability',
  'signature-or-privileged': 'Signature / Privileged',
};

export function PermissionRiskCard({ permission }: { permission: ClassifiedPermission }) {
  const [expanded, setExpanded] = useState(false);
  const def = permission.definition;

  return (
    <article className="cs-perm-card rounded-lg border border-[#182729] bg-[#081012] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="text-[12.5px] font-medium text-[#FBFBFB]">{permission.plainTitle}</h4>
            <span
              className={cn(
                'cs-mono-meta rounded border px-1.5 py-0.5 text-[9.5px] uppercase',
                SENSITIVITY_STYLES[permission.sensitivity],
              )}
            >
              {permission.sensitivity}
            </span>
            <span className="rounded border border-[#1B2D30] bg-[#0B1517] px-1.5 py-0.5 text-[9.5px] text-[#9A9E9F]">
              {APPROVAL_LABELS[permission.approvalType]}
            </span>
          </div>
          <p className="cs-mono-meta mt-0.5 truncate text-[10.5px] text-[#7D8587]">
            {permission.rawName}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-1 text-[10.5px] text-[#37E5DB] hover:border-[#19C0BA]"
        >
          {expanded ? (
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
          )}
          <span>Details</span>
        </button>
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-[#B8C0C1]">{permission.securityNote}</p>

      {expanded && def && (
        <div className="mt-2.5 space-y-2 border-t border-[#142325] pt-2.5 text-[11px]">
          <p className="text-[#9A9E9F]">{def.description}</p>
          <div>
            <p className="font-medium text-[#9AC8C9]">Legitimate uses:</p>
            <ul className="mt-0.5 list-inside list-disc text-[#9A9E9F]">
              {def.legitimateUses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-[#FBBF24]">Security considerations:</p>
            <ul className="mt-0.5 list-inside list-disc text-[#9A9E9F]">
              {def.securityConsiderations.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <a
            href={def.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#37E5DB] hover:underline"
          >
            <span>Official Android Manifest.permission docs</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}
