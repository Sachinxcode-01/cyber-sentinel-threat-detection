'use client';

import Image from 'next/image';
import Link from 'next/link';
import { PhoneCall } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useComplianceStore } from '@/stores/compliance-store';

const FOOTER_LINKS = [
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Legal & Compliance', href: '/legal' },
  { label: 'Cookie Policy', href: '/legal/cookie-consent' },
  { label: 'Data Security', href: '/legal/data-security' },
] as const;

export function WorkspaceFooter() {
  const reopenBanner = useComplianceStore((s) => s.reopenBanner);
  const { user } = useSupabaseAuth();
  const { contact } = SITE_CONFIG;

  return (
    <footer
      aria-label="Legal, contact, and compliance footer"
      className="border-t border-[#111B1D] bg-[#020607] px-4 pt-4 pb-20 text-[11px] text-[#8A9496] md:px-6 md:pb-4"
    >
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2.5">
          <Image
            src="/logo.webp"
            alt="CyberSentinel Threat Detection Platform emblem"
            width={22}
            height={22}
            className="mt-0.5 h-5.5 w-5.5 shrink-0 rounded-[5px] border border-[#1C292B]"
          />
          <div>
            <p className="text-[#9A9E9F]">
              {SITE_CONFIG.name} ·{' '}
              {user
                ? 'Authenticated Workspace · Redacted Sync Only'
                : 'Public Guest Mode · Local-first analysis with zero persistent user tracking.'}
            </p>
            <p className="mt-0.5 text-[10.5px] text-[#8A9496]">
              Project Security Desk:{' '}
              <a
                href={`mailto:${contact.securityEmail}`}
                className="cs-mono-meta text-[#9A9E9F] transition-colors hover:text-[#37E5DB]"
              >
                {contact.securityEmail}
              </a>{' '}
              · Official Cybercrime Portal:{' '}
              <a
                href={contact.emergencyPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cs-mono-meta text-[#9A9E9F] transition-colors hover:text-[#37E5DB]"
              >
                cybercrime.gov.in
              </a>
            </p>
          </div>
        </div>

        <nav aria-label="Footer and legal links" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-[#37E5DB]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/emergency"
            className="inline-flex items-center gap-1 text-[#FCA5A5] transition-colors hover:text-[#FECACA]"
          >
            <PhoneCall className="h-3 w-3" aria-hidden="true" />
            <span>Helpline {contact.emergencyHelpline}</span>
          </Link>
          <button
            type="button"
            onClick={reopenBanner}
            className="text-left text-[#9A9E9F] transition-colors hover:text-[#37E5DB]"
          >
            Cookie Preferences
          </button>
        </nav>
      </div>
    </footer>
  );
}
