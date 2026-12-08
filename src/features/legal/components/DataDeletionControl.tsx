'use client';

import { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

interface DataDeletionControlProps {
  mode?: 'deletion' | 'gdpr';
}

export function DataDeletionControl({ mode = 'deletion' }: DataDeletionControlProps) {
  const scans = useSessionScanStore((s) => s.scans);
  const intelligenceRecords = useSessionScanStore((s) => s.intelligenceRecords);
  const resetSession = useSessionScanStore((s) => s.resetSession);

  const { hydrate, updatedAt, resetConsentPreferences } = useComplianceStore();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const handleEraseAll = () => {
    resetSession();
    resetConsentPreferences();
    setStatusMessage(
      'All in-memory session scans, intelligence activity records, and saved consent preferences have been erased.',
    );
  };

  const handleExportSessionJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'CyberSentinel',
      gdprArticle20Portability: true,
      sessionScanSummaries: scans.map(({ result }) => ({
        scanId: result.scanId,
        timestamp: result.analyzedAt,
        inputType: result.inputType,
        riskLevel: result.riskLevel,
        riskScore: result.riskScore,
        categories: result.categories,
        indicatorCount: result.findings.length,
      })),
      sanitizedIntelligenceRecords: intelligenceRecords,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cybersentinel-gdpr-export-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Sanitized session summary exported as JSON.');
  };

  const hasData = scans.length > 0 || intelligenceRecords.length > 0 || Boolean(updatedAt);

  return (
    <section
      aria-label={mode === 'gdpr' ? 'GDPR Data Portability and Erasure Controls' : 'Data Deletion Controls'}
      className="cs-card border-[#3A2224] p-4"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="cs-card-title text-[#FBFBFB]">
          {mode === 'gdpr'
            ? 'Self-Service GDPR Portability & Erasure'
            : 'Instant Data Deletion & Erasure'}
        </h3>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1C1F] px-2 py-0.5 text-[10px] text-[#9A9E9F]">
          Scans: {scans.length} · Intel Logs: {intelligenceRecords.length}
        </span>
      </div>

      <p className="mb-3 text-[12px] leading-relaxed text-[#9A9E9F]">
        Clear all volatile in-memory scan results, intelligence records, and browser consent
        preferences immediately. CyberSentinel maintains zero persistent server user databases.
      </p>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleEraseAll}
          disabled={!hasData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3.5 py-2 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] disabled:opacity-45"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Erase All Local &amp; Session Data</span>
        </button>

        {mode === 'gdpr' && (
          <button
            type="button"
            onClick={handleExportSessionJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[11.5px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Session Data (JSON)</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <p className="mt-2.5 text-[11.5px] text-[#37E5DB]" role="status">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
