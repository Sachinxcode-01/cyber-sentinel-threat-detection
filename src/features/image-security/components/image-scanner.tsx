'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  ArrowLeft,
  Download,
  Languages,
  Loader2,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import { buildRadarDimensionsForScan } from '@/components/risk/risk-radar';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { OCR_LANGUAGES } from '@/core/ocr/language-registry';
import { ExtractedTextEditor } from '@/features/image-security/components/extracted-text-editor';
import { ImageEvidenceViewer } from '@/features/image-security/components/image-evidence-viewer';
import { ImageFileSelector } from '@/features/image-security/components/image-file-selector';
import { ImagePreprocessingControls } from '@/features/image-security/components/image-preprocessing-controls';
import { QualityPanels } from '@/features/image-security/components/quality-panels';
import { useImageScan } from '@/features/image-security/hooks/use-image-scan';
import { downloadVisualJsonReport } from '@/lib/export-report';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

const CHANNEL_HINTS = [
  { id: 'unknown', label: 'Auto-detect' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'sms', label: 'SMS' },
  { id: 'email', label: 'Email' },
  { id: 'general-text', label: 'General' },
] as const;

/**
 * Screenshot Security Scanner workspace (§8): left input controls, center
 * visual inspection with evidence overlays, right security assessment, and
 * bottom detailed results. All processing is browser-local.
 */
