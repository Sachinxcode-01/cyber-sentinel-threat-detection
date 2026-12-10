'use client';

import { useCallback, useRef, useState } from 'react';
import { ClipboardPaste, ImagePlus, Loader2, X } from 'lucide-react';
import { SUPPORTED_IMAGE_ACCEPT } from '@/core/image/image-validator';
import { IMAGE_LIMITS } from '@/core/image/types';
import { cn } from '@/lib/utils';

interface ImageFileSelectorProps {
  files: File[];
  activeFile: File | null;
  onSelect: (files: File[]) => void;
  onRemove: (file: File) => void;
  onActiveChange: (file: File) => void;
  disabled?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MiB` : `${(bytes / 1024).toFixed(0)} KiB`;
}

/**
 * Local image selection (§9): drag-and-drop, browse, and explicit clipboard
 * paste. Files never leave the browser; the label says "Select Image".
 */
export function ImageFileSelector({
  files,
  activeFile,
  onSelect,
  onRemove,
  onActiveChange,
  disabled = false,
}: ImageFileSelectorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (disabled) return;
      const dropped = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('image/'),
      );
      if (dropped.length > 0) void onSelect(dropped);
      else setNotice('Drop PNG, JPEG, or WebP image files only.');
    },
    [disabled, onSelect],
  );

  const handlePaste = useCallback(async () => {
    setNotice(null);
    try {
      const items = await navigator.clipboard.read();
      const imageFiles: File[] = [];
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) {
          const blob = await item.getType(type);
          imageFiles.push(new File([blob], `pasted-${Date.now()}.${type.split('/')[1] ?? 'png'}`, { type }));
        }
      }
      if (imageFiles.length > 0) {
        void onSelect(imageFiles);
        setNotice('Pasted image(s) selected locally — nothing was transmitted.');
      } else {
        setNotice('No image found on the clipboard. Copy an image first, then paste.');
      }
    } catch {
      setNotice('Clipboard image access was denied by the browser. Use Browse or drag-and-drop instead.');
    }
  }, [onSelect]);

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Select image for local analysis. You can also drag and drop image files here."
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
          dragActive
            ? 'border-[#19C0BA] bg-[#0B2226]'
            : 'border-[#1E3335] bg-[#081114] hover:border-[#2B4A4D]',
          disabled && 'pointer-events-none opacity-50',
        )}
      >
        <ImagePlus className="h-6 w-6 text-[#19C0BA]" aria-hidden="true" />
        <p className="text-[12px] font-medium text-[#E6EBEB]">
          Drag and drop a screenshot, or select image
        </p>
        <p className="text-[10.5px] leading-relaxed text-[#7D8587]">
          PNG, JPEG, or WebP · max {(IMAGE_LIMITS.maxFileBytes / (1024 * 1024)).toFixed(0)} MiB ·
          processed locally, never uploaded
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={SUPPORTED_IMAGE_ACCEPT}
          multiple
          className="sr-only"
          aria-label="Choose image files"
          onChange={(e) => {
            const chosen = Array.from(e.target.files ?? []);
            if (chosen.length > 0) void onSelect(chosen);
            e.target.value = '';
          }}
        />
      </div>

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handlePaste()}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
        >
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Paste image</span>
        </button>
        <span className="text-[10.5px] text-[#7D8587]">
          Up to {IMAGE_LIMITS.maxImagesPerAssessment} images per assessment
        </span>
      </div>

      {notice && (
        <p role="status" className="mt-2 rounded-md border border-[#1B2C2F] bg-[#091417] px-2.5 py-1.5 text-[11px] text-[#9A9E9F]">
          {notice}
        </p>
      )}

      {files.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-label="Selected images">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${file.size}-${idx}`}
              className={cn(
                'flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[11px]',
                activeFile === file
                  ? 'border-[#19C0BA] bg-[#0D2123] text-[#E6EBEB]'
                  : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F]',
              )}
            >
              <button
                type="button"
                onClick={() => onActiveChange(file)}
                className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                aria-label={`Inspect ${file.name}`}
              >
                <span className="block truncate">{file.name}</span>
                <span className="cs-mono-meta text-[10px] text-[#7D8587]">
                  {formatBytes(file.size)} · {file.type || 'image'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRemove(file)}
                aria-label={`Remove ${file.name}`}
                className="rounded p-1 text-[#7D8587] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {disabled && (
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[#7D8587]">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          Analysis in progress — selection is paused.
        </p>
      )}
    </div>
  );
}
