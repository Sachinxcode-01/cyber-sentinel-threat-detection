'use client';

import { Info } from 'lucide-react';

export function IntelligenceLimitations() {
  const items = [
    'Local structural, brand, and Unicode analysis operates without network access and never depends on external threat providers.',
    'Google Safe Browsing API v5 checks 4-byte SHA-256 hash prefixes and is restricted to non-commercial academic use.',
    'abuse.ch URLhaus focuses on malware-distribution URLs and does not provide comprehensive phishing coverage.',
    'A "no-match" provider response means no matching threat record was returned; it never proves a URL is legitimate or safe.',
    'CyberSentinel never infers attacker geographic location from domain suffixes, URL text, or provider listings.',
  ];

  return (
    <section aria-label="Threat Intelligence Limitations" className="cs-card p-4">
      <div className="mb-2.5 flex items-center gap-2">
        <Info className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h2 className="cs-card-title">Intelligence Scope &amp; Limitations</h2>
      </div>
      <ul className="space-y-1.5 text-[11.5px] text-[#9A9E9F]">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
