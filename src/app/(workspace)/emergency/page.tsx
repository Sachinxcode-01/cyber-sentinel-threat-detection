import type { Metadata } from 'next';
import { PhoneCall, ShieldAlert } from 'lucide-react';
import { WorkspacePlaceholder } from '@/components/layout/WorkspacePlaceholder';

export const metadata: Metadata = {
  title: 'Emergency Help',
  description:
    'Immediate containment steps and official reporting helplines (India 1930 and international fraud centers) for active cyber fraud incidents.',
};

export default function EmergencyPage() {
  return (
    <WorkspacePlaceholder
      title="Emergency Cyber Fraud Support"
      description="Immediate steps if you suspect financial fraud, identity impersonation, or a digital arrest scam."
      phaseTarget="Immediate Public Safety Checklist"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <section className="cs-card border-[#3A2224] p-4">
          <div className="mb-2 flex items-center gap-2 text-[#EF4444]">
            <ShieldAlert className="h-4 w-4" />
            <h2 className="text-[13px] font-medium">Immediate Containment Steps</h2>
          </div>
          <ol className="list-decimal space-y-2 pl-4 text-[12px] text-[#B8C0C1]">
            <li>Disconnect any active video call or remote screen-sharing app immediately.</li>
            <li>Call your bank&apos;s official helpline on the back of your card to freeze transfers.</li>
            <li>Do not delete scam chat logs or transaction IDs — keep them as evidence.</li>
            <li>Change banking and email passwords from a separate trusted device.</li>
          </ol>
        </section>

        <section className="cs-card p-4">
          <div className="mb-2 flex items-center gap-2 text-[#19C0BA]">
            <PhoneCall className="h-4 w-4" />
            <h2 className="text-[13px] font-medium">Official Reporting Channels</h2>
          </div>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li>
              <strong className="text-[#E6EBEB]">India Cyber Crime Helpline:</strong> Dial{' '}
              <span className="cs-mono-meta text-[#37E5DB]">1930</span> or report at your official
              national cybercrime portal.
            </li>
            <li>
              <strong className="text-[#E6EBEB]">International Users:</strong> Contact your local
              police non-emergency line and national fraud reporting center (e.g., IC3, Action
              Fraud, Scamwatch).
            </li>
          </ul>
        </section>
      </div>
    </WorkspacePlaceholder>
  );
}
