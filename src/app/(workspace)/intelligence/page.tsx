import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import {
  RULES_VERSION,
  SCORING_ENGINE_VERSION,
  SIGNAL_GROUP_LABELS,
} from '@/core/scoring/risk-weights';

export const metadata: Metadata = {
  title: 'Threat Intelligence',
};

export default function IntelligencePage() {
  const signalEntries = Object.entries(SIGNAL_GROUP_LABELS);

  return (
    <WorkspacePlaceholder
      title="Threat Intelligence & Rule Catalog"
      description="Transparent heuristic signal groups, caps, and pattern coverage used by the local detection engine."
      phaseTarget={`Engine ${SCORING_ENGINE_VERSION} · Rules ${RULES_VERSION}`}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            {
              title: 'Phishing & Credential Lures',
              detail:
                'Detects OTP/PIN/password solicitation, account suspension threats, utility disconnection pressure, and fake refund lures while distinguishing protective reminders.',
            },
            {
              title: 'Digital Arrest Impersonation',
              detail:
                'Detects combinations of claimed police/CBI/ED/customs authority, alleged illegal parcels or warrants, video-call isolation demands, and escrow transfer pressure.',
            },
            {
              title: 'Deceptive & Typosquatted URLs',
              detail:
                'Inspects extracted URLs locally using public-suffix parsing (tldts) for Punycode, IP hosts, embedded credentials, lookalike brand domains, shorteners, and risky schemes without fetching links.',
            },
            {
              title: 'Malicious Mobile Applications',
              detail:
                'Flags unsolicited APK installation requests, security-bypass instructions, high-risk Android permissions (Accessibility, SMS, Device Admin), and remote screen-sharing tools.',
            },
          ].map((item) => (
            <section key={item.title} className="cs-card p-4">
              <h2 className="cs-card-title mb-1.5">{item.title}</h2>
              <p className="text-[12px] leading-relaxed text-[#9A9E9F]">{item.detail}</p>
            </section>
          ))}
        </div>

        <section className="cs-card p-4">
          <h2 className="cs-card-title mb-3">Versioned Signal Group Caps (Heuristic Weights)</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {signalEntries.map(([key, meta]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-[7px] border border-[#182628] bg-[#081012] px-3 py-2 text-[11.5px]"
              >
                <span className="truncate text-[#C5CDCE]">{meta.label}</span>
                <span className="cs-mono-meta ml-2 shrink-0 text-[#37E5DB]">cap +{meta.cap}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
