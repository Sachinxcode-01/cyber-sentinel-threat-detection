import { decodeRfc2047Header, parseRawEmailHeaders } from '@/core/email/header-parser';
import { inspectMimePayload } from '@/core/email/mime-inspector';
import type { SafeEmailParseOutcome } from '@/core/email/types';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';
import { htmlToSafePlainText } from '@/core/security/safe-text-rendering';
import { sanitizeUserText } from '@/core/security/sanitization';

export interface EmailSubmissionInput {
  rawEml?: string;
  rawHeaders?: string;
  subject?: string;
  from?: string;
  replyTo?: string;
  body?: string;
}

function sanitizeMessageId(raw: string): string {
  const cleaned = sanitizeUserText(raw).trim();
  if (!cleaned) return '';
  return cleaned.slice(0, 180);
}

function looksLikeRawHtml(text: string): boolean {
  return /<(?:html|body|table|div|p|a|script|img)\b/i.test(text);
}

/**
 * Safely parses either a complete raw `.eml` submission, structured email fields
 * with optional headers, or content-only email text under strict bounds.
 */
export function parseEmailSubmission(input: EmailSubmissionInput): SafeEmailParseOutcome {
  const rawEml = input.rawEml?.trim() ?? '';
  const manualHeaders = input.rawHeaders?.trim() ?? '';
  const manualBody = input.body ?? '';

  if (rawEml.length > 0) {
    if (new TextEncoder().encode(rawEml).byteLength > PROCESSING_LIMITS.maxEmailFileBytes) {
      return {
        success: false,
        code: 'OVERSIZED_EMAIL',
        error: 'Submitted email exceeds the 2 MB maximum size limit.',
      };
    }

    const sepMatch = /\r?\n\r?\n/.exec(rawEml);
    const headerBlock = sepMatch ? rawEml.slice(0, sepMatch.index) : rawEml;
    const bodyBlock = sepMatch ? rawEml.slice(sepMatch.index + sepMatch[0].length) : '';

    if (!headerBlock.includes(':')) {
      return {
        success: false,
        code: 'INVALID_EMAIL_FORMAT',
        error: 'Email file does not contain recognizable RFC 5322 headers (e.g., From:, Subject:).',
      };
    }

    const parsedHeaders = parseRawEmailHeaders(headerBlock);
    const getFirst = (key: string) => parsedHeaders.headerMap.get(key)?.[0] ?? '';

    const subject = decodeRfc2047Header(getFirst('subject')).slice(0, PROCESSING_LIMITS.maxSubjectChars);
    const fromRaw = getFirst('from').slice(0, PROCESSING_LIMITS.maxAddressChars);
    const replyToRaw = getFirst('reply-to').slice(0, PROCESSING_LIMITS.maxAddressChars);
    const returnPathRaw = getFirst('return-path').slice(0, PROCESSING_LIMITS.maxAddressChars);
    const toRaw = getFirst('to').slice(0, PROCESSING_LIMITS.maxAddressChars);
    const dateRaw = getFirst('date').slice(0, 128);
    const messageIdSanitized = sanitizeMessageId(getFirst('message-id'));
    const contentType = getFirst('content-type') || 'text/plain';
    const transferEncoding = getFirst('content-transfer-encoding') || '7bit';
    const contentDisposition = getFirst('content-disposition') || '';
    const authResultsRaw = parsedHeaders.headerMap.get('authentication-results') ?? [];

    const mime = inspectMimePayload({
      contentTypeHeader: contentType,
      transferEncodingHeader: transferEncoding,
      contentDispositionHeader: contentDisposition,
      rawBody: bodyBlock,
    });

    if (mime.exceededDepth) {
      return {
        success: false,
        code: 'EXCESSIVE_MIME_DEPTH',
        error: `Email MIME structure exceeded the maximum safe nesting depth (${PROCESSING_LIMITS.maxMimeNestingDepth}).`,
      };
    }

    const plainTextBody = mime.plainTextParts.join('\n\n').trim();
    const convertedHtmlText = mime.convertedHtmlParts.join('\n\n').trim();
    const combinedBodyText = sanitizeUserText(
      plainTextBody || convertedHtmlText || (looksLikeRawHtml(bodyBlock) ? htmlToSafePlainText(bodyBlock) : bodyBlock),
    );

    const warnings = [...parsedHeaders.warnings, ...mime.warnings];
    if (convertedHtmlText && !plainTextBody) {
      warnings.push('HTML-only email converted safely to inert plain text; remote images and scripts were blocked.');
    }

    return {
      success: true,
      inputFormat: 'raw-eml',
      subject,
      fromRaw,
      replyToRaw,
      returnPathRaw,
      toRaw,
      dateRaw,
      messageIdSanitized,
      contentType,
      headers: parsedHeaders.headers,
      receivedHops: parsedHeaders.receivedHops,
      authenticationResultsRaw: authResultsRaw,
      plainTextBody,
      convertedHtmlText,
      combinedBodyText,
      attachments: mime.attachments,
      warnings: Array.from(new Set(warnings)),
      truncated: parsedHeaders.truncated || mime.truncatedParts,
    };
  }

  // Manual fields + optional pasted raw headers
  const headerOut = manualHeaders ? parseRawEmailHeaders(manualHeaders) : null;
  const getHeader = (k: string) => headerOut?.headerMap.get(k)?.[0] ?? '';

  const subject = decodeRfc2047Header(input.subject?.trim() || getHeader('subject')).slice(
    0,
    PROCESSING_LIMITS.maxSubjectChars,
  );
  const fromRaw = sanitizeUserText(input.from?.trim() || getHeader('from')).slice(
    0,
    PROCESSING_LIMITS.maxAddressChars,
  );
  const replyToRaw = sanitizeUserText(input.replyTo?.trim() || getHeader('reply-to')).slice(
    0,
    PROCESSING_LIMITS.maxAddressChars,
  );
  const returnPathRaw = sanitizeUserText(getHeader('return-path')).slice(
    0,
    PROCESSING_LIMITS.maxAddressChars,
  );
  const toRaw = sanitizeUserText(getHeader('to')).slice(0, PROCESSING_LIMITS.maxAddressChars);
  const dateRaw = sanitizeUserText(getHeader('date')).slice(0, 128);
  const messageIdSanitized = sanitizeMessageId(getHeader('message-id'));
  const contentType = getHeader('content-type') || 'text/plain';
  const authResultsRaw = headerOut?.headerMap.get('authentication-results') ?? [];

  const sanitizedBody = looksLikeRawHtml(manualBody)
    ? htmlToSafePlainText(manualBody)
    : sanitizeUserText(manualBody);

  const hasHeadersOrAddresses = Boolean(manualHeaders || fromRaw || replyToRaw);

  return {
    success: true,
    inputFormat: hasHeadersOrAddresses ? 'manual-fields' : 'content-only',
    subject,
    fromRaw,
    replyToRaw,
    returnPathRaw,
    toRaw,
    dateRaw,
    messageIdSanitized,
    contentType,
    headers: headerOut?.headers ?? [],
    receivedHops: headerOut?.receivedHops ?? [],
    authenticationResultsRaw: authResultsRaw,
    plainTextBody: looksLikeRawHtml(manualBody) ? '' : sanitizedBody,
    convertedHtmlText: looksLikeRawHtml(manualBody) ? sanitizedBody : '',
    combinedBodyText: sanitizedBody,
    attachments: [],
    warnings: headerOut?.warnings ?? [],
    truncated: headerOut?.truncated ?? false,
  };
}
