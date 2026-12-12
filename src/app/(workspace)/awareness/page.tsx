import type { Metadata } from 'next';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Awareness Centre',
  description:
    'Plain-language cybersecurity awareness guides covering digital arrest scams, suspicious links, mobile app hygiene, and family safety.',
};

const AWARENESS_TOPICS = [
  {
    title: 'Recognizing Digital Arrest Scams',
    points: [
      'No government agency or police unit places citizens under "digital arrest" over WhatsApp or Skype.',
      'Never transfer money to a "verification account" or "escrow" to prove innocence.',
    ],
  },
  {
    title: 'Checking Suspicious Links Safely',
    points: [
      'Inspect the root domain right before the first single slash, not subdomain brand names.',
      'Avoid clicking shortened links in urgent SMS messages claiming account suspension.',
    ],
  },
  {
    title: 'Safe Mobile App Hygiene',
    points: [
      'Install banking and utility apps only from official app stores, never via APK links in chat.',
      'Deny Accessibility Service and SMS permissions to unrelated utility or loan apps.',
    ],
  },
  {
    title: 'Senior Citizen & Family Protection',
    points: [
      'Pause and verify with a trusted family member before acting on any urgent financial demand.',
      'Never share OTPs, UPI PINs, or remote screen-sharing codes with unknown callers.',
    ],
  },
];

export default function AwarenessPage() {
  return (
    <WorkspacePlaceholder
      title="Cybersecurity Awareness Centre"
      description="Plain-language guidance for citizens, students, professionals, and senior citizens."
      phaseTarget="Phase 01 Public Safety Guide"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {AWARENESS_TOPICS.map((topic) => (
          <section key={topic.title} className="cs-card p-4">
            <h2 className="cs-card-title mb-2.5">{topic.title}</h2>
            <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
              {topic.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </WorkspacePlaceholder>
  );
}
