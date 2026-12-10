const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;

export function isValidSha256(value: string): boolean {
  return SHA256_HEX_RE.test(value.trim());
}

export function normalizeSha256(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  return SHA256_HEX_RE.test(trimmed) ? trimmed : null;
}

export function bytesToHex(bytes: Uint8Array): string {
  const hexChars = new Array<string>(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    hexChars[i] = (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  return hexChars.join('');
}

/**
 * Computes a deterministic 64-character lowercase hexadecimal SHA-256 digest
 * locally using Web Crypto (`crypto.subtle.digest`). Never transmits file contents.
 */
export async function computeSha256Hex(
  data: ArrayBuffer | Uint8Array,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) {
    throw new DOMException('SHA-256 calculation cancelled.', 'AbortError');
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this environment.');
  }

  let viewBuffer: ArrayBuffer;
  if (data instanceof ArrayBuffer) {
    viewBuffer = data;
  } else {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    viewBuffer = copy.buffer;
  }

  const digestBuffer = await subtle.digest('SHA-256', viewBuffer);

  if (signal?.aborted) {
    throw new DOMException('SHA-256 calculation cancelled.', 'AbortError');
  }

  return bytesToHex(new Uint8Array(digestBuffer));
}
