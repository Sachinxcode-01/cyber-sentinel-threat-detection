import {
  ALLOWED_EMAIL_FILE_EXTENSIONS,
  ALLOWED_EMAIL_MIME_TYPES,
  PROCESSING_LIMITS,
} from '@/core/security/processing-limits';

export interface ValidatedEmailFileResult {
  success: true;
  filename: string;
  sizeBytes: number;
  content: string;
}

export interface ValidatedEmailFileError {
  success: false;
  code: 'UNSUPPORTED_FILE_FORMAT' | 'OVERSIZED_EMAIL' | 'EMPTY_FILE' | 'INVALID_EMAIL_FORMAT';
  error: string;
}

export type EmailFileValidationOutcome = ValidatedEmailFileResult | ValidatedEmailFileError;

export function validateEmailUploadMetadata(meta: {
  name: string;
  size: number;
  type?: string;
}): { success: true } | ValidatedEmailFileError {
  const lowerName = meta.name.trim().toLowerCase();
  const hasAllowedExt = ALLOWED_EMAIL_FILE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      success: false,
      code: 'UNSUPPORTED_FILE_FORMAT',
      error: 'Unsupported file format. Only local .eml or plain-text .txt email files are supported.',
    };
  }

  const mime = (meta.type ?? '').trim().toLowerCase();
  if (mime && !ALLOWED_EMAIL_MIME_TYPES.has(mime) && !mime.startsWith('text/')) {
    return {
      success: false,
      code: 'UNSUPPORTED_FILE_FORMAT',
      error: `Unsupported file MIME type (${mime}). Expected message/rfc822 or plain text.`,
    };
  }

  if (meta.size <= 0) {
    return {
      success: false,
      code: 'EMPTY_FILE',
      error: 'The selected email file is empty.',
    };
  }

  if (meta.size > PROCESSING_LIMITS.maxEmailFileBytes) {
    const mb = (PROCESSING_LIMITS.maxEmailFileBytes / (1024 * 1024)).toFixed(0);
    return {
      success: false,
      code: 'OVERSIZED_EMAIL',
      error: `Email file exceeds the ${mb} MB safety limit. Paste headers or body text instead.`,
    };
  }

  return { success: true };
}

export async function readAndValidateEmailFile(file: File): Promise<EmailFileValidationOutcome> {
  const metaCheck = validateEmailUploadMetadata({
    name: file.name,
    size: file.size,
    type: file.type,
  });
  if (!metaCheck.success) {
    return metaCheck;
  }

  try {
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength > PROCESSING_LIMITS.maxEmailFileBytes) {
      return {
        success: false,
        code: 'OVERSIZED_EMAIL',
        error: 'Email file exceeds the 2 MB safety limit.',
      };
    }

    const bytes = new Uint8Array(buffer);
    // Reject obvious binary executables (MZ, ELF, Mach-O, ZIP/PK) masquerading as .eml
    if (
      (bytes[0] === 0x4d && bytes[1] === 0x5a) ||
      (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) ||
      (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04)
    ) {
      return {
        success: false,
        code: 'INVALID_EMAIL_FORMAT',
        error: 'File appears to be a binary executable or archive rather than a plain-text email.',
      };
    }

    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (!text.trim()) {
      return {
        success: false,
        code: 'EMPTY_FILE',
        error: 'Email file contains no readable text.',
      };
    }

    return {
      success: true,
      filename: file.name.slice(0, 180),
      sizeBytes: buffer.byteLength,
      content: text,
    };
  } catch {
    return {
      success: false,
      code: 'INVALID_EMAIL_FORMAT',
      error: 'Could not read email file as text.',
    };
  }
}
