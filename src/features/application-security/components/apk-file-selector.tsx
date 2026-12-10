'use client';

import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  CheckCircle2,
  FileArchive,
  FolderOpen,
  Loader2,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ARCHIVE_LIMITS } from '@/core/security/archive-limits';
import type {
  ApkInspectionStatus,
  SelectedApkInfo,
} from '@/features/application-security/hooks/use-apk-inspection';
import type { ApkWorkerStage } from '@/workers/apk-inspection.worker';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

interface ApkFileSelectorProps {
  selectedInfo: SelectedApkInfo | null;
  status: ApkInspectionStatus;
  stage: ApkWorkerStage | null;
  errorMessage: string | null;
  onSelectFile: (file: File | null) => void;
  onStartInspection: () => void;
  onCancelInspection: () => void;
  onClear: () => void;
  inputId?: string;
}

const STAGE_LABELS: Record<ApkWorkerStage, string> = {
  'validating-archive': 'Validating ZIP structure & archive limits…',
  'calculating-hash': 'Computing local SHA-256 fingerprint…',
  'parsing-manifest': 'Parsing Android Binary XML manifest…',
  'inspecting-certificates': 'Inspecting static signing metadata…',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function ApkFileSelector({
  selectedInfo,
  status,
  stage,
  errorMessage,
  onSelectFile,
  onStartInspection,
  onCancelInspection,
  onClear,
  inputId = 'apk-file-input',
}: ApkFileSelectorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const maxMb = Math.round(ARCHIVE_LIMITS.maxApkFileBytes / (1024 * 1024));
  const isInspecting = status === 'inspecting';

  useGSAP(
    () => {
      if (!dropZoneRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(dropZoneRef.current, {
          borderColor: isDragging ? '#37E5DB' : status === 'invalid-file' ? '#EF4444' : '#1C3538',
          duration: 0.18,
          ease: 'power2.out',
        });
      });
      return () => mm.revert();
    },
    { scope: dropZoneRef, dependencies: [isDragging, status] },
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    onSelectFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isInspecting) return;
    const file = e.dataTransfer.files?.[0] ?? null;
    onSelectFile(file);
  };

  return (
    <div className="space-y-2.5">
      <div
        ref={dropZoneRef}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isInspecting) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-xl border border-dashed bg-[#070E10] p-4 transition-colors',
          isDragging ? 'border-[#37E5DB] bg-[#0D1E21]' : 'border-[#1C3538]',
          status === 'invalid-file' && 'border-[#EF4444]/70 bg-[#1B0D10]',
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".apk,application/vnd.android.package-archive"
          onChange={handleFileChange}
          disabled={isInspecting}
          className="sr-only"
          aria-describedby={`${inputId}-hint`}
        />

        <div className="flex flex-col items-center text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-[#1E3B3E] bg-[#0D1B1D] text-[#37E5DB]">
            <FileArchive className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-[12.5px] font-medium text-[#FBFBFB]">
            Drop an Android APK file here or browse locally
          </p>
          <p id={`${inputId}-hint`} className="mt-1 text-[11px] text-[#8A9496]">
            Supported format: <span className="cs-mono-meta text-[#C5CDCE]">.apk</span> · Maximum{' '}
            <span className="cs-mono-meta text-[#C5CDCE]">{maxMb} MiB</span>
          </p>

          <button
            type="button"
            disabled={isInspecting}
            onClick={() => inputRef.current?.click()}
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] transition-colors hover:bg-[#193537] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Local APK</span>
          </button>
        </div>
      </div>

      <p className="flex items-start gap-1.5 rounded-lg border border-[#162628] bg-[#081012] px-2.5 py-2 text-[11px] leading-relaxed text-[#9A9E9F]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
        <span>
          Your selected APK is inspected locally where supported. CyberSentinel does not install or
          execute the application.
        </span>
      </p>

      {/* Selected file metadata & validation status */}
      {selectedInfo && (
        <div
          aria-live="polite"
          className="rounded-lg border border-[#1A2D30] bg-[#081012] p-3 text-[11.5px]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-medium text-[#E6EBEB]">{selectedInfo.name}</p>
              <p className="cs-mono-meta mt-0.5 text-[10.5px] text-[#8A9496]">
                {formatFileSize(selectedInfo.sizeBytes)} ·{' '}
                {status === 'invalid-file'
                  ? 'Rejected by pre-check'
                  : status === 'completed'
                    ? 'Static inspection complete'
                    : status === 'inspecting'
                      ? 'Inspecting locally…'
                      : 'Validated locally (ready)'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove selected APK file"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#1B2D30] text-[#9A9E9F] hover:border-[#4A1C20] hover:text-[#FCA5A5]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-[11px]">
            {status === 'invalid-file' || status === 'error' ? (
              <>
                <XCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" aria-hidden="true" />
                <span className="text-[#FCA5A5]">
                  {errorMessage ?? 'File validation failed.'}
                </span>
              </>
            ) : status === 'inspecting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#37E5DB]" aria-hidden="true" />
                <span className="text-[#37E5DB]">
                  {stage ? STAGE_LABELS[stage] : 'Inspecting archive locally…'}
                </span>
              </>
            ) : status === 'completed' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <span className="text-[#9AC8C9]">Local archive &amp; manifest parsed safely.</span>
              </>
            ) : status === 'cancelled' ? (
              <span className="text-[#FBBF24]">{errorMessage}</span>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#19C0BA]" aria-hidden="true" />
                <span className="text-[#9AC8C9]">Ready for bounded local static inspection.</span>
              </>
            )}
          </div>
        </div>
      )}

      {!selectedInfo && errorMessage && (
        <p role="alert" className="text-[11.5px] text-[#FCA5A5]">
          {errorMessage}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!selectedInfo || status === 'invalid-file' || isInspecting}
          onClick={onStartInspection}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#19C0BA] px-3.5 py-2 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isInspecting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Inspecting…</span>
            </>
          ) : (
            <span>Start Local Inspection</span>
          )}
        </button>

        {isInspecting && (
          <button
            type="button"
            onClick={onCancelInspection}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#4A1C20] bg-[#2B1215] px-3 py-2 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
          >
            Cancel
          </button>
        )}

        {(selectedInfo || status !== 'idle') && !isInspecting && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-[12px] font-medium text-[#9A9E9F] hover:border-[#2A4246] hover:text-[#FBFBFB]"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
