'use client';

import { Loader2 } from 'lucide-react';
import type { ImageQualityAssessment } from '@/core/image/types';
import type { RecognitionQualityReport } from '@/core/ocr/recognition-quality';
import { cn } from '@/lib/utils';

interface QualityPanelsProps {
  quality: ImageQualityAssessment | null;
  recognition: RecognitionQualityReport | null;
}

const QUALITY_LABEL: Record<ImageQualityAssessment['level'], string> = {
  suitable: 'Suitable for analysis',
  'reduced-confidence': 'Reduced recognition quality',
  'partial-text': 'Partial text extracted',
  'no-readable-text': 'No readable text detected',
  'requires-correction': 'Image requires correction',
};

const QUALITY_STYLE: Record<ImageQualityAssessment['level'], string> = {
  suitable: 'border-[#1B3A3C] bg-[#0D2123] text-[#37E5DB]',
  'reduced-confidence': 'border-[#3F3412] bg-[#26200D] text-[#EAB308]',
  'partial-text': 'border-[#4A2F10] bg-[#291B0B] text-[#F59E0B]',
  'no-readable-text': 'border-[#482610] bg-[#2A180B] text-[#F97316]',
  'requires-correction': 'border-[#482610] bg-[#2A180B] text-[#F97316]',
};

/**
 * Recognition-quality and image-quality panels (§17). Quality is reported
 * separately from security risk — poor quality is never evidence of fraud.
 */
export function QualityPanels({ quality, recognition }: QualityPanelsProps) {
  if (!quality && !recognition) return null;
  const level = quality?.level ?? 'no-readable-text';

  return (
    <section aria-label="Recognition quality" className="cs-card p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="cs-card-title">Recognition Quality</h3>
        {quality && (
          <span
            className={cn(
              'inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[10.5px] font-medium',
              QUALITY_STYLE[level],
            )}
          >
            {QUALITY_LABEL[level]}
          </span>
        )}
      </div>

      {recognition && (
        <p className="mb-2 text-[11.5px] leading-relaxed text-[#9A9E9F]">{recognition.summary}</p>
      )}

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
        {quality && (
          <>
            <div>
              <dt className="text-[#7D8587]">Image quality score</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{quality.score}/100</dd>
            </div>
            <div>
              <dt className="text-[#7D8587]">Resolution</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">
                {quality.signals.resolutionWidth}×{quality.signals.resolutionHeight}
              </dd>
            </div>
            <div>
              <dt className="text-[#7D8587]">Estimated blur</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{quality.signals.estimatedBlur}%</dd>
            </div>
            <div>
              <dt className="text-[#7D8587]">Contrast proxy</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{quality.signals.contrast}</dd>
            </div>
          </>
        )}
        {recognition && (
          <>
            <div>
              <dt className="text-[#7D8587]">OCR engine confidence</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">
                {recognition.confidence !== undefined ? `${Math.round(recognition.confidence)}%` : 'Not reported'}
              </dd>
            </div>
            <div>
              <dt className="text-[#7D8587]">Words recognized</dt>
              <dd className="cs-mono-meta text-[#E6EBEB]">{recognition.wordCount}</dd>
            </div>
          </>
        )}
      </dl>

      <p className="mt-2 text-[10px] leading-relaxed text-[#7D8587]">
        OCR confidence describes text recognition only — it is not detection accuracy and not a
        safety guarantee.
      </p>

      {quality && quality.recommendations.length > 0 && (
        <ul className="mt-2 space-y-1">
          {quality.recommendations.map((rec) => (
            <li key={rec} className="flex items-start gap-1.5 text-[11px] text-[#9A9E9F]">
              <Loader2 className="hidden" aria-hidden="true" />
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#19C0BA]" aria-hidden="true" />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
