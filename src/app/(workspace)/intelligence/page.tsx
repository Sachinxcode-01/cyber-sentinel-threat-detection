import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Threat Intelligence',
};

export default function IntelligencePage() {
  return (
    <WorkspacePlaceholder
      title="Threat Intelligence"
      description="Consolidated scam pattern taxonomy and threat indicator references."
      phaseTarget="Phase 02–03 Integration"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[
          {
            title: 'Phishing & Credential Lures',
            detail:
              'Covers spoofed banking KYC updates, fake courier customs fees, and OTP harvesting links.',
          },
          {
            title: 'Digital Arrest Impersonation',
            detail:
              'Tracks coercive video-call scripts impersonating police, customs, or cyber-crime authorities.',
          },
          {
            title: 'Deceptive & Typosquatted URLs',
            detail:
              'Identifies lookalike brand domains, URL shortener masking, and homoglyph tricks.',
          },
          {
            title: 'Malicious Mobile Applications',
            detail:
              'Documents risky permission bundles (SMS read, accessibility abuse, overlay screens).',
          },
        ].map((item) => (
          <section key={item.title} className="cs-card p-4">
            <h2 className="cs-card-title mb-1.5">{item.title}</h2>
            <p className="text-[12px] leading-relaxed text-[#9A9E9F]">{item.detail}</p>
          </section>
        ))}
      </div>
    </WorkspacePlaceholder>
  );
}
