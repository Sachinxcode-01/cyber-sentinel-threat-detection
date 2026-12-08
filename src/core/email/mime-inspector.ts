import {
  decodeBase64ToBytes,
  decodeQuotedPrintableToBytes,
  decodeRfc2047Header,
  decodeTextWithCharset,
  parseRawEmailHeaders,
} from '@/core/email/header-parser';
import type { AttachmentIndicator } from '@/core/email/types';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';
import { htmlToSafePlainText } from '@/core/security/safe-text-rendering';
import { sanitizeUserText } from '@/core/security/sanitization';

const EXECUTABLE_OR_SCRIPT_EXTENSIONS = new Set([
  '.exe',
  '.msi',
  '.scr',
  '.bat',
  '.cmd',
  '.vbs',
  '.vbe',
  '.js',
  '.jse',
  '.ps1',
  '.hta',
  '.apk',
  '.jar',
  '.com',
  '.pif',
  '.lnk',
  '.iso',
  '.img',
  '.dll',
  '.docm',
  '.xlsm',
  '.pptm',
  '.html',
  '.htm',
  '.svg',
]);

const ARCHIVE_EXTENSIONS = new Set(['.zip', '.rar', '.7z', '.tar', '.gz', '.tgz', '.cab']);

const MIME_TO_EXPECTED_EXTENSIONS: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'text/plain': ['.txt', '.log', '.csv'],
  'application/zip': ['.zip'],
};

export interface MimeInspectionOutput {
  plainTextParts: string[];
  convertedHtmlParts: string[];
  attachments: AttachmentIndicator[];
  warnings: string[];
  exceededDepth: boolean;
  truncatedParts: boolean;
}

function parseContentTypeHeader(raw: string): {
  mimeType: string;
  boundary?: string;
  charset?: string;
  name?: string;
} {
  const parts = raw.split(';').map((p) => p.trim());
  const mimeType = (parts[0] || 'text/plain').toLowerCase();
  let boundary: string | undefined;
  let charset: string | undefined;
  let name: string | undefined;

  for (const param of parts.slice(1)) {
    const eq = param.indexOf('=');
    if (eq <= 0) continue;
    const key = param.slice(0, eq).trim().toLowerCase();
    const val = param.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key === 'boundary' && val) boundary = val;
    else if (key === 'charset' && val) charset = val;
    else if (key === 'name' && val) name = decodeRfc2047Header(val);
  }

  return { mimeType, boundary, charset, name };
}

function parseContentDispositionFilename(raw: string): {
  isAttachment: boolean;
  filename?: string;
  declaredSize?: number;
} {
  const lower = raw.toLowerCase();
  const isAttachment = lower.includes('attachment') || lower.includes('filename=');
  const fnMatch = /filename\*?=(?:utf-8''|["']?)([^;"'\r\n]{1,180})/i.exec(raw);
  const sizeMatch = /\bsize=(\d{1,12})/i.exec(raw);
  let filename: string | undefined;
  if (fnMatch?.[1]) {
    try {
      filename = decodeRfc2047Header(decodeURIComponent(fnMatch[1].trim()));
    } catch {
      filename = decodeRfc2047Header(fnMatch[1].trim());
    }
  }
  const declaredSize = sizeMatch?.[1] ? Number.parseInt(sizeMatch[1], 10) : undefined;
  return { isAttachment, filename, declaredSize };
}

function decodePartBody(rawBody: string, encoding: string, charset?: string): string {
  const enc = encoding.trim().toLowerCase();
  if (enc === 'base64') {
    const bytes = decodeBase64ToBytes(rawBody);
    return decodeTextWithCharset(bytes, charset);
  }
  if (enc === 'quoted-printable') {
    const bytes = decodeQuotedPrintableToBytes(rawBody, false);
    return decodeTextWithCharset(bytes, charset);
  }
  return rawBody;
}

function buildAttachmentIndicator(params: {
  index: number;
  filename: string;
  declaredMimeType: string;
  declaredSizeBytes: number | null;
}): AttachmentIndicator {
  const safeName = sanitizeUserText(params.filename).slice(0, 180) || `attachment-${params.index + 1}`;
  const lowerName = safeName.toLowerCase();
  const dotParts = lowerName.split('.').filter(Boolean);
  const extension = dotParts.length >= 2 ? `.${dotParts[dotParts.length - 1]}` : '';
  const hasMultipleExtensions = dotParts.length >= 3 && (
    EXECUTABLE_OR_SCRIPT_EXTENSIONS.has(extension) ||
    ARCHIVE_EXTENSIONS.has(extension) ||
    /\.(?:pdf|doc|docx|xls|xlsx|txt|jpg|png)\.[a-z0-9]{2,5}$/i.test(lowerName)
  );
  const isExecutableOrScript = EXECUTABLE_OR_SCRIPT_EXTENSIONS.has(extension);
  const isArchive = ARCHIVE_EXTENSIONS.has(extension);
  const expectedExts = MIME_TO_EXPECTED_EXTENSIONS[params.declaredMimeType];
  const hasMimeMismatch = Boolean(
    expectedExts && extension && !expectedExts.includes(extension),
  );

  const warnings: string[] = [];
  if (hasMultipleExtensions) {
    warnings.push('Filename contains multiple extensions (possible extension masquerading).');
  }
  if (isExecutableOrScript) {
    warnings.push(`Executable, macro-enabled, or scriptable file extension (${extension}).`);
  }
  if (isArchive) {
    warnings.push(`Archive container (${extension}) — contents cannot be inspected safely here.`);
  }
  if (hasMimeMismatch) {
    warnings.push(
      `Declared MIME type (${params.declaredMimeType}) does not match filename extension (${extension}).`,
    );
  }

  let riskLevel: AttachmentIndicator['riskLevel'] = 'low';
  if (isExecutableOrScript && (hasMultipleExtensions || hasMimeMismatch)) {
    riskLevel = 'critical';
  } else if (isExecutableOrScript || hasMultipleExtensions || hasMimeMismatch) {
    riskLevel = 'high';
  } else if (isArchive) {
    riskLevel = 'caution';
  }

  return {
    id: `att-${params.index + 1}`,
    filename: safeName,
    extension: extension || '(none)',
    declaredMimeType: params.declaredMimeType,
    declaredSizeBytes: params.declaredSizeBytes,
    hasMultipleExtensions,
    isExecutableOrScript,
    isArchive,
    hasMimeMismatch,
    riskLevel,
    warnings,
    assessmentNotice:
      'Attachment metadata assessment only — file contents have not been verified for malware.',
  };
}

function splitMultipartBody(body: string, boundary: string): string[] {
  const marker = `--${boundary}`;
  const segments = body.split(marker);
  const parts: string[] = [];
  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i] ?? '';
    if (seg.startsWith('--')) break;
    const trimmedLeading = seg.replace(/^\r?\n/, '');
    const trimmedTrailing = trimmedLeading.replace(/\r?\n$/, '');
    if (trimmedTrailing.length > 0) {
      parts.push(trimmedTrailing);
    }
    if (parts.length >= PROCESSING_LIMITS.maxMimeParts) break;
  }
  return parts;
}

