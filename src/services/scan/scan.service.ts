import {
  analyzeCommunication,
  analyzeThreat,
  type AnalyzeCommunicationInput,
  type AnalyzeThreatOptions,
} from '@/core/detection/engine';
import type {
  CommunicationChannel,
  CommunicationSenderContext,
  InputTypePreference,
  ScannerMode,
  ScanResult,
} from '@/core/detection/types';

export type ScanExecutionOutcome =
  | { status: 'success'; result: ScanResult }
  | { status: 'error'; code: string; message: string }
  | { status: 'cancelled' };

export interface ExecuteScanParams {
  content: string;
  mode?: ScannerMode;
  inputType?: InputTypePreference;
  channel?: CommunicationChannel;
  senderContext?: CommunicationSenderContext;
  consentExternalIntel?: boolean;
  signal?: AbortSignal;
}

export function executeCommunicationScan(
  params: AnalyzeCommunicationInput & { signal?: AbortSignal },
): ScanExecutionOutcome {
  if (params.signal?.aborted) {
    return { status: 'cancelled' };
  }

  const outcome = analyzeCommunication(params);

  if (params.signal?.aborted) {
    return { status: 'cancelled' };
  }

  if (!outcome.success) {
    return {
      status: 'error',
      code: outcome.code,
      message: outcome.error,
    };
  }

  return {
    status: 'success',
    result: outcome.data,
  };
}

/**
 * Default local deterministic scan execution.
 * Keeps private messages in browser memory with zero external transmission
 * and zero artificial scanning delays.
 */
export function executeLocalScan(params: ExecuteScanParams): ScanExecutionOutcome {
  if (params.signal?.aborted) {
    return { status: 'cancelled' };
  }

  const outcome = analyzeThreat(params.content, {
    mode: params.mode ?? 'unified',
    inputType: params.inputType ?? 'auto',
    channel: params.channel,
    senderContext: params.senderContext,
  } satisfies AnalyzeThreatOptions);

  if (params.signal?.aborted) {
    return { status: 'cancelled' };
  }

  if (!outcome.success) {
    return {
      status: 'error',
      code: outcome.code,
      message: outcome.error,
    };
  }

  return {
    status: 'success',
    result: outcome.data,
  };
}

/**
 * Optional server API scan execution for integrations requiring POST /api/scan.
 */
export async function executeApiScan(
  params: ExecuteScanParams,
): Promise<ScanExecutionOutcome> {
  if (params.signal?.aborted) {
    return { status: 'cancelled' };
  }

  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: params.content,
        mode: params.mode ?? 'unified',
        inputType: params.inputType ?? 'auto',
        channel: params.channel,
        consentExternalIntel: params.consentExternalIntel ?? false,
      }),
      signal: params.signal,
    });

    const payload = (await response.json()) as
      | { success: true; data: ScanResult }
      | { success: false; error?: { code?: string; message?: string } };

    if (!response.ok || !payload.success) {
      const err = !payload.success ? payload.error : undefined;
      return {
        status: 'error',
        code: err?.code ?? 'SCAN_FAILED',
        message: err?.message ?? 'Unable to complete threat analysis.',
      };
    }

    return {
      status: 'success',
      result: payload.data,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return {
      status: 'error',
      code: 'NETWORK_ERROR',
      message: 'Scan request could not be completed.',
    };
  }
}
