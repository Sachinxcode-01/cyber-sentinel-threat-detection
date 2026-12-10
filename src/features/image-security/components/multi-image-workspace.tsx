'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, Trash2 } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { analyzeMultiImages, type MultiImageAssessment } from '@/services/visual-analysis/multi-image-analysis.service';
import { downloadVisualJsonReport } from '@/lib/export-report';
import { IMAGE_LIMITS } from '@/core/image/types';
import { cn } from '@/lib/utils';
import { ImageFileSelector } from '@/features/image-security/components/image-file-selector';
import { useImageScan } from '@/features/image-security/hooks/use-image-scan';
import { OCR_LANGUAGES } from '@/core/ocr/language-registry';

/**
 * Multi-image incident workspace (§27). Images are processed sequentially;
 * per-image provenance is preserved and duplicate findings are deduplicated
 * by the centralized scoring engine.
 */
export function MultiImageWorkspace() {
  const scan = useImageScan();
  const [result, setResult] = useState<MultiImageAssessment | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    if (scan.files.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setResult(null);
    try {
      const res = await analyzeMultiImages({
        files: scan.files,
        languages: scan.languages,
        preprocessing: scan.preprocessing,
        signal: controller.signal,
        onImageProgress: (done, total) => setProgress({ done, total }),
      });
      setResult(res);
      if (res.images[0]) setActiveImageId(res.images[0].imageId);
      if (res.combinedScan) {
        const { useSessionScanStore } = await import('@/stores/session-scan.store');
        useSessionScanStore.getState().addScanResult(res.combinedScan);
      }
    } finally {
      setRunning(false);
      setProgress(null);
      abortRef.current = null;
    }
  }, [scan.files, scan.languages, scan.preprocessing]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setRunning(false);
  }, []);

  const clear = useCallback(async () => {
    cancel();
    setResult(null);
    await scan.clearAll();
    setActiveImageId(null);
  }, [cancel, scan]);

  const active = result?.images.find((i) => i.imageId === activeImageId) ?? result?.images[0] ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Link
        href="/scan/image"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Screenshot Scanner</span>
      </Link>

      <h1 className="cs-title-page">Multi-Image Incident Analysis</h1>
      <p className="cs-subtitle-page mt-1 max-w-2xl">
        Analyse several related screenshots together. Images are processed sequentially in your
        browser; findings keep their source image, and duplicates never inflate the score.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <section aria-label="Images" className="cs-card p-3">
            <ImageFileSelector
              files={scan.files}
              activeFile={scan.activeFile}
              onSelect={(f) => void scan.selectFiles(f)}
              onRemove={scan.removeFile}
              onActiveChange={scan.setActiveFile}
              disabled={running}
            />
          </section>

          <section aria-label="OCR language" className="rounded-lg border border-[#1B2D30] bg-[#081114] p-3">
            <p className="mb-2 text-[11px] text-[#8A9496]">OCR languages</p>
            <div className="flex flex-wrap gap-1.5">
              {OCR_LANGUAGES.map((lang) => {
                const activeLang = scan.languages.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={activeLang}
                    disabled={running}
                    onClick={() =>
                      scan.setLanguages((prev) =>
                        activeLang
                          ? prev.length > 1
                            ? prev.filter((l) => l !== lang.code)
                            : prev
                          : [...prev, lang.code],
                      )
                    }
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50',
                      activeLang
                        ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                        : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
                    )}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={scan.files.length === 0 || running}
              onClick={() => void run()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-2 text-[12px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>
                    Processing {progress ? `${progress.done}/${progress.total}` : '…'}
                  </span>
                </>
              ) : (
                <span>Analyse {scan.files.length} image{scan.files.length === 1 ? '' : 's'} sequentially</span>
              )}
            </button>
            {running && (
              <button
                type="button"
                onClick={cancel}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#482610] bg-[#2A180B] px-3 py-2 text-[12px] text-[#F97316] hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <span>Cancel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void clear()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-2 text-[12px] text-[#9A9E9F] hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          </div>
          {scan.error && (
            <p role="alert" className="rounded-lg border border-[#482610] bg-[#2A180B] px-3 py-2 text-[11.5px] text-[#FDBA74]">
              {scan.error}
            </p>
          )}
        </div>

        <div className="space-y-3 lg:col-span-8">
          {result?.combinedScan && (
            <section aria-label="Combined assessment" className="cs-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="cs-card-title">Combined Security Assessment</h2>
                  <p className="mt-1 text-[11.5px] text-[#9A9E9F]">
                    {result.images.length} image{result.images.length === 1 ? '' : 's'} · {result.combinedEvidence.length} evidence item
                    {result.combinedEvidence.length === 1 ? '' : 's'} · Categories:{' '}
                    {result.combinedScan.categories.join(', ')}
                  </p>
                </div>
                <RiskBadge level={result.combinedScan.riskLevel} />
              </div>
              <div className="mt-2 flex justify-center">
                <RiskGauge
                  score={result.combinedScan.riskScore}
                  riskLevel={result.combinedScan.riskLevel}
                  scanId={result.combinedScan.scanId}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  result.combinedScan &&
                  downloadVisualJsonReport(result.combinedScan, {
                    mode: 'Multi-Image',
                    imageCount: result.images.length,
                    limitations: result.limitations,
                  })
                }
                className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-1.5 text-[11.5px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export sanitized multi-image report</span>
              </button>
            </section>
          )}

          {result?.inconclusive && (
            <p role="status" className="rounded-lg border border-[#482610] bg-[#2A180B] px-3 py-2 text-[12px] text-[#FDBA74]">
              {result.inconclusiveReason}
            </p>
          )}

          {result && result.images.length > 0 && (
            <section aria-label="Per-image results" className="cs-card p-4">
              <h3 className="cs-card-title mb-2">Per-Image Results</h3>
              <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Images">
                {result.images.map((img) => (
                  <button
                    key={img.imageId}
                    type="button"
                    role="tab"
                    aria-selected={active?.imageId === img.imageId}
                    onClick={() => setActiveImageId(img.imageId)}
                    className={cn(
                      'rounded-md border px-2.5 py-1.5 text-[11px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                      active?.imageId === img.imageId
                        ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                        : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
                    )}
                  >
                    <span className="block max-w-[180px] truncate">{img.fileName}</span>
                    <span className="cs-mono-meta text-[9.5px] opacity-80">
                      {img.scan ? `${img.scan.riskScore} · ${img.scan.riskLevel}` : img.error ? 'failed' : 'inconclusive'}
                    </span>
                  </button>
                ))}
              </div>
              {active && (
                <div>
                  <p className="mb-1 text-[11px] text-[#7D8587]">
                    {active.fileName} · {active.originalWidth}×{active.originalHeight} ·{' '}
                    {active.ocr.status} · {active.ocr.processingDurationMs} ms
                  </p>
                  <pre className="cs-mono-meta max-h-48 overflow-auto whitespace-pre-wrap rounded-md border border-[#142629] bg-[#060C0E] p-3 text-[11px] leading-relaxed text-[#C5CDCE]">
                    {active.ocr.text || '(no text extracted)'}
                  </pre>
                  {active.error && (
                    <p className="mt-2 text-[11.5px] text-[#FDBA74]">{active.error}</p>
                  )}
                </div>
              )}
            </section>
          )}

          {result && result.limitations.length > 0 && (
            <section aria-label="Limitations" className="cs-card p-4">
              <h3 className="cs-card-title mb-2">Limitations</h3>
              <ul className="space-y-1.5 text-[11.5px] text-[#9A9E9F]">
                {result.limitations.map((lim) => (
                  <li key={lim} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!result && !running && (
            <section aria-label="About multi-image analysis" className="cs-card p-4">
              <h3 className="cs-card-title mb-2">How multi-image analysis works</h3>
              <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Select up to {IMAGE_LIMITS.maxImagesPerAssessment} related screenshots (for
                    example, consecutive messages in one suspicious conversation). They are read
                    one at a time to bound memory use.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    CyberSentinel treats the grouping as your context only — it does not infer that
                    screenshots share a sender or incident.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Duplicate findings across images are deduplicated before scoring, so repeating
                    the same phrase in three screenshots cannot inflate the risk score.
                  </span>
                </li>
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
