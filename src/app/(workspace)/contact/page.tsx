import type { Metadata } from 'next';
import Image from 'next/image';
import { Clock, Mail, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Contact & Incident Support',
  description:
    'Contact CyberSentinel Trust & Safety, report deceptive scam campaigns, flag false positives, or access verified cybercrime helplines.',
};

export default function ContactPage() {
  const { contact } = SITE_CONFIG;

  return (
    <WorkspacePlaceholder
      title="Contact CyberSentinel"
      description="Reach our Trust & Safety desk for scam campaign reports, false-positive reviews, privacy inquiries, or accessibility support."
      phaseTarget="Direct Support Desk"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>

        <aside aria-label="Official CyberSentinel contact details" className="space-y-3 lg:col-span-5">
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
              <span>Verified Contact Channels</span>
            </h2>

            <dl className="space-y-3 text-[12px]">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Security &amp; Threat Desk</dt>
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
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Support Line &amp; Helpline</dt>
                  <dd className="space-y-0.5 text-[#9A9E9F]">
                    <div>
                      Support:{' '}
                      <a href={contact.phoneHref} className="cs-mono-meta text-[#E6EBEB] hover:text-[#37E5DB]">
                        {contact.phoneDisplay}
                      </a>
                    </div>
                    <div>
                      India National Cyber Crime Helpline:{' '}
                      <a href="tel:1930" className="cs-mono-meta font-semibold text-[#37E5DB] hover:underline">
                        {contact.emergencyHelpline}
                      </a>
                    </div>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Operating Hours</dt>
                  <dd className="text-[#9A9E9F]">{contact.hours}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-[#E6EBEB]">Location</dt>
                  <dd className="text-[#9A9E9F]">{contact.address}</dd>
                </div>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </WorkspacePlaceholder>
  );
}
