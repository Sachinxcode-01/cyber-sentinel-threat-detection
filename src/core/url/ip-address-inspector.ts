import type { IpAddressInspection, IpClassification } from '@/core/url/types';

const DOTTED_DECIMAL_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const SINGLE_DEC_INT_RE = /^\d+$/;
const SINGLE_HEX_INT_RE = /^0x[0-9a-f]+$/i;
const SINGLE_OCT_INT_RE = /^0[0-7]+$/;
const SHORTHAND_DOT_PART_RE = /^(0x[0-9a-f]+|0[0-7]*|[1-9]\d*)$/i;

const INTERNAL_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

function parseIpv4Part(token: string): number | null {
  if (/^0x[0-9a-f]+$/i.test(token)) {
    const val = Number.parseInt(token.slice(2), 16);
    return Number.isSafeInteger(val) && val >= 0 && val <= 0xffffffff ? val : null;
  }
  if (/^0[0-7]+$/.test(token)) {
    const val = Number.parseInt(token.slice(1), 8);
    return Number.isSafeInteger(val) && val >= 0 && val <= 0xffffffff ? val : null;
  }
  if (/^\d+$/.test(token)) {
    const val = Number.parseInt(token, 10);
    return Number.isSafeInteger(val) && val >= 0 && val <= 0xffffffff ? val : null;
  }
  return null;
}

function uint32ToIpv4Tuple(value: number): [number, number, number, number] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function parseAlternateIpv4(cleanedHost: string): {
  octets: [number, number, number, number];
  isAlternate: boolean;
} | null {
  const stdMatch = DOTTED_DECIMAL_RE.exec(cleanedHost);
  if (stdMatch) {
    const a = Number(stdMatch[1]);
    const b = Number(stdMatch[2]);
    const c = Number(stdMatch[3]);
    const d = Number(stdMatch[4]);
    const hasLeadingZero = [stdMatch[1], stdMatch[2], stdMatch[3], stdMatch[4]].some(
      (part) => part !== undefined && part.length > 1 && part.startsWith('0'),
    );
    if (hasLeadingZero) {
      // Treat dotted octal parts (e.g. 0177.0.0.1) as alternate IPv4
      const octA = parseIpv4Part(stdMatch[1]!);
      const octB = parseIpv4Part(stdMatch[2]!);
      const octC = parseIpv4Part(stdMatch[3]!);
      const octD = parseIpv4Part(stdMatch[4]!);
      if (
        octA !== null &&
        octB !== null &&
        octC !== null &&
        octD !== null &&
        octA <= 255 &&
        octB <= 255 &&
        octC <= 255 &&
        octD <= 255
      ) {
        return { octets: [octA, octB, octC, octD], isAlternate: true };
      }
    }
    if (a <= 255 && b <= 255 && c <= 255 && d <= 255) {
      return { octets: [a, b, c, d], isAlternate: false };
    }
    return null;
  }

  // Single 32-bit decimal, hex, or octal integer (e.g. 2130706433 or 0x7f000001)
  if (
    SINGLE_DEC_INT_RE.test(cleanedHost) ||
    SINGLE_HEX_INT_RE.test(cleanedHost) ||
    SINGLE_OCT_INT_RE.test(cleanedHost)
  ) {
    const val = parseIpv4Part(cleanedHost);
    if (val !== null) {
      return { octets: uint32ToIpv4Tuple(val), isAlternate: true };
    }
    return null;
  }

  // Shorthand or mixed radix dotted IPv4 (2-4 parts, e.g. 127.1, 0x7f.0.0.1, 127.0.1)
  const parts = cleanedHost.split('.');
  if (parts.length >= 2 && parts.length <= 4 && parts.every((p) => SHORTHAND_DOT_PART_RE.test(p))) {
    const nums = parts.map((p) => parseIpv4Part(p));
    if (nums.some((n) => n === null)) return null;
    const vals = nums as number[];
    if (vals.length === 2) {
      if (vals[0]! <= 0xff && vals[1]! <= 0xffffff) {
        const tail = uint32ToIpv4Tuple(vals[1]!);
        return { octets: [vals[0]!, tail[1], tail[2], tail[3]], isAlternate: true };
      }
    } else if (vals.length === 3) {
      if (vals[0]! <= 0xff && vals[1]! <= 0xff && vals[2]! <= 0xffff) {
        const tail = uint32ToIpv4Tuple(vals[2]!);
        return { octets: [vals[0]!, vals[1]!, tail[2], tail[3]], isAlternate: true };
      }
    } else if (vals.length === 4) {
      if (vals.every((v) => v <= 0xff)) {
        return { octets: [vals[0]!, vals[1]!, vals[2]!, vals[3]!], isAlternate: true };
      }
    }
  }

  return null;
}

