import type { EmailHeaderEntry, ReceivedHopSummary } from '@/core/email/types';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';
import { sanitizeUserText } from '@/core/security/sanitization';
import { maskEmailAddress } from '@/core/security/sensitive-data-redaction';

const ENCODED_WORD_RE = /=\?([A-Za-z0-9_-]{1,32})\?([BbQq])\?([^?]{1,400})\?=/g;

export function decodeBase64ToBytes(b64: string): Uint8Array {
  const cleaned = b64.replace(/\s+/g, '');
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(cleaned, 'base64'));
  }
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeQuotedPrintableToBytes(qp: string, underscoreAsSpace = false): Uint8Array {
  const normalized = qp.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;
    if (underscoreAsSpace && ch === '_') {
      bytes.push(0x20);
      continue;
    }
    if (ch === '=' && i + 2 < normalized.length) {
      const hex = normalized.slice(i + 1, i + 3);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(Number.parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    bytes.push(ch.charCodeAt(0) & 0xff);
  }
  return new Uint8Array(bytes);
}

export function decodeTextWithCharset(bytes: Uint8Array, charsetRaw?: string): string {
  const charset = (charsetRaw ?? 'utf-8').trim().toLowerCase();
  const mapped =
    charset === 'utf8'
      ? 'utf-8'
      : charset === 'us-ascii' || charset === 'ascii'
        ? 'utf-8'
        : charset;
  try {
    return new TextDecoder(mapped, { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

/**
 * Safely decodes RFC 2047 encoded-word header tokens (e.g. =?UTF-8?B?...?=).
 */
export function decodeRfc2047Header(raw: string): string {
  if (!raw || !raw.includes('=?')) return sanitizeUserText(raw);
  const collapsedBetweenTokens = raw.replace(/\?=\s+=\?/g, '?==?');
  const decoded = collapsedBetweenTokens.replace(
    ENCODED_WORD_RE,
    (full, charset: string, encoding: string, payload: string) => {
      try {
        const bytes =
          encoding.toUpperCase() === 'B'
            ? decodeBase64ToBytes(payload)
            : decodeQuotedPrintableToBytes(payload, true);
        return decodeTextWithCharset(bytes, charset);
      } catch {
        return full;
      }
    },
  );
  return sanitizeUserText(decoded);
}

function sanitizeHeaderValue(name: string, value: string): string {
  const lower = name.toLowerCase();
  if (lower === 'from' || lower === 'reply-to' || lower === 'return-path' || lower === 'to') {
    return value.replace(
      /\b([A-Za-z0-9._%+-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
      (m) => maskEmailAddress(m),
    );
  }
  return sanitizeUserText(value).slice(0, PROCESSING_LIMITS.maxHeaderLineChars);
}

export interface HeaderParseOutput {
  headers: EmailHeaderEntry[];
  warnings: string[];
  truncated: boolean;
  headerMap: Map<string, string[]>;
  receivedHops: ReceivedHopSummary[];
}

/**
 * Linear-time RFC 5322 header parser with folding support, duplicate tracking,
 * and strict header-count bounds.
 */
export function parseRawEmailHeaders(rawHeaderBlock: string): HeaderParseOutput {
  const warnings: string[] = [];
  const lines = rawHeaderBlock.split(/\r?\n/);
  const unfolded: Array<{ name: string; value: string }> = [];

  for (const line of lines) {
    if (line.length === 0) break;
    if (/^[ \t]/.test(line) && unfolded.length > 0) {
      const prev = unfolded[unfolded.length - 1]!;
      const joined = `${prev.value} ${line.trim()}`;
      prev.value = joined.slice(0, PROCESSING_LIMITS.maxHeaderLineChars);
      continue;
    }

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) {
      warnings.push('Ignored malformed header line without field separator.');
      continue;
    }

    const name = line.slice(0, colonIdx).trim();
    if (!/^[A-Za-z0-9-]{1,64}$/.test(name)) {
      warnings.push(`Ignored non-standard header name "${name.slice(0, 24)}".`);
      continue;
    }

    if (unfolded.length >= PROCESSING_LIMITS.maxParsedHeaders) {
      warnings.push(
        `Header limit (${PROCESSING_LIMITS.maxParsedHeaders}) reached; additional headers were not parsed.`,
      );
      return finalizeHeaderEntries(unfolded, warnings, true);
    }

    const rawVal = line.slice(colonIdx + 1).trim();
    const decodedVal = decodeRfc2047Header(rawVal).slice(0, PROCESSING_LIMITS.maxHeaderLineChars);
    unfolded.push({ name, value: decodedVal });
  }

  return finalizeHeaderEntries(unfolded, warnings, false);
}

function finalizeHeaderEntries(
  unfolded: Array<{ name: string; value: string }>,
  warnings: string[],
  truncated: boolean,
): HeaderParseOutput {
  const headerMap = new Map<string, string[]>();
  const countMap = new Map<string, number>();

  for (const h of unfolded) {
    const lower = h.name.toLowerCase();
    const list = headerMap.get(lower);
    if (list) list.push(h.value);
    else headerMap.set(lower, [h.value]);
    countMap.set(lower, (countMap.get(lower) ?? 0) + 1);
  }

  for (const critical of ['from', 'subject', 'reply-to', 'return-path']) {
    const cnt = countMap.get(critical) ?? 0;
    if (cnt > 1) {
      warnings.push(`Duplicate "${critical}" headers detected (${cnt} occurrences).`);
    }
  }

  const headers: EmailHeaderEntry[] = unfolded.map((h) => ({
    name: h.name,
    value: h.value,
    sanitizedValue: sanitizeHeaderValue(h.name, h.value),
    duplicateCount: countMap.get(h.name.toLowerCase()) ?? 1,
  }));

  const receivedRaw = headerMap.get('received') ?? [];
  const receivedHops: ReceivedHopSummary[] = receivedRaw
    .slice(0, PROCESSING_LIMITS.maxReceivedHops)
    .map((raw, idx) => {
      const fromMatch = /\bfrom\s+([^\s();]{1,120})/i.exec(raw);
      const byMatch = /\bby\s+([^\s();]{1,120})/i.exec(raw);
      const semiIdx = raw.lastIndexOf(';');
      const timestamp = semiIdx !== -1 ? raw.slice(semiIdx + 1).trim().slice(0, 64) : null;
      return {
        index: idx + 1,
        rawSanitized: sanitizeHeaderValue('received', raw),
        fromHost: fromMatch?.[1] ?? null,
        byHost: byMatch?.[1] ?? null,
        timestamp,
      };
    });

  return {
    headers,
    warnings: Array.from(new Set(warnings)),
    truncated,
    headerMap,
    receivedHops,
  };
}