export function ImageScanner() {
  const scan = useImageScan();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const activeAssessment = scan.assessment;
  const isBusy =
    scan.stage === 'loading-assets' || scan.stage === 'recognizing' || scan.stage === 'analyzing';

  // Object URL lifecycle for the active file preview.
  useEffect(() => {
    if (!scan.activeFile) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    const url = URL.createObjectURL(scan.activeFile);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [scan.activeFile]);

  // Decorative scanning-line sweep during recognition (real progress is in
  // the progress bar / aria-live region — the line indicates activity only).
  useGSAP(
    () => {
      if (!isBusy || !scanLineRef.current) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tween = gsap.fromTo(
          scanLineRef.current,
          { top: '2%' },
          { top: '96%', duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 },
        );
        return () => {
          tween.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [isBusy] },
  );

  const toggleLanguage = (code: string) => {
    scan.setLanguages((prev) => {
      if (prev.includes(code)) {
        const next = prev.filter((l) => l !== code);
        return next.length > 0 ? next : prev;
      }
      return [...prev, code];
    });
  };

  const progressPercent = scan.progress
    ? Math.round(Math.min(1, Math.max(0, scan.progress.progress)) * 100)
    : 0;

  return (
    <div ref={rootRef} className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Visual Threat Scanner</h1>
          <p className="cs-subtitle-page mt-1 max-w-2xl">
            Extract and analyse suspicious messages, screenshots, images and QR codes through
            privacy-first visual security inspection.
          </p>
        </div>
        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Browser-local OCR · Images never uploaded</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: input controls */}
        <div className="space-y-3 lg:col-span-3">
          <section aria-label="Image selection" className="cs-card p-3">
            <ImageFileSelector
              files={scan.files}
              activeFile={scan.activeFile}
              onSelect={(f) => void scan.selectFiles(f)}
              onRemove={scan.removeFile}
              onActiveChange={scan.setActiveFile}
              disabled={isBusy}
            />
          </section>

          <section aria-label="OCR language" className="rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
            <h3 className="mb-2 flex items-center gap-2 text-[12px] font-medium text-[#E6EBEB]">
              <Languages className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
              <span>OCR Language</span>
            </h3>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="OCR languages">
              {OCR_LANGUAGES.map((lang) => {
                const active = scan.languages.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={active}
                    disabled={isBusy}
                    onClick={() => toggleLanguage(lang.code)}
                    title={`${lang.label} — detection coverage: ${lang.detectionSupport}. ${lang.detectionNote}`}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50',
                      active
                        ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                        : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
                    )}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[#7D8587]">
              OCR reads English, Hindi, and Kannada. Threat-text analysis is full for English,
              partial for Hindi/Hinglish, and not yet semantic for Kannada (Phase 12).
            </p>
            <label htmlFor="cs-channel-hint" className="mt-2 block text-[10.5px] text-[#8A9496]">
              Message channel (optional)
            </label>
            <select
              id="cs-channel-hint"
              value={scan.channelHint}
              disabled={isBusy}
              onChange={(e) => scan.setChannelHint(e.target.value as typeof scan.channelHint)}
              className="cs-scanner-field mt-1 w-full rounded-md border bg-[#060C0E] px-2 py-1.5 text-[12px] text-[#FBFBFB] focus:outline-none disabled:opacity-50"
            >
              {CHANNEL_HINTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </section>

          <ImagePreprocessingControls
            settings={scan.preprocessing}
            onChange={scan.setPreprocessing}
            disabled={isBusy}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!scan.activeFile || isBusy}
              onClick={() => void scan.runAnalysis()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-2 text-[12px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analysing…</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  <span>Analyse Image</span>
                </>
              )}
            </button>
            {isBusy && (
              <button
                type="button"
                onClick={() => void scan.cancel()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[12px] text-[#F97316] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void scan.clearAll()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-2 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear assessment</span>
            </button>
          </div>

          {scan.error && (
            <p role="alert" className="rounded-lg border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11.5px] text-[#FDBA74]">
              {scan.error}
            </p>
          )}
          {scan.stage === 'cancelled' && (
            <p role="status" className="rounded-lg border border-[#1B2C2F] bg-[#091417] px-3 py-2 text-[11.5px] text-[#9A9E9F]">
              Analysis was cancelled. No metrics were recorded and the OCR worker was terminated.
            </p>
          )}
        </div>

        {/* Center: visual inspection */}
        <div className="space-y-3 lg:col-span-5">
          <section aria-label="Visual inspection" className="cs-card p-3">
            <div className="relative">
              {isBusy && (
                <div
                  ref={scanLineRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 right-2 z-10 h-[2px] rounded bg-[#37E5DB]/80 shadow-[0_0_12px_rgba(55,229,219,0.7)]"
                  style={{ top: '2%' }}
                />
              )}
              <ImageEvidenceViewer
                imageSrc={previewUrl}
                evidence={activeAssessment?.evidence ?? []}
                transform={activeAssessment?.transform ?? null}
                activeEvidenceId={activeEvidenceId}
                onSelectEvidence={setActiveEvidenceId}
                imageAlt={
                  scan.activeFile
                    ? `Selected image: ${scan.activeFile.name}. Evidence regions are described in the findings list.`
                    : 'No image selected'
                }
              />
            </div>

            {isBusy && (
              <div className="mt-3" role="status" aria-live="polite">
                <div className="mb-1 flex items-center justify-between text-[11px] text-[#9A9E9F]">
                  <span>
                    {scan.stage === 'loading-assets'
                      ? 'Loading OCR engine and language data (first run only)…'
                      : scan.progress?.status
                        ? `Recognizing text — ${scan.progress.status}`
                        : 'Recognizing text…'}
                  </span>
                  <span className="cs-mono-meta">{progressPercent}%</span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-[#122024]"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="OCR recognition progress"
                >
                  <div
                    className="h-full rounded-full bg-[#19C0BA] transition-[width] duration-200"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-[#7D8587]">
                  The sweep line is decorative; the bar above shows actual engine progress.
                </p>
              </div>
            )}

            {activeAssessment?.ocr && activeAssessment.ocr.text.trim().length === 0 && !isBusy && (
              <p className="mt-3 rounded-lg border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11.5px] text-[#FDBA74]" role="status">
                No readable text was detected in this image. CyberSentinel cannot produce a risk
                score from an unreadable image — this is inconclusive, not safe. Try a clearer
                screenshot, crop, or a different OCR language.
              </p>
            )}
          </section>

          {activeAssessment && (
            <ExtractedTextEditor
              ocrText={activeAssessment.ocr.text}
              regions={activeAssessment.ocr.regions}
              onAnalyzeCorrected={scan.analyzeCorrectedText}
              onRerunOcr={() => void scan.runAnalysis()}
              disabled={isBusy}
            />
          )}
        </div>

        {/* Right: security assessment */}
        <div className="space-y-3 lg:col-span-4">
          {activeAssessment?.scan ? (
            <>
              <section aria-label="Risk assessment" className="cs-card p-4">
                <div className="mb-1 flex items-center justify-between">
                  <h3 className="cs-card-title">Security Assessment</h3>
                  <RiskBadge level={activeAssessment.scan.riskLevel} />
                </div>
                <RiskGauge
                  score={activeAssessment.scan.riskScore}
                  riskLevel={activeAssessment.scan.riskLevel}
                  scanId={activeAssessment.scan.scanId}
                />
                {activeAssessment.scan.categories.length > 0 && (
                  <p className="mt-2 text-center text-[11px] text-[#9A9E9F]">
                    Categories: {activeAssessment.scan.categories.join(', ')}
                  </p>
                )}
              </section>

              <QualityPanels
                quality={activeAssessment.quality}
                recognition={activeAssessment.recognition}
              />

              <section aria-label="Threat radar" className="cs-card p-3">
                <RiskAssessmentRadar
                  overallScore={String(activeAssessment.scan.riskScore)}
                  subtitle="Threat vector profile"
                  dimensions={buildRadarDimensionsForScan(activeAssessment.scan)}
                  isIllustrative={false}
                />
              </section>
            </>
          ) : isBusy ? (
            <section aria-label="Risk assessment pending" className="cs-card p-4">
              <p className="flex items-center gap-2 text-[12px] text-[#9A9E9F]">
                <Loader2 className="h-4 w-4 animate-spin text-[#19C0BA]" aria-hidden="true" />
                <span>Waiting for recognition to complete…</span>
              </p>
              <QualityPanels
                quality={activeAssessment?.quality ?? null}
                recognition={activeAssessment?.recognition ?? null}
              />
            </section>
          ) : (
            <section aria-label="About this scanner" className="cs-card p-4">
              <h3 className="cs-card-title mb-2 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <span>How screenshot analysis works</span>
              </h3>
              <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Images are decoded and read locally with Tesseract.js OCR — nothing is uploaded
                    to a server.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Extracted text flows through the same centralized detection and scoring engine
                    as pasted messages; evidence highlights map only where OCR regions are reliable.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Failed or unreadable recognition is reported as inconclusive — never as a low
                    risk score.
                  </span>
                </li>
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Bottom: detailed results */}
      {activeAssessment && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section aria-label="Detected evidence" className="cs-card p-4 lg:col-span-7">
            <h3 className="cs-card-title mb-2">Key Evidence</h3>
            {activeAssessment.evidence.length === 0 ? (
              <p className="text-[12px] text-[#9A9E9F]">
                {activeAssessment.scan
                  ? 'No detection-rule evidence was matched in the extracted text.'
                  : 'No assessment is available for this image.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {activeAssessment.evidence.map((ev) => (
                  <li key={ev.findingId}>
                    <button
                      type="button"
                      onClick={() => setActiveEvidenceId(ev.findingId)}
                      aria-pressed={activeEvidenceId === ev.findingId}
                      className={cn(
                        'w-full rounded-md border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                        activeEvidenceId === ev.findingId
                          ? 'border-[#19C0BA] bg-[#0D2123]'
                          : 'border-[#1B2D30] bg-[#0A1315] hover:border-[#2B4A4D]',
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#E6EBEB]">
                        <span>{ev.title}</span>
                        <span className="rounded-[4px] border border-[#1B3A3C] bg-[#0D2123] px-1.5 py-0.5 text-[9.5px] uppercase tracking-wide text-[#37E5DB]">
                          {ev.category}
                        </span>
                        <span className="text-[10px] font-normal text-[#7D8587]">
                          {ev.mapped ? 'Highlighted on image' : 'Textual evidence only'}
                        </span>
                      </span>
                      {ev.regionText && (
                        <span className="cs-mono-meta mt-1 block truncate text-[11px] text-[#9A9E9F]">
                          “{ev.regionText}”
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Safety recommendations" className="cs-card p-4 lg:col-span-5">
            <h3 className="cs-card-title mb-2">Safety Recommendations</h3>
            {activeAssessment.scan ? (
              <ul className="space-y-2">
                {activeAssessment.scan.recommendations.slice(0, 5).map((rec) => (
                  <li key={rec.id} className="text-[12px] leading-relaxed text-[#9A9E9F]">
                    <span className="font-medium text-[#E6EBEB]">{rec.title}. </span>
                    {rec.description}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-[#9A9E9F]">Recommendations appear after analysis.</p>
            )}

            <div className="mt-3 border-t border-[#142629] pt-3">
              <h4 className="mb-1 text-[11px] font-medium text-[#E6EBEB]">Detected URLs</h4>
              {activeAssessment.scan?.extractedUrls.length ? (
                <ul className="space-y-1">
                  {activeAssessment.scan.extractedUrls.slice(0, 5).map((u) => (
                    <li key={u} className="cs-mono-meta truncate text-[11px] text-[#9A9E9F]">
                      {u}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-[#7D8587]">No URLs were extracted.</p>
              )}
            </div>

            <button
              type="button"
              disabled={!activeAssessment.scan}
              onClick={() =>
                activeAssessment.scan &&
                downloadVisualJsonReport(activeAssessment.scan, {
                  mode: 'Screenshot OCR',
                  imageCount: 1,
                  limitations: activeAssessment.limitations,
                })
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-1.5 text-[11.5px] text-[#C5CDCE] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export sanitized report (JSON)</span>
            </button>
            <p className="mt-1 text-[10px] text-[#7D8587]">
              Exports exclude the raw image and unredacted OCR text by default.
            </p>
          </section>
        </div>
      )}

      {activeAssessment && activeAssessment.limitations.length > 0 && (
        <section aria-label="Analysis limitations" className="cs-card mt-4 p-4">
          <h3 className="cs-card-title mb-2">Limitations</h3>
          <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#9A9E9F]">
            {activeAssessment.limitations.slice(0, 8).map((lim) => (
              <li key={lim} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {activeAssessment?.scan
          ? `Screenshot analysis complete. Risk score ${activeAssessment.scan.riskScore} out of 100, classified as ${activeAssessment.scan.riskLevel}.`
          : ''}
      </div>
    </div>
  );
}
