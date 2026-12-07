import { AlertCircle, X } from 'lucide-react';

interface ScannerErrorProps {
  message: string;
  onDismiss?: () => void;
}

export function ScannerError({ message, onDismiss }: ScannerErrorProps) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-2 rounded-lg border border-[#4A1C20] bg-[#1D0D0F]/95 px-3 py-2 text-[11.5px] text-[#FCA5A5]"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="rounded p-0.5 text-[#FCA5A5]/80 hover:text-[#FCA5A5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
