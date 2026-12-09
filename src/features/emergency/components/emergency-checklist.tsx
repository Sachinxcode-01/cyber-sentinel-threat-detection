'use client';

import { useState } from 'react';
import { CheckSquare, Square } from 'lucide-react';
import type { EmergencyChecklistItem } from '@/features/emergency/types';

const DEFAULT_CHECKLIST: readonly EmergencyChecklistItem[] = [
  {
    id: 'end-call',
    label: 'Ended suspicious call / screen share',
    detail: 'Disconnected Skype, WhatsApp, Zoom, Telegram, AnyDesk, or TeamViewer.',
  },
  {
    id: 'bank-hold',
    label: 'Contacted bank fraud desk (if payment or OTP exposed)',
    detail: 'Used the official number on the back of your card or official passbook.',
  },
  {
    id: 'helpline-1930',
    label: 'Dialed 1930 or visited cybercrime.gov.in',
    detail: 'Prepared UTR/transaction IDs, caller handles, and date/time stamps.',
  },
  {
    id: 'evidence-saved',
    label: 'Saved screenshots and chat logs (did not delete thread)',
    detail: 'Preserved UPI IDs, bank numbers, fake warrants, and SMS sender headers.',
  },
  {
    id: 'device-clean',
    label: 'Secured device & rotated exposed passwords',
    detail: 'Uninstalled unknown APKs and changed banking/email passwords from a clean device.',
  },
];

export function EmergencyChecklist() {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const toggle = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section aria-label="Emergency Containment Checklist" className="cs-card p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="cs-card-title">Containment &amp; Evidence Checklist</h2>
        <span className="cs-mono-meta text-[10.5px] text-[#37E5DB]">
          {checkedIds.length} / {DEFAULT_CHECKLIST.length} completed
        </span>
      </div>
      <p className="mb-3 text-[11.5px] text-[#8A9496]">
        Transient local checklist to help you track steps under stress — nothing is saved or transmitted.
      </p>

      <ul className="space-y-2">
        {DEFAULT_CHECKLIST.map((item) => {
          const checked = checkedIds.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(item.id)}
                className="flex w-full items-start gap-2.5 rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-left transition-colors hover:border-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                {checked ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#6F7B7D]" aria-hidden="true" />
                )}
                <div>
                  <span
                    className={
                      checked
                        ? 'text-[12px] font-medium text-[#37E5DB] line-through'
                        : 'text-[12px] font-medium text-[#FBFBFB]'
                    }
                  >
                    {item.label}
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#8A9496]">{item.detail}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
