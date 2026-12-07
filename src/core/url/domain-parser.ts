import { parse as parseDomain } from 'tldts';
import type { DomainParseInfo } from '@/core/url/types';
import { SUSPICIOUS_TLDS } from '@/data/trusted-domains';

export function parseDomainComponents(hostname: string, isIp: boolean): DomainParseInfo {
  if (!hostname || isIp) {
    return {
      hostname,
      registrableDomain: null,
      publicSuffix: null,
      domainWithoutSuffix: null,
      subdomain: null,
      subdomainDepth: 0,
      isIp,
      hasSuspiciousTld: false,
    };
  }

  const info = parseDomain(hostname, { allowPrivateDomains: true });
  const subdomain = info.subdomain || null;
  const subdomainDepth = subdomain ? subdomain.split('.').filter(Boolean).length : 0;
  const publicSuffix = info.publicSuffix ?? null;
  const lastSuffixPart = publicSuffix?.split('.').pop()?.toLowerCase() ?? '';

  return {
    hostname,
    registrableDomain: info.domain ?? null,
    publicSuffix,
    domainWithoutSuffix: info.domainWithoutSuffix?.toLowerCase() ?? null,
    subdomain,
    subdomainDepth,
    isIp: false,
    hasSuspiciousTld: lastSuffixPart.length > 0 && SUSPICIOUS_TLDS.has(lastSuffixPart),
  };
}