function classifyIpv4Octets(octets: [number, number, number, number]): IpClassification {
  const [a, b, c, d] = octets;
  if (a === 169 && b === 254 && (c === 169 && d === 254 || c === 170 && d === 2)) {
    return 'cloud-metadata';
  }
  if (a === 127) return 'loopback';
  if (a === 0) return 'unspecified';
  if (a === 10) return 'private-rfc1918';
  if (a === 172 && b >= 16 && b <= 31) return 'private-rfc1918';
  if (a === 192 && b === 168) return 'private-rfc1918';
  if (a === 100 && b >= 64 && b <= 127) return 'cgnat';
  if (a === 169 && b === 254) return 'link-local';
  if (a === 192 && b === 0 && c === 0) return 'reserved';
  if (a === 192 && b === 0 && c === 2) return 'reserved';
  if (a === 198 && (b === 18 || b === 19)) return 'reserved';
  if (a === 198 && b === 51 && c === 100) return 'reserved';
  if (a === 203 && b === 0 && c === 113) return 'reserved';
  if (a >= 224 && a <= 239) return 'multicast';
  if (a >= 240) return 'reserved';
  return 'public';
}

function parseIpv6Groups(raw: string): number[] | null {
  const withoutZone = raw.split('%')[0] ?? raw;
  const lower = withoutZone.toLowerCase();
  if (!lower.includes(':')) return null;

  const doubleColonParts = lower.split('::');
  if (doubleColonParts.length > 2) return null;

  const parseSegmentList = (segStr: string): number[] | null => {
    if (!segStr) return [];
    const tokens = segStr.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      if (tok.includes('.')) {
        // Embedded IPv4 allowed only as trailing component
        if (i !== tokens.length - 1) return null;
        const ipv4 = parseAlternateIpv4(tok);
        if (!ipv4 || ipv4.isAlternate) return null;
        const [a, b, c, d] = ipv4.octets;
        out.push((a << 8) | b, (c << 8) | d);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(Number.parseInt(tok, 16));
      }
    }
    return out;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSegmentList(doubleColonParts[0]!);
    return groups && groups.length === 8 ? groups : null;
  }

  const left = parseSegmentList(doubleColonParts[0]!);
  const right = parseSegmentList(doubleColonParts[1]!);
  if (!left || !right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array<number>(missing).fill(0), ...right];
}

function formatCanonicalIpv6(groups: number[]): string {
  return groups.map((g) => g.toString(16).padStart(4, '0')).join(':');
}

function classifyIpv6Groups(groups: number[]): {
  classification: IpClassification;
  mappedIpv4?: [number, number, number, number];
} {
  const isAllZeroExceptLast = (lastVal: number) =>
    groups.slice(0, 7).every((g) => g === 0) && groups[7] === lastVal;

  if (isAllZeroExceptLast(0)) return { classification: 'unspecified' };
  if (isAllZeroExceptLast(1)) return { classification: 'loopback' };

  // IPv4-mapped (::ffff:a.b.c.d) or IPv4-compatible (::a.b.c.d)
  const isV4Mapped =
    groups[0] === 0 &&
    groups[1] === 0 &&
    groups[2] === 0 &&
    groups[3] === 0 &&
    groups[4] === 0 &&
    (groups[5] === 0xffff || groups[5] === 0);
  if (isV4Mapped) {
    const a = (groups[6]! >>> 8) & 0xff;
    const b = groups[6]! & 0xff;
    const c = (groups[7]! >>> 8) & 0xff;
    const d = groups[7]! & 0xff;
    const octets: [number, number, number, number] = [a, b, c, d];
    return {
      classification: classifyIpv4Octets(octets),
      mappedIpv4: octets,
    };
  }

  // AWS/Cloud IPv6 metadata fd00:ec2::254
  if (
    groups[0] === 0xfd00 &&
    groups[1] === 0x0ec2 &&
    groups[2] === 0 &&
    groups[3] === 0 &&
    groups[4] === 0 &&
    groups[5] === 0 &&
    groups[6] === 0 &&
    groups[7] === 0x0254
  ) {
    return { classification: 'cloud-metadata' };
  }

  // Unique Local Addresses fc00::/7
  if ((groups[0]! & 0xfe00) === 0xfc00) return { classification: 'ula' };
  // Link-local fe80::/10
  if ((groups[0]! & 0xffc0) === 0xfe80) return { classification: 'link-local' };
  // Multicast ff00::/8
  if ((groups[0]! & 0xff00) === 0xff00) return { classification: 'multicast' };

  return { classification: 'public' };
}

