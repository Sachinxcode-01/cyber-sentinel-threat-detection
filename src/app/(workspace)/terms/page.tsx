import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, ShieldAlert } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms of use, heuristic scoring limitations, zero-fetch URL inspection scope, and emergency reporting disclaimers for CyberSentinel.',
};

export default function TermsPage() {
  return (
    <WorkspacePlaceholder
      title="Terms & Conditions"
      description="Scope, acceptable use, and heuristic indicator limitations for the CyberSentinel platform."
      phaseTarget="Effective December 2026"
    >
      <div className="space-y-3">
        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 flex items-center gap-2 text-[14px]">
            <FileText className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>1. Purpose &amp; Informational Scope</span>
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            {SITE_CONFIG.name} provides educational cybersecurity awareness and heuristic threat
            indicator scoring (0–100) for suspicious messages, deceptive URLs, digital arrest
            scripts, and mobile app metadata. Risk scores reflect deterministic pattern matches and
            optional reputation records—they do not constitute legal, financial, or law-enforcement
            advice, nor a guarantee that an unflagged item is safe.
          </p>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 text-[14px]">2. Acceptable Use</h2>
          <ul className="list-disc space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-[#9A9E9F]">
            <li>
              Use {SITE_CONFIG.name} solely to inspect content you received or are authorized to
              evaluate for personal, educational, or defensive security awareness.
            </li>
            <li>
              Do not attempt to bypass rate limits, probe internal endpoints, or automate abusive
              bulk submissions against <code className="text-[#E6EBEB]">/api/scan</code> or{' '}
              <code className="text-[#E6EBEB]">/api/reputation</code>.
            </li>
            <li>
              Never enter live banking passwords, PINs, or active OTPs into any scanner or contact
              form.
            </li>
          </ul>
        </section>

        <section className="cs-card border-[#3A2224] p-5">
          <h2 className="cs-card-title mb-2 flex items-center gap-2 text-[14px] text-[#FCA5A5]">
            <ShieldAlert className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
            <span>3. Active Emergencies &amp; Official Reporting</span>
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            {SITE_CONFIG.name} is an assessment and awareness tool, not an emergency dispatch
            service. If you are experiencing active financial fraud or extortion, contact your bank
            immediately, dial{' '}
            <a href="tel:1930" className="cs-mono-meta font-semibold text-[#37E5DB] hover:underline">
              1930
            </a>{' '}
            (India), or visit{' '}
            <Link href="/emergency" className="text-[#37E5DB] hover:underline">
              Emergency Help
            </Link>
            .
          </p>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 text-[14px]">4. Limitation of Liability &amp; Contact</h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            {SITE_CONFIG.name} is provided &ldquo;as is&rdquo; without warranties of uninterrupted
            availability or completeness of third-party threat feeds. Questions regarding these
            terms may be sent to{' '}
            <a
              href={`mailto:${SITE_CONFIG.contact.supportEmail}`}
              className="cs-mono-meta text-[#37E5DB] hover:underline"
            >
              {SITE_CONFIG.contact.supportEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
