import { Clock, Cpu, Download, FileText, RotateCcw, Tag } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import type { ScanResult } from '@/core/detection/types';
import { downloadJsonReport, downloadPdfReport } from '@/lib/export-report';

interface ReportHeaderProps {
  result: ScanResult;
  onReset: () => void;
}

export function ReportHeader({ result, onReset }: ReportHeaderProps) {
  const formattedTime = new Date(result.analyzedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <header className="cs-card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <RiskBadge level={result.riskLevel} showRange />
          <span className="cs-mono-meta rounded-[5px] border border-[#193033] bg-[#0B1618] px-2 py-0.5 text-[10.5px] text-[#B8C0C1]">
            Score: {result.riskScore} / 100
          </span>
          <span className="cs-mono-meta rounded-[5px] border border-[#193033] bg-[#0B1618] px-2 py-0.5 text-[10.5px] uppercase text-[#19C0BA]">
            Input: {result.inputType}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#7D8587]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            <span>
              Analyzed {formattedTime} ({result.durationMs} ms)
            </span>
          </span>
          <span className="inline-flex items-center gap-1 cs-mono-meta">
            <Cpu className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            <span>
              Engine v{result.engineVersion} · Rules {result.rulesVersion}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 cs-mono-meta">
            <Tag className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
            <span>ID: {result.scanId}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => downloadJsonReport(result)}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1A2D30] bg-[#0B1416] px-2.5 py-1.5 text-[11px] font-medium text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export JSON</span>
        </button>
        <button
          type="button"
          onClick={() => downloadPdfReport(result)}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#102426] px-2.5 py-1.5 text-[11px] font-medium text-[#37E5DB] transition-colors hover:bg-[#173235] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export PDF</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#1E3B3E] bg-[#0C191B] px-3 py-1.5 text-[11.5px] font-medium text-[#DDE4E4] transition-colors hover:border-[#2E585D] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear Assessment</span>
        </button>
      </div>
    </header>
  );
}
