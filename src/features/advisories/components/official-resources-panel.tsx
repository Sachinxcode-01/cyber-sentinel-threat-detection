import { ExternalLink, Globe2, PhoneCall, ShieldAlert } from 'lucide-react';
import officialResourcesJson from '@/data/advisories/official-resources.json';
import type { OfficialResourcesCatalog } from '@/features/advisories/types';

const CATALOG = officialResourcesJson as OfficialResourcesCatalog;

export function OfficialResourcesPanel({ showInternational = true }: { showInternational?: boolean }) {
  return (
    <section aria-label="Verified Official Reporting Resources" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Verified Official Helplines &amp; Portals</h2>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1618] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          Official Sources Only
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {CATALOG.india.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-lg border border-[#182628] bg-[#081012] p-3"
          >
            <div>
              <p className="text-[10.5px] font-medium text-[#37E5DB]">{item.availability}</p>
              <h3 className="mt-0.5 text-[12.5px] font-medium text-[#FBFBFB]">{item.name}</h3>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#9A9E9F]">
                {item.description}
              </p>
            </div>
            <div className="mt-3">
              {item.type === 'phone' ? (
                <a
                  href={item.href}
                  className="cs-mono-meta inline-flex items-center gap-1.5 rounded-md border border-[#19C0BA]/40 bg-[#132728] px-2.5 py-1.5 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193536] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dial {item.channel}</span>
                </a>
              ) : (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cs-mono-meta inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1.5 text-[11px] text-[#E6EBEB] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
                  <span>{item.channel}</span>
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {showInternational && (
        <div className="mt-3 border-t border-[#142224] pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-[#C5CDCE]">
            <Globe2 className="h-3.5 w-3.5 text-[#19C0BA]" aria-hidden="true" />
            <span>International Reporting Centers</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {CATALOG.international.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#182628] bg-[#081012] p-2.5 transition-colors hover:border-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-medium text-[#E6EBEB]">{item.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#8A9496]" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-[10.5px] text-[#8A9496]">{item.availability}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 rounded-lg border border-[#2C2113] bg-[#161108] p-2.5 text-[11px] text-[#E5C585]">
        <div className="mb-1 flex items-center gap-1.5 font-medium">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Important Scope &amp; Reporting Notice</span>
        </div>
        <ul className="list-disc space-y-0.5 pl-4 text-[#D6C29B]">
          {CATALOG.disclaimers.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
