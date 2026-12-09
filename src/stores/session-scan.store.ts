import { create } from 'zustand';
import type { AnalyzeCommunicationInput } from '@/core/detection/engine';
import type {
  CommunicationChannel,
  CommunicationSenderContext,
  InputTypePreference,
  RiskLevel,
  ScannerMode,
  ScanResult,
} from '@/core/detection/types';
import { mergeReputationIntoScanResult } from '@/core/scoring/reputation-scoring';
import { sanitizeUserText } from '@/core/security/sanitization';
import type { ReputationStatus } from '@/services/intelligence/providers/provider.interface';
import type {
  AssessmentCoverageStatus,
  ReputationAggregationOutput,
} from '@/services/intelligence/reputation-aggregator';
import {
  executeCommunicationScan,
  executeLocalScan,
} from '@/services/scan/scan.service';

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

/**
 * Sanitized session intelligence record — stores NO raw URLs or private submissions.
 */
export interface SanitizedIntelligenceRecord {
  id: string;
  scanId: string;
  timestamp: string;
  threatCategories: string[];
  providerStatuses: { providerName: string; status: ReputationStatus }[];
  assessmentStatus: AssessmentCoverageStatus;
  riskLevel: RiskLevel;
  riskScore: number;
}

interface SessionScanState {
  scans: SessionScanEntry[];
  intelligenceRecords: SanitizedIntelligenceRecord[];
  latestScanId: string | null;
  isScanning: boolean;
  activeStage: ScanStageId | null;
  error: string | null;
  cancelledNotice: string | null;
  runScan: (params: {
    content: string;
    mode?: ScannerMode;
    inputType?: InputTypePreference;
    channel?: CommunicationChannel;
    senderContext?: CommunicationSenderContext;
    signal?: AbortSignal;
  }) => { ok: true; result: ScanResult } | { ok: false; error?: string; cancelled?: boolean };
  runCommunicationScan: (
    params: AnalyzeCommunicationInput & { signal?: AbortSignal },
  ) => { ok: true; result: ScanResult } | { ok: false; error?: string; code?: string; cancelled?: boolean };
  updateScanReputation: (scanId: string, reputation: ReputationAggregationOutput) => ScanResult | null;
  enrichScanResult: (scanId: string, enriched: ScanResult) => void;
  addScanResult: (result: ScanResult, rawOriginal?: string) => void;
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
  intelligenceRecords: [],
  latestScanId: null,
  isScanning: false,
  activeStage: null,
  error: null,
  cancelledNotice: null,

  runScan: ({ content, mode = 'unified', inputType = 'auto', channel, senderContext, signal }) => {
    if (get().isScanning) {
      return { ok: false, error: 'A scan is already in progress.' };
    }

    set({
      isScanning: true,
      activeStage: 'validating',
      error: null,
      cancelledNotice: null,
    });

    const outcome = executeLocalScan({ content, mode, inputType, channel, senderContext, signal });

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

  runCommunicationScan: (params) => {
    if (get().isScanning) {
      return { ok: false, error: 'A scan is already in progress.' };
    }

    set({
      isScanning: true,
      activeStage: 'validating',
      error: null,
      cancelledNotice: null,
    });

    const outcome = executeCommunicationScan(params);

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
      return { ok: false, error: outcome.message, code: outcome.code };
    }

    const rawOriginal =
      params.email?.body ??
      params.email?.rawEml ??
      params.content ??
      outcome.result.analyzedContentPreview;
    const sanitizedOriginal = sanitizeUserText(rawOriginal);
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

  updateScanReputation: (scanId, reputation) => {
    const existing = get().scans.find((s) => s.result.scanId === scanId);
    if (!existing) return null;

    const updatedResult = mergeReputationIntoScanResult(existing.result, reputation);

    const record: SanitizedIntelligenceRecord = {
      id: `intel-${scanId}-${Date.now().toString(36)}`,
      scanId,
      timestamp: reputation.checkedAt,
      threatCategories:
        reputation.distinctThreatCategories.length > 0
          ? reputation.distinctThreatCategories
          : updatedResult.categories.filter((c) => c !== 'unknown'),
      providerStatuses: reputation.providers.map((p) => ({
        providerName: p.providerName,
        status: p.status,
      })),
      assessmentStatus: reputation.assessmentStatus,
      riskLevel: updatedResult.riskLevel,
      riskScore: updatedResult.riskScore,
    };

    set((state) => ({
      scans: state.scans.map((s) =>
        s.result.scanId === scanId ? { ...s, result: updatedResult } : s,
      ),
      intelligenceRecords: [
        record,
        ...state.intelligenceRecords.filter((r) => r.scanId !== scanId),
      ].slice(0, MAX_SESSION_SCANS),
    }));

    return updatedResult;
  },

  enrichScanResult: (scanId, enriched) =>
    set((state) => ({
      scans: state.scans.map((s) =>
        s.result.scanId === scanId
          ? {
              ...s,
              result: {
                ...enriched,
                scanId,
              },
            }
          : s,
      ),
    })),

  addScanResult: (result, rawOriginal) => {
    const sanitizedOriginal = sanitizeUserText(rawOriginal ?? result.analyzedContentPreview);
    const entry: SessionScanEntry = {
      result,
      transientOriginalText: sanitizedOriginal,
    };
    set((state) => ({
      scans: [entry, ...state.scans].slice(0, MAX_SESSION_SCANS),
      latestScanId: result.scanId,
      isScanning: false,
      activeStage: null,
      error: null,
      cancelledNotice: null,
    }));
  },

  selectScan: (scanId) => set({ latestScanId: scanId, error: null, cancelledNotice: null }),

  clearActiveReport: () => set({ latestScanId: null, error: null, cancelledNotice: null }),

  resetSession: () =>
    set({
      scans: [],
      intelligenceRecords: [],
      latestScanId: null,
      isScanning: false,
      activeStage: null,
      error: null,
      cancelledNotice: null,
    }),

  clearError: () => set({ error: null, cancelledNotice: null }),
}));
