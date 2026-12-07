'use client';

import { ClipboardPaste, Loader2, SendHorizontal, Square, X } from 'lucide-react';

interface ScannerActionsProps {
  hasValue: boolean;
  isScanning: boolean;
  onClear: () => void;
  onPaste: () => void;
  onCancel: () => void;
}

export function ScannerActions({
  hasValue,
  isScanning,
  onClear,
  onPaste,
  onCancel,
}: ScannerActionsProps) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {hasValue && !isScanning && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear scanner input"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        onClick={onPaste}
        disabled={isScanning}
        aria-label="Paste from clipboard"
        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1B2C2F] bg-[#0B1416] text-[#8E9698] transition-colors hover:border-[#2A4246] hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
      >
        <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {isScanning ? (
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel active scan"
          className="inline-flex h-7 items-center gap-1.5 rounded-[7px] border border-[#4A1C20] bg-[#2B1215] px-2.5 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
        >
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          <span>Cancel</span>
          <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          aria-label="Scan Threat"
          className="inline-flex h-7 items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-2.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
        >
          <span className="hidden sm:inline">Scan Threat</span>
          <span className="sm:hidden">Scan</span>
          <SendHorizontal className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
