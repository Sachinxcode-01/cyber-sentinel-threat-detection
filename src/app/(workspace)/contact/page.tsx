import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Clock, ExternalLink, Mail, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';
import { PageHeader } from '@/components/ui/page-header';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Contact & Incident Support',
  description:
    'Contact the CyberSentinel project desk to report scam patterns, flag false positives, or access official government cybercrime helplines.',
};

export default function ContactPage() {
  const { contact } = SITE_CONFIG;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 md:px-6">
      <PageHeader
        title="Contact CyberSentinel"
        description="Reach the project desk for scam pattern reports, false-positive reviews, privacy inquiries, or accessibility feedback."
        eyebrow="Project Support Desk"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>

        <aside aria-label="CyberSentinel project contact and official reporting channels" className="space-y-3 lg:col-span-5">
          <section className="cs-card overflow-hidden p-4">
            <div className="mb-3 overflow-hidden rounded-lg border border-[#182628] bg-[#060D0F]">
              <Image
                src="/branding/banner.webp"
                alt="CyberSentinel Threat Defense Operations Center emblem and network security banner"
                width={1920}
                height={1080}
                className="h-32 w-full object-cover"
                priority={false}
              />
            </div>

            <h2 className="cs-card-title mb-3 flex items-center gap-2 text-[13.5px]">
              <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span>Project Contact Channels</span>
            </h2>

            <dl className="space-y-3 text-[12px]">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Security &amp; False-Positive Desk</dt>
                  <dd>
                    <a
                      href={`mailto:${contact.securityEmail}`}
                      className="cs-mono-meta text-[#37E5DB] hover:underline"
                    >
                      {contact.securityEmail}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Support &amp; Privacy Inquiries</dt>
                  <dd className="space-y-0.5">
                    <div>
                      <a
                        href={`mailto:${contact.supportEmail}`}
                        className="cs-mono-meta text-[#B8C0C1] hover:text-[#37E5DB] hover:underline"
                      >
                        {contact.supportEmail}
                      </a>
                    </div>
                    <div>
                      <a
                        href={`mailto:${contact.privacyEmail}`}
                        className="cs-mono-meta text-[#B8C0C1] hover:text-[#37E5DB] hover:underline"
                      >
                        {contact.privacyEmail}
                      </a>
                    </div>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Availability</dt>
                  <dd className="text-[#9A9E9F]">{contact.hours}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Project Context</dt>
                  <dd className="text-[#9A9E9F]">{contact.projectAffiliation}</dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="cs-card border-[#3A2224] bg-[#140A0B]/90 p-4">
            <h2 className="cs-card-title mb-2 flex items-center gap-2 text-[13.5px] text-[#FCA5A5]">
              <PhoneCall className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
              <span>Official Government Cybercrime Reporting</span>
            </h2>
            <p className="text-[11.5px] leading-relaxed text-[#D8C5C6]">
              CyberSentinel is an independent academic project—not a government helpline and cannot
              freeze bank accounts or file complaints on your behalf. For active fraud in India:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="tel:1930"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-[#3B1518] px-3 py-1.5 text-[11.5px] font-semibold text-[#FEE2E2] hover:bg-[#4D1B1F]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dial 1930 (India)</span>
              </a>
              <a
                href={contact.emergencyPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132728]"
              >
                <span>cybercrime.gov.in</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <Link
                href="/emergency"
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#FCA5A5] hover:underline"
              >
                Emergency Containment Guide →
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
