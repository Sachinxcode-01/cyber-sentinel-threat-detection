import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how CyberSentinel processes scans locally in transient memory, enforces per-lookup consent, redacts sensitive tokens, and respects cookie choices.',
};

export default function PrivacyPolicyPage() {
  return (
    <WorkspacePlaceholder
      title="Privacy Policy"
      description="Local-first threat detection architecture with zero persistent storage of raw user submissions."
      phaseTarget="Effective December 2026"
    >
      <div className="space-y-3">
        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 flex items-center gap-2 text-[14px]">
            <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>1. Local Analysis by Default</span>
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            All message heuristics, phishing keyword evaluations, Unicode homograph checks, and URL
            structural inspections run deterministically inside your browser session and local server
            runtime. Submitted URLs are defanged automatically and are never fetched or opened by{' '}
            {SITE_CONFIG.name}.
          </p>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 text-[14px]">
            2. Transient Memory &amp; Sensitive Token Redaction
          </h2>
          <ul className="list-disc space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-[#9A9E9F]">
            <li>
              Completed scan results are stored strictly in volatile browser memory (Zustand) and are
              cleared automatically on page refresh or via the &ldquo;Clear Session&rdquo; control.
            </li>
            <li>
              Sensitive query parameters (such as OTPs, session tokens, API keys, Aadhaar/PAN
              identifiers, and credentials) are masked as <code className="text-[#37E5DB]">[REDACTED]</code>{' '}
              in reports and JSON exports.
            </li>
            <li>
              Optional server-side reputation caching uses keyed HMAC-SHA256 digests with strict TTL
              expiration so raw URLs are never stored as plaintext cache keys.
            </li>
          </ul>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 text-[14px]">
            3. Explicit Per-Lookup Threat Intelligence Consent
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            External reputation checks (such as Google Safe Browsing v5 hash-prefix queries or
            abuse.ch URLhaus lookups) are disabled until you explicitly approve a per-lookup consent
            prompt. Private/internal IPs and URLs containing sensitive parameters are automatically
            blocked from external lookup.
          </p>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 flex items-center gap-2 text-[14px]">
            <Lock className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
            <span>4. Cookies &amp; Optional Analytics</span>
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            We use essential browser storage solely to remember your cookie consent preference
            (<code className="text-[#E6EBEB]">cs_cookie_consent</code>). Anonymous product analytics
            (route views and aggregate scan counts, never submitted URLs or message text) run only if
            you opt in via the Cookie Banner or{' '}
            <Link href="/settings" className="text-[#37E5DB] hover:underline">
              Workspace Settings
            </Link>
            .
          </p>
        </section>

        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2 text-[14px]">5. Contact Our Privacy Desk</h2>
          <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
            For privacy questions or data inquiries, email{' '}
            <a
              href={`mailto:${SITE_CONFIG.contact.privacyEmail}`}
              className="cs-mono-meta text-[#37E5DB] hover:underline"
            >
              {SITE_CONFIG.contact.privacyEmail}
            </a>{' '}
            or submit a request via the{' '}
            <Link href="/contact" className="text-[#37E5DB] hover:underline">
              Contact Page
            </Link>
            .
          </p>
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