/**
 * Bounded, zero-execution MIME inspector.
 * Never evaluates HTML/scripts, loads remote images, or executes/extracts attachments.
 */
export function inspectMimePayload(params: {
  contentTypeHeader: string;
  transferEncodingHeader: string;
  contentDispositionHeader?: string;
  rawBody: string;
}): MimeInspectionOutput {
  const out: MimeInspectionOutput = {
    plainTextParts: [],
    convertedHtmlParts: [],
    attachments: [],
    warnings: [],
    exceededDepth: false,
    truncatedParts: false,
  };

  let visitedParts = 0;

  function walk(
    rawBody: string,
    ctHeader: string,
    cteHeader: string,
    cdHeader: string,
    depth: number,
  ): void {
    if (depth > PROCESSING_LIMITS.maxMimeNestingDepth) {
      out.exceededDepth = true;
      out.warnings.push(
        `MIME nesting exceeded maximum safe depth (${PROCESSING_LIMITS.maxMimeNestingDepth}).`,
      );
      return;
    }
    if (visitedParts >= PROCESSING_LIMITS.maxMimeParts) {
      out.truncatedParts = true;
      out.warnings.push(`MIME part limit (${PROCESSING_LIMITS.maxMimeParts}) reached.`);
      return;
    }
    visitedParts += 1;

    const ct = parseContentTypeHeader(ctHeader);
    const cd = parseContentDispositionFilename(cdHeader);

    if (ct.mimeType.startsWith('multipart/') && ct.boundary) {
      const subParts = splitMultipartBody(rawBody, ct.boundary);
      for (const subPart of subParts) {
        const sepMatch = /\r?\n\r?\n/.exec(subPart);
        const rawPartHeaders = sepMatch ? subPart.slice(0, sepMatch.index) : '';
        const partBody = sepMatch ? subPart.slice(sepMatch.index + sepMatch[0].length) : subPart;
        const parsedHeaders = parseRawEmailHeaders(rawPartHeaders);
        const subCt = parsedHeaders.headerMap.get('content-type')?.[0] ?? 'text/plain';
        const subCte = parsedHeaders.headerMap.get('content-transfer-encoding')?.[0] ?? '7bit';
        const subCd = parsedHeaders.headerMap.get('content-disposition')?.[0] ?? '';
        walk(partBody, subCt, subCte, subCd, depth + 1);
      }
      return;
    }

    const filename = cd.filename || ct.name;
    const isAttachment =
      cd.isAttachment ||
      Boolean(filename && !ct.mimeType.startsWith('text/plain') && !ct.mimeType.startsWith('text/html'));

    if (isAttachment || (filename && ct.mimeType === 'application/octet-stream')) {
      if (out.attachments.length < PROCESSING_LIMITS.maxAttachments) {
        const approxSize =
          cd.declaredSize ??
          (cteHeader.toLowerCase().includes('base64')
            ? Math.floor((rawBody.replace(/\s+/g, '').length * 3) / 4)
            : rawBody.length);
        out.attachments.push(
          buildAttachmentIndicator({
            index: out.attachments.length,
            filename: filename ?? `unnamed-part-${out.attachments.length + 1}`,
            declaredMimeType: ct.mimeType,
            declaredSizeBytes: Number.isFinite(approxSize) ? approxSize : null,
          }),
        );
      }
      return;
    }

    if (ct.mimeType === 'text/plain' || ct.mimeType === '') {
      const text = sanitizeUserText(decodePartBody(rawBody, cteHeader, ct.charset));
      if (text) out.plainTextParts.push(text);
      return;
    }

    if (ct.mimeType === 'text/html') {
      const decodedHtml = decodePartBody(rawBody, cteHeader, ct.charset);
      const safeText = htmlToSafePlainText(decodedHtml);
      if (safeText) out.convertedHtmlParts.push(safeText);
      return;
    }

    if (ct.mimeType.startsWith('text/')) {
      const text = sanitizeUserText(decodePartBody(rawBody, cteHeader, ct.charset));
      if (text) out.plainTextParts.push(text);
    }
  }

  walk(
    params.rawBody,
    params.contentTypeHeader || 'text/plain',
    params.transferEncodingHeader || '7bit',
    params.contentDispositionHeader || '',
    0,
  );

  out.warnings = Array.from(new Set(out.warnings));
  return out;
}
