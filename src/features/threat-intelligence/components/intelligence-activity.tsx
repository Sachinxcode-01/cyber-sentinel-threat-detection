'use client';

import { RiskBadge } from '@/components/risk/risk-badge';
import type { SanitizedIntelligenceRecord } from '@/stores/session-scan.store';

export function IntelligenceActivity({ records }: { records: SanitizedIntelligenceRecord[] }) {
  return (
    <section aria-label="Recent Sanitized Intelligence Activity" className="cs-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="cs-card-title">Recent Intelligence Activity (Sanitized Session Log)</h2>
        <span className="text-[10.5px] text-[#7D8587]">
          Raw URLs are never persisted or displayed in activity logs
        </span>
      </div>

      {records.length === 0 ? (
        <p className="rounded-[8px] border border-[#182628] bg-[#081012] p-4 text-[12px] text-[#7D8587]">
          No authorized external reputation checks have been executed in this browser session yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-[#182628] text-[10.5px] uppercase tracking-wider text-[#7D8587]">
                <th className="py-2 pr-3 font-medium">Lookup Time</th>
                <th className="py-2 pr-3 font-medium">Categories</th>
                <th className="py-2 pr-3 font-medium">Provider Status</th>
                <th className="py-2 pr-3 font-medium">Coverage</th>
                <th className="py-2 font-medium">Risk Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#131F21]">
              {records.map((rec) => (
                <tr key={rec.id} className="text-[#C5CDCE]">
                  <td className="cs-mono-meta py-2.5 pr-3 whitespace-nowrap text-[#9A9E9F]">
                    {new Date(rec.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </td>
                  <td className="py-2.5 pr-3">
                    {rec.threatCategories.length > 0
                      ? rec.threatCategories.join(', ')
                      : 'No category flags'}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex flex-wrap gap-1.5">
                      {rec.providerStatuses.map((ps) => (
                        <span
                          key={ps.providerName}
                          className="cs-mono-meta rounded border border-[#1B2D30] bg-[#081012] px-1.5 py-0.5 text-[10px]"
                        >
                          {ps.providerName.split(' ')[0]}: {ps.status}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="cs-mono-meta py-2.5 pr-3 uppercase text-[10.5px] text-[#9A9E9F]">
                    {rec.assessmentStatus}
                  </td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <RiskBadge level={rec.riskLevel} />
                      <span className="cs-mono-meta text-[11px] text-[#E6EBEB]">
                        {rec.riskScore}/100
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
