import { create } from 'zustand';
import type {
  InputTypePreference,
  ScannerMode,
  ScanResult,
} from '@/core/detection/types';
import { sanitizeUserText } from '@/core/security/sanitization';
import { executeLocalScan } from '@/services/scan/scan.service';

export type ScanStageId =
  | 'validating'
  | 'classifying'
  | 'extracting-urls'
  | 'evaluating'
  | 'scoring'
  | 'preparing';

export interface SessionScanEntry {
  result: ScanResult;
  /** Held strictly in transient memory for current-session highlight view; cleared on reset/refresh. */
  transientOriginalText: string;
}

interface SessionScanState {
  scans: SessionScanEntry[];
  latestScanId: string | null;
  isScanning: boolean;
  activeStage: ScanStageId | null;
  error: string | null;
  cancelledNotice: string | null;
  runScan: (params: {
    content: string;
    mode?: ScannerMode;
    inputType?: InputTypePreference;
    signal?: AbortSignal;
  }) => { ok: true; result: ScanResult } | { ok: false; error?: string; cancelled?: boolean };
  selectScan: (scanId: string) => void;
  clearActiveReport: () => void;
  resetSession: () => void;
  clearError: () => void;
}

const MAX_SESSION_SCANS = 50;

/**
 * In-memory session store only.
 * Never persists raw user submissions to localStorage, sessionStorage, cookies, or disk.
 */
export const useSessionScanStore = create<SessionScanState>((set, get) => ({
  scans: [],
  latestScanId: null,
  isScanning: false,
  activeStage: null,
  error: null,
  cancelledNotice: null,

  runScan: ({ content, mode = 'unified', inputType = 'auto', signal }) => {
    if (get().isScanning) {
      return { ok: false, error: 'A scan is already in progress.' };
    }

    set({
      isScanning: true,
      activeStage: 'validating',
      error: null,
      cancelledNotice: null,
    });

    const outcome = executeLocalScan({ content, mode, inputType, signal });

    if (outcome.status === 'cancelled') {
      set({
        isScanning: false,
        activeStage: null,
        cancelledNotice: 'Analysis was cancelled before completion. No metrics were recorded.',
      });
      return { ok: false, cancelled: true };
    }

    if (outcome.status === 'error') {
      set({
        isScanning: false,
        activeStage: null,
        error: outcome.message,
      });
      return { ok: false, error: outcome.message };
    }

    const sanitizedOriginal = sanitizeUserText(content);
    const entry: SessionScanEntry = {
      result: outcome.result,
      transientOriginalText: sanitizedOriginal,
    };

    set((state) => ({
      scans: [entry, ...state.scans].slice(0, MAX_SESSION_SCANS),
      latestScanId: outcome.result.scanId,
      isScanning: false,
      activeStage: null,
      error: null,
      cancelledNotice: null,
    }));

    return { ok: true, result: outcome.result };
  },

  selectScan: (scanId) => set({ latestScanId: scanId, error: null, cancelledNotice: null }),

  clearActiveReport: () => set({ latestScanId: null, error: null, cancelledNotice: null }),

  resetSession: () =>
    set({
      scans: [],
      latestScanId: null,
      isScanning: false,
      activeStage: null,
      error: null,
      cancelledNotice: null,
    }),

  clearError: () => set({ error: null, cancelledNotice: null }),
}));
