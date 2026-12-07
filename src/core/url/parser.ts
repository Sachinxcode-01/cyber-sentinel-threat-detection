import { defangUrl, isDangerousUrlScheme } from '@/core/security/safe-url';
import { parseDomainComponents } from '@/core/url/domain-parser';
import { inspectIpAndInternalHost } from '@/core/url/ip-address-inspector';
import { inspectQueryParameters } from '@/core/url/query-inspector';
import type { ParsedUrlComponents } from '@/core/url/types';
import { decodeHostnameToUnicode } from '@/core/url/unicode-inspector';

function normalizeInputForWhatwgParse(raw: string): string {
  const trimmed = raw.trim();
  const refanged = trimmed
    .replace(/^hxxps:\/\//i, 'https://')
    .replace(/^hxxp:\/\//i, 'http://');
  if (/^www\./i.test(refanged)) {
    return `http://${refanged}`;
  }
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(refanged)) {
    return `http://${refanged}`;
  }
  return refanged;
}

export function extractRawHostnameSlice(rawUrl: string): string {
  const refanged = rawUrl
    .trim()
    .replace(/^hxxps:\/\//i, 'https://')
    .replace(/^hxxp:\/\//i, 'http://');
  const schemeSep = refanged.indexOf('://');
  const afterScheme = schemeSep !== -1 ? refanged.slice(schemeSep + 3) : refanged;
  const authority = afterScheme.split(/[/?#]/)[0] ?? '';
  const atIdx = authority.lastIndexOf('@');
  const hostPort = atIdx !== -1 ? authority.slice(atIdx + 1) : authority;
  if (hostPort.startsWith('[')) {
    const close = hostPort.indexOf(']');
    return close !== -1 ? hostPort.slice(0, close + 1) : hostPort;
  }
  return hostPort.split(':')[0] ?? hostPort;
}

/**
 * Parses a submitted URL using WHATWG URL + tldts + canonical IP inspection.
 * Always preserves originalInput separately from normalized representations.
 */
export function parseUrlComponents(rawInput: string): ParsedUrlComponents {
  const trimmed = rawInput.trim();
  const defanged = defangUrl(trimmed);

  if (isDangerousUrlScheme(trimmed)) {
    const scheme = trimmed.split(':')[0]?.toLowerCase() ?? 'unknown';
    return {
      originalInput: rawInput,
      defangedUrl: defanged,
      normalizedInput: trimmed,
      valid: false,
      parseError: `Executable or non-web scheme (${scheme}:)`,
      protocol: `${scheme}:`,
      hostname: '(none)',
      asciiHostname: '(none)',
      unicodeHostname: '(none)',
      registrableDomain: null,
      publicSuffix: null,
      subdomain: null,
      port: null,
      path: trimmed.slice(scheme.length + 1, 160),
      queryParamNames: [],
      redactedQueryParams: [],
      hasFragment: false,
      hasEmbeddedCredentials: false,
      ipAddress: inspectIpAndInternalHost(''),
    };
  }

  const normalizedInput = normalizeInputForWhatwgParse(trimmed);
  let parsed: URL | null = null;
  try {
    parsed = new URL(normalizedInput);
  } catch {
    parsed = null;
  }

  if (!parsed || !parsed.hostname) {
    return {
      originalInput: rawInput,
      defangedUrl: defanged,
      normalizedInput,
      valid: false,
      parseError: 'Malformed URL structure — unable to parse a valid hostname.',
      protocol: 'unknown',
      hostname: '(unparsed)',
      asciiHostname: '(unparsed)',
      unicodeHostname: '(unparsed)',
      registrableDomain: null,
      publicSuffix: null,
      subdomain: null,
      port: null,
      path: '',
      queryParamNames: [],
      redactedQueryParams: [],
      hasFragment: false,
      hasEmbeddedCredentials: false,
      ipAddress: inspectIpAndInternalHost(''),
    };
  }

  const asciiHostname = parsed.hostname.toLowerCase();
  const unicodeHostname = decodeHostnameToUnicode(asciiHostname);
  const ipAddress = inspectIpAndInternalHost(asciiHostname);
  const domainInfo = parseDomainComponents(asciiHostname, ipAddress.isIp);
  const queryInfo = inspectQueryParameters(parsed.searchParams);

  return {
    originalInput: rawInput,
    defangedUrl: defanged,
    normalizedInput: parsed.href,
    valid: true,
    parseError: null,
    protocol: parsed.protocol.toLowerCase(),
    hostname: asciiHostname,
    asciiHostname,
    unicodeHostname,
    registrableDomain: domainInfo.registrableDomain,
    publicSuffix: domainInfo.publicSuffix,
    subdomain: domainInfo.subdomain,
    port: parsed.port || null,
    path: parsed.pathname || '/',
    queryParamNames: queryInfo.parameterNames,
    redactedQueryParams: queryInfo.redactedParams,
    hasFragment: parsed.hash.length > 0,
    hasEmbeddedCredentials: Boolean(parsed.username || parsed.password),
    ipAddress,
  };
}
