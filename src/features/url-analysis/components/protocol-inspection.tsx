import { Lock } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';

export function ProtocolInspection({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const { protocolInfo } = analysis;

  return (
    <section aria-label="Protocol and Authority Inspection" className="cs-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <h2 className="cs-card-title">Protocol &amp; Authority Inspection</h2>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11.5px]">
        <div>
          <dt className="text-[#6E7678]">Scheme / Protocol</dt>
          <dd className="cs-mono-meta text-[#FBFBFB]">{protocolInfo.protocol}</dd>
        </div>
        <div>
          <dt className="text-[#6E7678]">Port</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {protocolInfo.port ? `:${protocolInfo.port}` : 'Default'}
            {protocolInfo.isUnusualPort ? ' (Non-standard)' : ''}
          </dd>
        </div>
        <div>
          <dt className="text-[#6E7678]">Embedded Credentials (@)</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {protocolInfo.hasEmbeddedCredentials ? 'Detected (Warning)' : 'None'}
          </dd>
        </div>
        <div>
          <dt className="text-[#6E7678]">Dangerous Scheme</dt>
          <dd className="cs-mono-meta text-[#E6EBEB]">
            {protocolInfo.isDangerousScheme ? 'Yes (Executable/Inline)' : 'No'}
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-[10.5px] text-[#7D8587]">
        Transport note: HTTPS does not prove a website is legitimate, and an HTTP URL alone does
        not establish malicious intent. TLS certificates are not probed in Phase 03.
      </p>
    </section>
  );
}
