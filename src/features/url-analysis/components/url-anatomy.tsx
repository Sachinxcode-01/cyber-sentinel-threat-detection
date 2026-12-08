'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Eye, Info, ShieldAlert } from 'lucide-react';
import type { FullUrlAnalysisResult } from '@/core/url/types';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

interface AnatomySegment {
  id: string;
  label: string;
  value: string;
  meaning: string;
  indicators: string[];
  tone: 'primary' | 'caution' | 'high' | 'neutral';
}

function buildAnatomySegments(analysis: FullUrlAnalysisResult): AnatomySegment[] {
  const { parsed, protocolInfo, domainInfo, unicodeInfo, brandInfo, queryInfo } = analysis;
  const segments: AnatomySegment[] = [];

  const displayProtocol = parsed.protocol.replace(/^https:/i, 'hxxps:').replace(/^http:/i, 'hxxp:');
  segments.push({
    id: 'protocol',
    label: 'Protocol',
    value: parsed.valid ? `${displayProtocol}//` : displayProtocol,
    meaning: protocolInfo.isDangerousScheme
      ? 'Executable or inline non-web scheme that can run code or invoke handlers.'
      : protocolInfo.isUnencryptedHttp
        ? 'Unencrypted HTTP transport; content and credentials are not TLS-encrypted.'
        : 'Encrypted HTTPS web protocol (note: TLS alone does not prove site legitimacy).',
    indicators: protocolInfo.warnings,
    tone: protocolInfo.isDangerousScheme
      ? 'high'
      : protocolInfo.isUnencryptedHttp
        ? 'caution'
        : 'primary',
  });

  if (parsed.hasEmbeddedCredentials) {
    segments.push({
      id: 'userinfo',
      label: 'Embedded Credentials (@)',
      value: '[REDACTED_USERINFO]@',
      meaning:
        'Username/password section before @ can trick readers into trusting the left-hand label.',
      indicators: ['Embedded authentication authority detected'],
      tone: 'high',
    });
  }

  if (parsed.subdomain) {
    const subMatches = brandInfo.matches.filter((m) => m.matchType === 'subdomain');
    segments.push({
      id: 'subdomain',
      label: 'Subdomain',
      value: `${parsed.subdomain}.`,
      meaning:
        'Controlled by the registrable domain owner; attackers often place trusted brand names here.',
      indicators: [
        ...(domainInfo.subdomainDepth >= 3
          ? [`Deeply nested (${domainInfo.subdomainDepth} levels)`]
          : []),
        ...subMatches.map((m) => m.explanation),
      ],
      tone: subMatches.length > 0 ? 'high' : domainInfo.subdomainDepth >= 3 ? 'caution' : 'neutral',
    });
  }

  if (parsed.ipAddress.isIp) {
    segments.push({
      id: 'ip-host',
      label: `Raw IPv${parsed.ipAddress.version ?? ''} Host`,
      value: parsed.asciiHostname,
      meaning: 'Numeric host address without a registered public domain name.',
      indicators: parsed.ipAddress.explanation ? [parsed.ipAddress.explanation] : [],
      tone: 'high',
    });
  } else if (parsed.registrableDomain) {
    const baseName = domainInfo.domainWithoutSuffix ?? parsed.registrableDomain;
    const suffix = domainInfo.publicSuffix ? `.${domainInfo.publicSuffix}` : '';
    const domainBrandMatches = brandInfo.matches.filter((m) => m.matchType !== 'subdomain');

    segments.push({
      id: 'registrable-domain',
      label: 'Registrable Domain',
      value: baseName,
      meaning:
        'The actual registered organization/domain authority responsible for this destination.',
      indicators: [
        ...(brandInfo.isOfficialVerifiedDomain && brandInfo.matchedOfficialOrganization
          ? [`Matches verified official domain (${brandInfo.matchedOfficialOrganization})`]
          : []),
        ...unicodeInfo.warnings,
        ...domainBrandMatches.map((m) => m.explanation),
      ],
      tone:
        domainBrandMatches.length > 0 ||
        unicodeInfo.hasMixedScriptLabels ||
        unicodeInfo.confusableMatches.length > 0
          ? 'high'
          : 'primary',
    });

    if (suffix) {
      segments.push({
        id: 'public-suffix',
        label: 'Public Suffix (TLD)',
        value: suffix,
        meaning: 'Top-level or effective public suffix resolved via public-suffix list (tldts).',
        indicators: domainInfo.hasSuspiciousTld
          ? [`Uncommon TLD (${suffix}) commonly observed in disposable campaigns`]
          : [],
        tone: domainInfo.hasSuspiciousTld ? 'caution' : 'neutral',
      });
    }
  } else if (parsed.valid) {
    segments.push({
      id: 'hostname',
      label: 'Hostname',
      value: parsed.asciiHostname,
      meaning: 'Unregistered or local hostname without a public suffix.',
      indicators: parsed.ipAddress.explanation ? [parsed.ipAddress.explanation] : [],
      tone: parsed.ipAddress.isInternalOrRestricted ? 'high' : 'neutral',
    });
  }

  if (parsed.port) {
    segments.push({
      id: 'port',
      label: 'Port',
      value: `:${parsed.port}`,
      meaning: 'Explicit TCP port number.',
      indicators: protocolInfo.isUnusualPort ? [`Non-standard web port :${parsed.port}`] : [],
      tone: protocolInfo.isUnusualPort ? 'caution' : 'neutral',
    });
  }

  if (parsed.path && parsed.path !== '/') {
    segments.push({
      id: 'path',
      label: 'Path',
      value: parsed.path,
      meaning: 'Resource path requested on the destination server.',
      indicators: analysis.hasSuspiciousExtension
        ? ['Points directly to an installer or executable file extension']
        : [],
      tone: analysis.hasSuspiciousExtension ? 'high' : 'neutral',
    });
  }

  if (parsed.redactedQueryParams.length > 0) {
    const queryPreview = parsed.redactedQueryParams
      .map((q) => `${q.key}=${q.redacted ? '[REDACTED]' : q.value}`)
      .join('&');
    segments.push({
      id: 'query',
      label: 'Query Parameters',
      value: `?${queryPreview}`,
      meaning:
        'Key-value parameters passed to the page; sensitive values are masked automatically.',
      indicators: [
        ...(queryInfo.hasSensitiveParams
          ? [`Sensitive keys redacted (${queryInfo.sensitiveParamKeys.join(', ')})`]
          : []),
        ...(queryInfo.hasRedirectParams
          ? [`Redirect-style parameter (${queryInfo.redirectParamKeys.join(', ')})`]
          : []),
      ],
      tone: queryInfo.hasRedirectParams || queryInfo.hasSensitiveParams ? 'caution' : 'neutral',
    });
  }

  return segments;
}

