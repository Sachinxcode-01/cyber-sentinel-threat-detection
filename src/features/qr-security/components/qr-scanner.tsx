'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  ClipboardPaste,
  Download,
  ImagePlus,
  Loader2,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Type,
} from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { CameraScanner } from '@/features/qr-security/components/camera-scanner';
import { QrPayloadInspector } from '@/features/qr-security/components/qr-payload-inspector';
import { useQrScanner, type QrScanMode } from '@/features/qr-security/hooks/use-qr-scanner';
import { SUPPORTED_IMAGE_ACCEPT, validateImageBytes } from '@/core/image/image-validator';
import { downloadVisualJsonReport } from '@/lib/export-report';
import { cn } from '@/lib/utils';

const MODES: Array<{ id: QrScanMode; label: string; Icon: typeof ImagePlus }> = [
  { id: 'image', label: 'QR Image', Icon: ImagePlus },
  { id: 'camera', label: 'Live Camera', Icon: Camera },
  { id: 'manual', label: 'Manual Content', Icon: Type },
];

/**
 * QR Security Inspector workspace (§18): image decode, live camera decode,
 * or manual payload review — always inert, always explainable.
 */
export function QrScanner() {
  const scanner = useQrScanner();
  const [manualText, setManualText] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [cameraPaused, setCameraPaused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const assessment = scanner.assessment;

  // Revoke preview object URLs on change/unmount.
  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const handleFile = async (file: File) => {
    setFileNotice(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateImageBytes(bytes, file.type);
    if (!check.success) {
      setFileNotice(check.error.message);
      return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(URL.createObjectURL(file));
    setSelectedFile(file);
    void scanner.analyzeFile(file);
  };

  const handlePasteImage = async () => {
    setFileNotice(null);
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) {
          const blob = await item.getType(type);
          const file = new File([blob], `pasted-qr.${type.split('/')[1] ?? 'png'}`, { type });
          void handleFile(file);
          return;
        }
      }
      setFileNotice('No image found on the clipboard. Copy a QR image first, then paste.');
    } catch {
      setFileNotice('Clipboard image access was denied. Use Browse or drag-and-drop instead.');
    }
  };

  const switchMode = (next: QrScanMode) => {
    scanner.setMode(next);
    setCameraPaused(false);
  };

  const scanAgain = () => {
    scanner.clear();
    setCameraPaused(false);
    setSelectedFile(null);
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
      setImageUrl(null);
    }
  };

  const payeeSummary = useMemo(() => {
    const info = assessment?.assessment?.upi?.info;
    if (!info) return undefined;
    const parts: string[] = [];
    if (info.payeeName) parts.push(`Payee (reported): ${info.payeeName}`);
    if (info.payeeAddress) parts.push(`Address (reported, unmasked in payload): ${info.payeeAddress}`);
    if (info.amount !== undefined) parts.push(`Amount: ${info.currency ?? 'INR'} ${info.amount}`);
    return parts.join('; ') || undefined;
  }, [assessment]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">QR Security Inspector</h1>
          <p className="cs-subtitle-page mt-1 max-w-2xl">
            Inspect QR code contents before opening websites, launching applications or initiating
            payment-related actions.
          </p>
        </div>
        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Payloads stay inert · Nothing auto-opens</span>
        </span>
      </div>

      {/* Mode tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="QR input method">
        {MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scanner.mode === id}
            onClick={() => switchMode(id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
              scanner.mode === id
                ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Input column */}
        <div className="space-y-3 lg:col-span-5">
          {scanner.mode === 'image' && (
            <section aria-label="QR image selection" className="cs-card p-3">
              <div
                role="button"
                tabIndex={0}
                aria-label="Select a QR code image. You can also drag and drop."
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !scanner.isDecoding) {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const f = e.dataTransfer.files[0];
                  if (f) void handleFile(f);
                }}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                  dragActive
                    ? 'border-[#19C0BA] bg-[#0B2226]'
                    : 'border-[#1E3335] bg-[#081114] hover:border-[#2B4A4D]',
                )}
              >
                <QrCode className="h-7 w-7 text-[#19C0BA]" aria-hidden="true" />
                <p className="text-[12px] font-medium text-[#E6EBEB]">
                  Drag a QR image here, or select image
                </p>
                <p className="text-[10.5px] text-[#7D8587]">
                  PNG, JPEG, WebP · decoded locally · a camera is not required
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept={SUPPORTED_IMAGE_ACCEPT}
                  className="sr-only"
                  aria-label="Choose QR image file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                    e.target.value = '';
                  }}
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handlePasteImage()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2D30] bg-[#0B1517] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste QR image</span>
                </button>
                <span className="text-[10.5px] text-[#7D8587]">
                  One code per image — crop to inspect additional codes.
                </span>
              </div>
              {fileNotice && (
                <p role="alert" className="mt-2 rounded-md border border-[#482610] bg-[#2A180B] px-2.5 py-1.5 text-[11px] text-[#FDBA74]">
                  {fileNotice}
                </p>
              )}
              {scanner.isDecoding && (
                <p className="mt-2 flex items-center gap-2 text-[11px] text-[#9A9E9F]" role="status">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#19C0BA]" aria-hidden="true" />
                  Decoding locally…
                </p>
              )}
              {imageUrl && selectedFile && (
                <div className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={`Selected QR image: ${selectedFile.name}`}
                    className="mx-auto max-h-56 w-auto rounded-lg border border-[#1B2D30]"
                  />
                  <p className="cs-mono-meta mt-1 text-center text-[10px] text-[#7D8587]">
                    {selectedFile.name}
                  </p>
                </div>
              )}
            </section>
          )}

          {scanner.mode === 'camera' && (
            <CameraScanner
              onFrame={scanner.processCameraFrame}
              onDecoded={() => setCameraPaused(true)}
              paused={cameraPaused}
            />
          )}

          {scanner.mode === 'manual' && (
            <section aria-label="Manual decoded content" className="cs-card p-3">
              <label htmlFor="cs-manual-qr" className="mb-1 block text-[11px] text-[#8A9496]">
                Decoded QR content (paste the text another scanner showed you)
              </label>
              <textarea
                id="cs-manual-qr"
                value={manualText}
                rows={4}
                maxLength={4096}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="e.g. https://example.com/... or upi://pay?pa=...&pn=...&am=..."
                className="cs-scanner-field w-full resize-y rounded-md border bg-[#060C0E] px-3 py-2 text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              />
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scanner.analyzeManual(manualText)}
                  className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1.5 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA]"
                >
                  <span>Inspect content</span>
                </button>
                <span className="cs-mono-meta text-[10px] text-[#7D8587]">
                  {manualText.length}/4096 chars · treated as inert text
                </span>
              </div>
            </section>
          )}

          {(scanner.error || scanner.hint) && (
            <p
              role={scanner.error ? 'alert' : 'status'}
              className={cn(
                'rounded-lg border px-3 py-2 text-[11.5px]',
                scanner.error
                  ? 'border-[#482610] bg-[#2A180B] text-[#FDBA74]'
                  : 'border-[#1B2C2F] bg-[#091417] text-[#9A9E9F]',
              )}
            >
              {scanner.error ?? scanner.hint}
            </p>
          )}
        </div>

        {/* Result column */}
        <div className="space-y-3 lg:col-span-7">
          {assessment?.decoded && assessment.assessment ? (
            <>
              <QrPayloadInspector decoded={assessment.decoded} assessment={assessment.assessment} />

              {assessment.scan && (
                <section aria-label="QR security assessment" className="cs-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="cs-card-title">QR Security Assessment</h3>
                      <p className="mt-1 text-[11.5px] text-[#9A9E9F]">
                        Centralized scoring · {assessment.scan.findings.length} finding
                        {assessment.scan.findings.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <RiskBadge level={assessment.scan.riskLevel} />
                  </div>
                  <div className="mt-2 flex justify-center">
                    <RiskGauge
                      score={assessment.scan.riskScore}
                      riskLevel={assessment.scan.riskLevel}
                      scanId={assessment.scan.scanId}
                    />
                  </div>

                  {assessment.scan.findings.length > 0 ? (
                    <ul className="mt-3 space-y-2 border-t border-[#142629] pt-3">
                      {assessment.scan.findings.slice(0, 6).map((f) => (
                        <li key={f.id} className="text-[12px] leading-relaxed text-[#9A9E9F]">
                          <span className="font-medium text-[#E6EBEB]">{f.title}. </span>
                          {f.description}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 border-t border-[#142629] pt-3 text-[12px] text-[#9A9E9F]">
                      No structural risk indicators were matched for this payload type. This is not
                      proof the destination or instruction is safe.
                    </p>
                  )}

                  {assessment.scan.recommendations.length > 0 && (
                    <div className="mt-3 border-t border-[#142629] pt-3">
                      <h4 className="mb-1.5 text-[11px] font-medium text-[#E6EBEB]">
                        Protective actions
                      </h4>
                      <ul className="space-y-1.5">
                        {assessment.scan.recommendations.slice(0, 4).map((rec) => (
                          <li key={rec.id} className="text-[12px] leading-relaxed text-[#9A9E9F]">
                            <span className="font-medium text-[#E6EBEB]">{rec.title}. </span>
                            {rec.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#142629] pt-3">
                    <button
                      type="button"
                      onClick={scanAgain}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-1.5 text-[11.5px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Scan again</span>
                    </button>
                    <button
                      type="button"
                      disabled={!assessment.scan}
                      onClick={() => {
                        const current = assessment;
                        const scanResult = current.scan;
                        const decodedNow = current.decoded;
                        if (!scanResult || !decodedNow) return;
                        downloadVisualJsonReport(scanResult, {
                          mode:
                            decodedNow.payloadType === 'upi-payment'
                              ? 'Payment QR'
                              : scanner.mode === 'camera'
                                ? 'Live Camera QR'
                                : 'QR Image',
                          qrPayloadType: decodedNow.payloadType,
                          qrPayeeSummary: payeeSummary,
                          limitations: current.limitations,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-3 py-1.5 text-[11.5px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Export sanitized QR report</span>
                    </button>
                  </div>
                </section>
              )}

              {assessment.limitations.length > 0 && (
                <section aria-label="QR limitations" className="cs-card p-4">
                  <h3 className="cs-card-title mb-2">Limitations</h3>
                  <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#9A9E9F]">
                    {assessment.limitations.slice(0, 8).map((lim) => (
                      <li key={lim} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <section aria-label="About QR inspection" className="cs-card p-4">
              <h3 className="cs-card-title mb-2 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <span>How QR inspection works</span>
              </h3>
              <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    QR codes are decoded entirely in your browser (ZXing, with the native
                    BarcodeDetector API where supported). Images and camera frames are never
                    transmitted.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    Decoded websites go through the existing structural URL analyzer; payment QRs
                    are parsed inertly with unverified payee framing. Nothing auto-opens,
                    auto-launches, or auto-pays.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
                  <span>
                    A successful decode does not mean the destination is safe — scoring describes
                    matched indicators only.
                  </span>
                </li>
              </ul>
              <p className="mt-3 rounded-md border border-[#1B3A3C] bg-[#0D2123] px-3 py-2 text-[11px] leading-relaxed text-[#9AE6DF]">
                Remember: you never need to scan a payment QR code or enter a UPI PIN to receive an
                ordinary refund or incoming transfer.
              </p>
            </section>
          )}
        </div>
      </div>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {assessment?.scan
          ? `QR assessment complete. Payload type ${assessment.decoded?.payloadType}. Risk score ${assessment.scan.riskScore} out of 100, classified as ${assessment.scan.riskLevel}.`
          : ''}
      </div>
    </div>
  );
}
