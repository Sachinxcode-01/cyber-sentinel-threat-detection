/**
 * Centralized, configurable processing and security limits for Phase 04
 * communication & email inspection.
 */
export const PROCESSING_LIMITS = {
  maxTextChars: 10_000,
  minTextChars: 4,
  maxEmailFileBytes: 2 * 1024 * 1024, // 2 MB
  maxParsedHeaders: 200,
  maxHeaderLineChars: 2048,
  maxEmbeddedUrls: 20,
  maxMimeNestingDepth: 6,
  maxMimeParts: 40,
  maxAttachments: 25,
  maxReceivedHops: 25,
  maxSubjectChars: 512,
  maxAddressChars: 320,
} as const;

export const ALLOWED_EMAIL_FILE_EXTENSIONS = ['.eml', '.txt'] as const;
export const ALLOWED_EMAIL_MIME_TYPES = new Set([
  'message/rfc822',
  'text/plain',
  'application/octet-stream',
  '',
]);