const TONE_STYLES: Record<AnatomySegment['tone'], string> = {
  primary: 'border-[#1B4A4A] bg-[#0B2324] text-[#37E5DB]',
  caution: 'border-[#4D3B12] bg-[#211A0A] text-[#FDE047]',
  high: 'border-[#5E2326] bg-[#291113] text-[#FCA5A5]',
  neutral: 'border-[#1E2E30] bg-[#0C1618] text-[#D8E0E0]',
};

export function UrlAnatomy({ analysis }: { analysis: FullUrlAnalysisResult }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const segments = buildAnatomySegments(analysis);
  const [activeId, setActiveId] = useState<string>(segments[0]?.id ?? 'protocol');

  const activeSegment = segments.find((s) => s.id === activeId) ?? segments[0];

  useGSAP(
    () => {
      if (!containerRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.cs-anatomy-token',
          { opacity: 0, y: 4 },
          { opacity: 1, y: 0, duration: 0.22, stagger: 0.035, ease: 'power2.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [analysis.parsed.defangedUrl] },
  );

  return (
    <section
      ref={containerRef}
      aria-label="Interactive URL Anatomy Visualization"
      className="cs-card p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <h2 className="cs-card-title">Interactive URL Anatomy (Inert Defanged Inspection)</h2>
        </div>
        <span className="text-[10.5px] text-[#7D8587]">
          Hover or focus any segment to inspect its role &amp; risk indicators
        </span>
      </div>

      {/* Defanged non-clickable interactive segment strip */}
      <div
        role="group"
        aria-label="URL Component Segments"
        className="flex flex-wrap items-center gap-1.5 rounded-[9px] border border-[#18282A] bg-[#060C0E] p-3"
      >
        {segments.map((seg) => {
          const isActive = seg.id === activeSegment?.id;
          return (
            <button
              key={seg.id}
              type="button"
              onMouseEnter={() => setActiveId(seg.id)}
              onFocus={() => setActiveId(seg.id)}
              onClick={() => setActiveId(seg.id)}
              aria-pressed={isActive}
              className={cn(
                'cs-anatomy-token cs-mono-meta inline-flex flex-col items-start rounded-md border px-2.5 py-1.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#37E5DB] focus-visible:outline-none',
                TONE_STYLES[seg.tone],
                isActive && 'ring-1 ring-[#37E5DB]',
              )}
            >
              <span className="text-[9px] font-medium tracking-wider uppercase opacity-75">
                {seg.label}
              </span>
              <span className="max-w-65 text-[12px] font-medium break-all">{seg.value}</span>
            </button>
          );
        })}
      </div>

      {/* Focused Segment Explanation Panel */}
      {activeSegment && (
        <div
          aria-live="polite"
          className="mt-3 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#FBFBFB]">{activeSegment.label}</span>
            <span className="cs-mono-meta text-[11px] break-all text-[#37E5DB]">
              {activeSegment.value}
            </span>
          </div>
          <p className="mt-1 text-[#B8C0C1]">{activeSegment.meaning}</p>

          {activeSegment.indicators.length > 0 ? (
            <ul className="mt-2 space-y-1 border-t border-[#142022] pt-2 text-[11px] text-[#FDE047]">
              {activeSegment.indicators.map((ind) => (
                <li key={ind} className="flex items-start gap-1.5">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{ind}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 border-t border-[#142022] pt-2 text-[10.5px] text-[#7D8587]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
              <span>No isolated structural warning on this component alone.</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
