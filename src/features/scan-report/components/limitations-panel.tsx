import { Info } from 'lucide-react';

export function LimitationsPanel({ limitations }: { limitations: string[] }) {
  return (
    <section aria-label="Assessment Limitations" className="cs-card p-4">
      <div className="mb-2.5 flex items-center gap-2">
        <Info className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h2 className="cs-card-title">Detection Scope &amp; Limitations</h2>
      </div>
      <ul className="space-y-1.5 text-[11.5px] text-[#9A9E9F]">
        {limitations.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
