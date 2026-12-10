'use client';

import { RotateCw, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_PREPROCESSING,
  type PreprocessingSettings,
} from '@/core/image/image-preprocessor';
import { cn } from '@/lib/utils';

interface ImagePreprocessingControlsProps {
  settings: PreprocessingSettings;
  onChange: (settings: PreprocessingSettings) => void;
  disabled?: boolean;
}

/**
 * Automatic vs manual enhancement controls (§10). Manual brightness/contrast
 * are bounded; rotation steps are 90° increments so coordinate mapping stays
 * exact. The source file is never overwritten.
 */
export function ImagePreprocessingControls({
  settings,
  onChange,
  disabled = false,
}: ImagePreprocessingControlsProps) {
  const update = (patch: Partial<PreprocessingSettings>) =>
    onChange({ ...settings, ...patch });

  const slider = (
    id: string,
    label: string,
    value: number,
    onValue: (v: number) => void,
  ) => (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center justify-between text-[10.5px] text-[#8A9496]">
        <span>{label}</span>
        <span className="cs-mono-meta text-[#37E5DB]">{value > 0 ? `+${value}` : value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={-100}
        max={100}
        step={5}
        value={value}
        disabled={disabled || settings.mode !== 'manual'}
        onChange={(e) => onValue(Number(e.target.value))}
        className="cs-range w-full accent-[#19C0BA] disabled:opacity-40"
      />
    </div>
  );

  return (
    <section aria-label="Image enhancement" className="rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
      <h3 className="mb-2 flex items-center gap-2 text-[12px] font-medium text-[#E6EBEB]">
        <SlidersHorizontal className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
        <span>Image Enhancement</span>
      </h3>

      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Enhancement mode">
        {(
          [
            { id: 'original', label: 'Original' },
            { id: 'automatic', label: 'Automatic' },
            { id: 'manual', label: 'Manual' },
          ] as const
        ).map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={settings.mode === mode.id}
            disabled={disabled}
            onClick={() => update({ mode: mode.id })}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50',
              settings.mode === mode.id
                ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {slider('cs-brightness', 'Brightness', settings.brightness, (v) =>
          update({ brightness: v }),
        )}
        {slider('cs-contrast', 'Contrast', settings.contrast, (v) =>
          update({ contrast: v }),
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled || settings.mode === 'original'}
          onClick={() => update({ rotation: (settings.rotation + 90) % 360 })}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rotate 90° ({settings.rotation}°)</span>
        </button>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#9A9E9F]">
          <input
            type="checkbox"
            checked={settings.threshold}
            disabled={disabled || settings.mode !== 'manual'}
            onChange={(e) => update({ threshold: e.target.checked })}
            className="accent-[#19C0BA] disabled:opacity-40"
          />
          <span>Threshold (B/W)</span>
        </label>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(DEFAULT_PREPROCESSING)}
        className="mt-2 text-[10.5px] text-[#37E5DB] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
      >
        Reset enhancement to automatic defaults
      </button>
      <p className="mt-1 text-[10px] leading-relaxed text-[#7D8587]">
        Enhancement improves readability only — it never reconstructs unreadable characters and is
        not forensic verification.
      </p>
    </section>
  );
}
