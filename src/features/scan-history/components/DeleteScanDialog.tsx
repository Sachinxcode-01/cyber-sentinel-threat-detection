'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import gsap from 'gsap';

interface DeleteScanDialogProps {
  count: number;
  deleteAll?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteScanDialog({ count, deleteAll, error, onConfirm, onCancel }: DeleteScanDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion || !dialogRef.current) return;
    gsap.fromTo(
      dialogRef.current,
      { opacity: 0, scale: 0.95, y: -8 },
      { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: 'power2.out' },
    );
  }, [prefersReducedMotion]);

  // Focus lifecycle: move focus into the dialog on open, trap Tab inside
  // it, restore focus to the previously focused element on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => !el.hasAttribute('disabled'));

    // Focus the Cancel button — the safe default for a destructive dialog.
    (dialogRef.current?.querySelector<HTMLElement>('[data-dialog-action="cancel"]') ??
      focusable()[0])?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-md rounded-xl border border-[#4A1C20] bg-[#0E0608] p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#4A1C20] bg-[#2B1215]">
            <AlertTriangle className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
          </div>
          <h2 id="delete-dialog-title" className="text-[14px] font-semibold text-[#FBFBFB]">
            {deleteAll ? 'Delete All Assessment History' : `Delete ${count} Assessment${count !== 1 ? 's' : ''}`}
          </h2>
        </div>

        <p className="mb-2 text-[12.5px] leading-relaxed text-[#9A9E9F]">
          {deleteAll
            ? `This will permanently remove all ${count} saved assessment${count !== 1 ? 's' : ''} from your cloud history, including any associated bookmarks and collection memberships.`
            : `This will permanently remove the selected assessment${count !== 1 ? 's' : ''} from your cloud history, including any associated bookmarks and collection memberships.`}
        </p>
        <p className="mb-5 text-[11.5px] text-[#5A6468]">
          Infrastructure backups may retain a copy for a limited period after deletion per the Privacy Policy.
        </p>

        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-[#4A1C20] bg-[#2B1215]/70 p-3 text-[12px] text-[#FCA5A5]">
            {error} You can retry the deletion.
          </p>
        )}

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            data-dialog-action="cancel"
            onClick={onCancel}
            className="rounded-lg border border-[#1C292B] bg-[#070E10] px-4 py-2 text-[12.5px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A1C20] bg-[#2B1215] px-4 py-2 text-[12.5px] font-medium text-[#FCA5A5] hover:bg-[#3B191D]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{deleteAll ? 'Delete All History' : `Delete ${count > 1 ? count + ' ' : ''}Assessment${count !== 1 ? 's' : ''}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