const RESTRICTED_CLASSIFICATIONS = new Set<IpClassification>([
  'loopback',
  'private-rfc1918',
  'cgnat',
  'link-local',
  'cloud-metadata',
  'ula',
  'unspecified',
  'multicast',
  'reserved',
]);

/**
 * Canonical IPv4 / IPv6 & internal-hostname classifier.
 * Detects obfuscated/alternate IP forms (decimal integer, hex, octal, shorthand, IPv4-mapped IPv6)
 * so SSRF and structural URL analyzers never miss non-standard host encodings.
 */
export function inspectIpAndInternalHost(hostname: string): IpAddressInspection {
  const cleaned = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');

  if (
    INTERNAL_HOSTNAMES.has(cleaned) ||
    cleaned.endsWith('.localhost') ||
    cleaned.endsWith('.local') ||
    cleaned.endsWith('.internal') ||
    cleaned.endsWith('.lan') ||
    cleaned.endsWith('.home.arpa')
  ) {
    const isMeta = cleaned.includes('metadata') || cleaned === 'instance-data';
    return {
      isIp: false,
      version: null,
      rawHost: hostname,
      canonicalIp: null,
      classification: isMeta ? 'cloud-metadata' : 'loopback',
      isInternalOrRestricted: true,
      isAlternateRepresentation: false,
      explanation: isMeta
        ? 'Hostname references an internal cloud metadata service.'
        : 'Hostname targets a loopback or private local network suffix.',
    };
  }

  const ipv4 = parseAlternateIpv4(cleaned);
  if (ipv4) {
    const canonical = ipv4.octets.join('.');
    const classification = classifyIpv4Octets(ipv4.octets);
    const isInternalOrRestricted = RESTRICTED_CLASSIFICATIONS.has(classification);
    return {
      isIp: true,
      version: 4,
      rawHost: hostname,
      canonicalIp: canonical,
      classification,
      isInternalOrRestricted,
      isAlternateRepresentation: ipv4.isAlternate,
      explanation: ipv4.isAlternate
        ? `Host uses an obfuscated/alternate IPv4 representation resolving to ${canonical} (${classification}).`
        : isInternalOrRestricted
          ? `IPv4 host (${canonical}) falls within a non-public ${classification} range.`
          : `URL uses raw public IPv4 address ${canonical} instead of a registered domain name.`,
    };
  }

  const ipv6Groups = parseIpv6Groups(cleaned);
  if (ipv6Groups) {
    const canonical = formatCanonicalIpv6(ipv6Groups);
    const v6Class = classifyIpv6Groups(ipv6Groups);
    const isInternalOrRestricted = RESTRICTED_CLASSIFICATIONS.has(v6Class.classification);
    return {
      isIp: true,
      version: 6,
      rawHost: hostname,
      canonicalIp: v6Class.mappedIpv4 ? `::ffff:${v6Class.mappedIpv4.join('.')}` : canonical,
      classification: v6Class.classification,
      isInternalOrRestricted,
      isAlternateRepresentation: Boolean(v6Class.mappedIpv4),
      explanation: isInternalOrRestricted
        ? `IPv6 host resolves to restricted ${v6Class.classification} address space.`
        : 'URL uses a raw IPv6 address instead of a registered domain name.',
    };
  }

  return {
    isIp: false,
    version: null,
    rawHost: hostname,
    canonicalIp: null,
    classification: 'not-ip',
    isInternalOrRestricted: false,
    isAlternateRepresentation: false,
    explanation: null,
  };
}
