'use client';

import { INSTALLATION_SOURCES } from '@/core/application/package-analyzer';
import type { InstallationSourceId } from '@/core/application/types';

interface InstallationSourcePanelProps {
  sourceId: InstallationSourceId;
  onSourceChange: (id: InstallationSourceId) => void;
  claimedOrganization: string;
  onClaimedOrganizationChange: (val: string) => void;
  claimedPurpose: string;
  onClaimedPurposeChange: (val: string) => void;
}

export function InstallationSourcePanel({
  sourceId,
  onSourceChange,
  claimedOrganization,
  onClaimedOrganizationChange,
  claimedPurpose,
  onClaimedPurposeChange,
}: InstallationSourcePanelProps) {
  const activeMeta = INSTALLATION_SOURCES.find((s) => s.id === sourceId);

  return (
    <div className="space-y-2.5 border-t border-[#142325] pt-3">
      <div>
        <label
          htmlFor="app-install-source"
          className="mb-1 block text-[11.5px] font-medium text-[#D2DADB]"
        >
          Installation Source (User-Reported)
        </label>
        <select
          id="app-install-source"
          value={sourceId}
          onChange={(e) => onSourceChange(e.target.value as InstallationSourceId)}
          className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-2.5 py-2 text-[12px] text-[#E6EBEB] focus:outline-none"
        >
          {INSTALLATION_SOURCES.map((src) => (
            <option key={src.id} value={src.id}>
              {src.label}
            </option>
          ))}
        </select>
        {activeMeta && (
          <p className="mt-1 text-[10.5px] leading-snug text-[#8A9496]">{activeMeta.summary}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="app-claimed-org"
          className="mb-1 block text-[11.5px] font-medium text-[#D2DADB]"
        >
          Claimed Bank / Organization (Optional)
        </label>
        <input
          id="app-claimed-org"
          type="text"
          maxLength={120}
          value={claimedOrganization}
          onChange={(e) => onClaimedOrganizationChange(e.target.value)}
          placeholder="e.g., SBI, BHIM, HDFC Bank, UIDAI"
          className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="app-claimed-purpose"
          className="mb-1 block text-[11.5px] font-medium text-[#D2DADB]"
        >
          Stated App Purpose (Optional)
        </label>
        <input
          id="app-claimed-purpose"
          type="text"
          maxLength={120}
          value={claimedPurpose}
          onChange={(e) => onClaimedPurposeChange(e.target.value)}
          placeholder="e.g., KYC update, calculator, courier tracking"
          className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-2.5 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none"
        />
      </div>
    </div>
  );
}
