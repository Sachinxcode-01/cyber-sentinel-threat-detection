'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import {
  ALL_EMERGENCY_SITUATIONS,
  EMERGENCY_SITUATION_PLANS,
  evaluateEmergencyPolicy,
} from '@/core/digital-arrest/emergency-policy';
import type { EmergencySituationId } from '@/core/digital-arrest/types';
import { OfficialResourcesPanel } from '@/features/advisories/components/official-resources-panel';
import { EmergencyChecklist } from '@/features/emergency/components/emergency-checklist';
import { HelplineCard } from '@/features/emergency/components/helpline-card';
import { ImmediateActions } from '@/features/emergency/components/immediate-actions';
import { ReportingGuide } from '@/features/emergency/components/reporting-guide';
import { cn } from '@/lib/utils';

const SITUATION_LABELS: Record<EmergencySituationId, string> = {
  'ongoing-communication': 'Ongoing Suspicious Call / Chat',
  'immediate-payment-demand': 'Immediate Payment Demand',
  'money-transferred': 'Money Already Transferred',
  'credentials-disclosed': 'OTP / PIN / Credentials Disclosed',
  'suspicious-app-installed': 'Suspicious App / APK Installed',
  'remote-access-granted': 'Remote Access Granted (AnyDesk/etc.)',
};

export function EmergencyWorkspace({
  initialSituations = ['ongoing-communication'],
}: {
  initialSituations?: EmergencySituationId[];
}) {
  const [selectedSituations, setSelectedSituations] = useState<EmergencySituationId[]>(
    initialSituations.length > 0 ? initialSituations : ['ongoing-communication'],
  );

  const toggleSituation = (id: EmergencySituationId) => {
    setSelectedSituations((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const decision = evaluateEmergencyPolicy({ situations: selectedSituations });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Operations Center</span>
        </Link>

        <Link
          href="/scan/digital-arrest"
          className="text-[11.5px] text-[#37E5DB] hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          Open Digital Arrest Analyzer →
        </Link>
      </div>

      <div>
        <div className="mb-1 flex items-center gap-2 text-[#EF4444]">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span className="cs-mono-meta text-[10.5px] uppercase tracking-wider">
            Immediate Protective Guidance · No Authentication Required
          </span>
        </div>
        <h1 className="cs-title-page">Emergency Cyber Fraud Response</h1>
        <p className="cs-subtitle-page mt-1">
          Select everything currently happening below for immediate containment instructions, evidence
          preservation, and verified reporting channels.
        </p>
      </div>

      {/* Primary Official Helpline Banner (always visible immediately, zero animation delay) */}
      <HelplineCard />

      {/* Situation Selector */}
      <section aria-label="Select Your Active Emergency Situations" className="cs-card p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="cs-card-title">What is happening right now? (Select one or more)</h2>
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {selectedSituations.length} active situation{selectedSituations.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_EMERGENCY_SITUATIONS.map((id) => {
            const active = selectedSituations.includes(id);
            const plan = EMERGENCY_SITUATION_PLANS[id];
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSituation(id)}
                className={cn(
                  'rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]',
                  active
                    ? 'border-[#EF4444] bg-[#241013] text-[#FBFBFB]'
                    : 'border-[#182628] bg-[#081012] text-[#C5CDCE] hover:border-[#2B4347]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium">{SITUATION_LABELS[id]}</span>
                  <span
                    className={cn(
                      'cs-mono-meta rounded px-1.5 py-0.5 text-[9.5px] uppercase',
                      active
                        ? 'bg-[#3B1518] text-[#FCA5A5]'
                        : 'bg-[#0E181A] text-[#7D8587]',
                    )}
                  >
                    {plan.urgencyLevel === 'critical-emergency' ? 'Critical' : 'Urgent'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Immediate Situation-Specific Action Plans */}
      <ImmediateActions decision={decision} />

      {/* Checklist + Reporting Preparation */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <EmergencyChecklist />
        <ReportingGuide />
      </div>

      {/* Verified Official Resources */}
      <OfficialResourcesPanel showInternational />
    </div>
  );
}
