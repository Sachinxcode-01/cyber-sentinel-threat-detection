import { PROVIDER_DEFAULTS } from '@/config/intelligence.config';
import { validateProviderOutboundUrl } from '@/core/security/ssrf-protection';

export type ProviderErrorKind =
  | 'timeout'
  | 'rate-limited'
  | 'unavailable'
  | 'invalid-response'
  | 'oversized-response'
  | 'redirect-blocked'
  | 'misconfigured'
  | 'cancelled';

export class ProviderLookupError extends Error {
  readonly kind: ProviderErrorKind;
  readonly safeMessage: string;

  constructor(kind: ProviderErrorKind, safeMessage: string) {
    super(safeMessage);
    this.name = 'ProviderLookupError';
    this.kind = kind;
    this.safeMessage = safeMessage;
  }
}

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export async function readResponseBytesBounded(
  response: Response,
  maxBytes = PROVIDER_DEFAULTS.maxResponseBytes,
): Promise<Uint8Array> {
  const declaredLen = response.headers.get('content-length');
  if (declaredLen) {
    const parsedLen = Number.parseInt(declaredLen, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      throw new ProviderLookupError(
        'oversized-response',
        'Provider response exceeded maximum allowed payload size.',
      );
    }
  }

  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) {
      throw new ProviderLookupError(
        'oversized-response',
        'Provider response exceeded maximum allowed payload size.',
      );
    }
    return bytes;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new ProviderLookupError(
        'oversized-response',
        'Provider response exceeded maximum allowed payload size.',
      );
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return combined;
}

export async function readResponseTextBounded(
  response: Response,
  maxBytes = PROVIDER_DEFAULTS.maxResponseBytes,
): Promise<string> {
  const bytes = await readResponseBytesBounded(response, maxBytes);
  return new TextDecoder().decode(bytes);
}

/**
 * Executes an outbound HTTPS request strictly against an allowlisted intelligence
 * provider endpoint with redirect blocking, timeout, and bounded response reading.
 */
export async function executeAllowlistedProviderFetch(params: {
  endpointUrl: string;
  init: RequestInit;
  timeoutMs: number;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}): Promise<{ status: number; bodyText: string; bodyBytes: Uint8Array; contentType: string }> {
  const targetValidation = validateProviderOutboundUrl(params.endpointUrl);
  if (!targetValidation.allowed) {
    throw new ProviderLookupError(
      'misconfigured',
      targetValidation.reason ?? 'Outbound endpoint blocked by security allowlist.',
    );
  }

  if (params.signal?.aborted) {
    throw new ProviderLookupError('cancelled', 'Provider lookup was cancelled.');
  }

  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), params.timeoutMs);

  const onParentAbort = () => timeoutController.abort();
  params.signal?.addEventListener('abort', onParentAbort, { once: true });

  const fetchFn = params.fetchImpl ?? fetch;

  try {
    const response = await fetchFn(params.endpointUrl, {
      ...params.init,
      redirect: 'error',
      signal: timeoutController.signal,
    });

    if (response.status >= 300 && response.status < 400) {
      throw new ProviderLookupError(
        'redirect-blocked',
        'Unexpected HTTP redirect from threat intelligence provider was blocked.',
      );
    }

    const bodyBytes = await readResponseBytesBounded(response);
    const bodyText = new TextDecoder().decode(bodyBytes);
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    return { status: response.status, bodyText, bodyBytes, contentType };
  } catch (err) {
    if (err instanceof ProviderLookupError) {
      throw err;
    }
    if (params.signal?.aborted) {
      throw new ProviderLookupError('cancelled', 'Provider lookup was cancelled.');
    }
    if (timeoutController.signal.aborted) {
      throw new ProviderLookupError('timeout', 'Threat intelligence provider timed out.');
    }
    if (err instanceof TypeError && err.message.toLowerCase().includes('redirect')) {
      throw new ProviderLookupError(
        'redirect-blocked',
        'Unexpected HTTP redirect from threat intelligence provider was blocked.',
      );
    }
    throw new ProviderLookupError(
      'unavailable',
      'Threat intelligence provider could not be reached.',
    );
  } finally {
    clearTimeout(timer);
    params.signal?.removeEventListener('abort', onParentAbort);
  }
}
