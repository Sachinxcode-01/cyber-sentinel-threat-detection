'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { RiskGauge } from '@/components/risk/risk-gauge';
import { classifyInputType } from '@/core/detection/classifier';
import type { ScanResult } from '@/core/detection/types';
import { extractUrlsWithSpans } from '@/core/detection/url-extractor';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { SectionHeading } from '@/features/landing/components/SectionHeading';
import { landingDemoInputSchema } from '@/features/landing/schemas';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';
import type { DemoScenarioPreset } from '@/features/landing/types';
import { SecurityRadarPreview } from '@/features/landing/visualizations/SecurityRadarPreview';
import { HighlightedContent } from '@/features/scan-report/components/highlighted-content';
import { executeLocalScan } from '@/services/scan/scan.service';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { cn } from '@/lib/utils';

const DEMO_SCENARIOS: readonly DemoScenarioPreset[] = [
  {
    id: 'banking-phish',
    label: 'Suspicious Banking SMS',
    channelLabel: 'Banking Phishing',
    mode: 'phishing',
    description: 'Fictional KYC suspension lure paired with a lookalike URL and OTP request.',
    input:
      'Dear Customer, your SBI YONO KYC is suspended today. Verify within 2 hours at https://sbi-kyc.paypa1-verify.example/auth/login and enter your OTP immediately.',
  },
  {
    id: 'deceptive-url',
    label: 'Deceptive Website Link',
    channelLabel: 'URL Inspection',
    mode: 'url',
    description: 'Fictional deceptive domain mixing trusted brand framing with a suspicious host.',
    input: 'http://hdfc-verify-portal.example/secure/login?session=48291',
  },
  {
    id: 'digital-arrest',
    label: 'Digital Arrest Coercion',
    channelLabel: 'Authority Impersonation',
    mode: 'digital-arrest',
    description:
      'Fictional authority impersonation demanding video isolation and an escrow transfer.',
    input:
      'URGENT TRAI & CBI Notice: Your Aadhaar is linked to Case #CBI-2026-8472. Stay on WhatsApp video call and transfer verification deposit Rs. 25,000 to UPI cbi.escrow-verify@ybl. Do not tell anyone.',
  },
  {
    id: 'apk-sideload',
    label: 'Suspicious APK Prompt',
    channelLabel: 'Application Risk',
    mode: 'application',
    description:
      'Fictional chat prompt urging sideloaded APK installation and SMS/Accessibility access.',
    input:
      'Install banking security update https://apkpure-mirror.example/downloads/rbi-protect.apk and enable unknown sources with READ_SMS and BIND_ACCESSIBILITY_SERVICE permissions.',
  },
];

export function InteractiveDemoSection() {
  const router = useRouter();
  const runScan = useSessionScanStore((s) => s.runScan);
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(DEMO_SCENARIOS[0]!.id);
  const [inputText, setInputText] = useState<string>(DEMO_SCENARIOS[0]!.input);
  const [analyzedOriginalText, setAnalyzedOriginalText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Ready');

  const activePreset = DEMO_SCENARIOS.find((p) => p.id === selectedPresetId);
  const isFictionalExample = Boolean(
    activePreset && inputText.trim() === activePreset.input.trim(),
  );

  const detectedClassification = useMemo(() => {
    const trimmed = inputText.trim();
    if (!trimmed) return 'Empty';
    const type = classifyInputType(trimmed, extractUrlsWithSpans(trimmed), 'auto');
    if (type === 'url') return 'URL';
    if (type === 'apk') return 'App / APK';
    if (type === 'mixed') return 'Mixed Message + URL';
    return 'Text Message';
  }, [inputText]);

  const handleSelectPreset = (preset: DemoScenarioPreset) => {
    setSelectedPresetId(preset.id);
    setInputText(preset.input);
    setError(null);
    setStatusMessage('Fictional scenario loaded');
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage('Running local deterministic rules...');

    const parsed = landingDemoInputSchema.safeParse({
      content: inputText,
      mode: isFictionalExample ? (activePreset?.mode ?? 'unified') : 'unified',
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter valid text or a URL.');
      setStatusMessage('Validation required');
      return;
    }

    trackLandingInteraction('demo_started', {
      preset: isFictionalExample ? (activePreset?.id ?? 'preset') : 'custom',
    });

    // Run local engine directly without contaminating personal session analytics with demo presets
    const outcome = executeLocalScan({
      content: parsed.data.content,
      mode: parsed.data.mode,
      inputType: 'auto',
    });

    if (outcome.status !== 'success') {
      setError(outcome.status === 'error' ? outcome.message : 'Scan cancelled.');
      setStatusMessage('Analysis incomplete');
      return;
    }

    const scanResult = outcome.result;
    setResult(scanResult);
    setAnalyzedOriginalText(parsed.data.content);
    setStatusMessage(`Local assessment complete (${scanResult.durationMs}ms)`);
    trackLandingInteraction('demo_completed', {
      riskLevel: scanResult.riskLevel,
      inputType: scanResult.inputType,
    });
  };

  const handleReset = () => {
    setInputText('');
    setAnalyzedOriginalText('');
    setResult(null);
    setError(null);
    setStatusMessage('Reset');
  };

  const handleOpenFullScanner = () => {
    const trimmed = inputText.trim();
    if (trimmed) {
      if (!isFictionalExample) {
        // Carry user-authored transient assessment into the full workspace without putting text in the URL
        runScan({ content: trimmed, mode: 'unified', inputType: 'auto' });
      } else {
        setSearchQuery(trimmed);
      }
    }
    router.push(result?.inputType === 'url' ? '/scan/url' : '/scan');
  };

  const vectorProfile = result?.vectorScores ?? {
    phishing: 0,
    urlDeception: 0,
    authorityCoercion: 0,
    maliciousApp: 0,
    socialEngineering: 0,
  };

  return (
    <section
      id="interactive-demo"
      aria-labelledby="demo-heading"
      className="scroll-mt-20 py-14 md:py-20"
    >
      <div className="mx-auto max-w-340 px-4 md:px-8">
        <div id="demo-heading">
          <SectionHeading
            eyebrow="INTERACTIVE PRODUCT WORKSPACE"
            title="See CyberSentinel in action."
            description="Test a fictional scam scenario or paste your own message or link to run CyberSentinel's real local detection engine in your browser. Demo scenarios stay isolated from personal analytics."
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Compact Local Scanner Workspace */}
          <div className="cs-card flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="cs-mono-meta text-[11px] font-medium tracking-wider text-[#19C0BA] uppercase">
                  Fictional Demonstration Scenarios
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#8A9496]">
                  <Lock className="h-3 w-3 text-[#19C0BA]" aria-hidden="true" />
                  <span>Local-first · Never fetches URLs</span>
                </span>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_SCENARIOS.map((preset) => {
                  const selected = selectedPresetId === preset.id && isFictionalExample;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={cn(
                        'rounded-lg border p-2.5 text-left transition-colors focus-visible:ring-1 focus-visible:ring-[#19C0BA] focus-visible:outline-none',
                        selected
                          ? 'border-[#19C0BA] bg-[#0F2124]'
                          : 'border-[#1B2B2E] bg-[#081012] hover:border-[#244347]',
                      )}
                    >
                      <p className="text-[12px] font-medium text-[#FBFBFB]">{preset.label}</p>
                      <p className="mt-0.5 text-[10.5px] text-[#8A9496]">{preset.channelLabel}</p>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAnalyze} noValidate className="space-y-3">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="landing-demo-input"
                      className="text-[12px] font-medium text-[#DDE5E6]"
                    >
                      Suspicious message, URL, or prompt
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'cs-mono-meta rounded border px-1.5 py-0.5 text-[10px]',
                          isFictionalExample
                            ? 'border-[#3F3412] bg-[#211B0C] text-[#FDE047]'
                            : 'border-[#1E3B3E] bg-[#0D1E20] text-[#37E5DB]',
                        )}
                      >
                        {isFictionalExample ? 'Fictional Sample' : 'Custom Submission'}
                      </span>
                      <span className="cs-mono-meta rounded border border-[#1A2D30] bg-[#091214] px-1.5 py-0.5 text-[10px] text-[#9A9E9F]">
                        {detectedClassification}
                      </span>
                    </div>
                  </div>
                  <textarea
                    id="landing-demo-input"
                    rows={5}
                    maxLength={SCANNER_MAX_LENGTH}
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Paste a suspicious message, website link, or application prompt..."
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'landing-demo-error' : undefined}
                    className={cn(
                      'cs-scanner-field w-full rounded-lg border bg-[#060C0E] p-3 text-[12.5px] leading-relaxed text-[#FBFBFB] focus:outline-none',
                      error && 'cs-input-error',
                    )}
                  />
                  {error && (
                    <p
                      id="landing-demo-error"
                      role="alert"
                      className="mt-1.5 text-[11.5px] text-[#FCA5A5]"
                    >
                      {error}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#19C0BA] px-4 py-2 text-[12.5px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:ring-2 focus-visible:ring-[#37E5DB] focus-visible:outline-none"
                    >
                      <ScanSearch className="h-4 w-4" aria-hidden="true" />
                      <span>Run Local Analysis</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-[12px] font-medium text-[#9A9E9F] transition-colors hover:border-[#2A4246] hover:text-[#FBFBFB]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenFullScanner}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#37E5DB] hover:underline"
                  >
                    <span>Open Full Scanner</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#142225] pt-3 text-[11px] text-[#8A9496]">
              <span>URLs are defanged (hxxps://) and rendered as non-clickable text.</span>
              <span className="cs-mono-meta inline-flex items-center gap-1 text-[#19C0BA]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>{statusMessage}</span>
              </span>
            </div>
          </div>

          {/* Right: Live Analysis Result Output */}
          <div
            role="region"
            aria-live="polite"
            aria-label="Interactive demonstration assessment output"
            className="cs-card flex flex-col justify-between p-5 lg:col-span-6"
          >
            {!result ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#1C2E30] bg-[#060C0E] p-8 text-center">
                <ShieldCheck className="h-10 w-10 text-[#19C0BA]" aria-hidden="true" />
                <h3 className="mt-3 text-[15px] font-medium text-[#FBFBFB]">
                  Ready for local threat assessment
                </h3>
                <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-[#9A9E9F]">
                  Click <strong className="text-[#E6EBEB]">Run Local Analysis</strong> to inspect
                  the selected scenario or paste custom text to view the indicator score, 6-axis
                  threat radar, highlighted evidence, and safety guidance.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#142225] pb-3">
                  <div className="flex items-center gap-2.5">
                    <RiskBadge level={result.riskLevel} showRange />
                    <span className="cs-mono-meta text-[11px] text-[#9A9E9F]">
                      {result.inputType.toUpperCase()} · {result.durationMs}ms
                    </span>
                  </div>
                  <span className="cs-mono-meta text-[10.5px] text-[#37E5DB]">
                    Local Rules Engine
                  </span>
                </div>

                {/* Gauge + Radar Row */}
                <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                  <div className="flex justify-center rounded-lg border border-[#162426] bg-[#070E10] p-3">
                    <RiskGauge
                      score={result.riskScore}
                      riskLevel={result.riskLevel}
                      scanId={result.scanId}
                    />
                  </div>
                  <div className="flex justify-center rounded-lg border border-[#162426] bg-[#070E10] p-2">
                    <SecurityRadarPreview
                      overallScore={String(result.riskScore)}
                      subtitle={`${result.findings.length} detected indicator(s)`}
                      isIllustrative={false}
                      vectorProfile={vectorProfile}
                    />
                  </div>
                </div>

                {/* Evidence Highlighting */}
                {analyzedOriginalText && result.findings.some((f) => typeof f.startIndex === 'number') && (
                  <HighlightedContent
                    originalText={analyzedOriginalText}
                    findings={result.findings}
                  />
                )}

                {/* Detected Indicators */}
                <div className="space-y-2">
                  <h3 className="text-[12px] font-medium tracking-wider text-[#8A9496] uppercase">
                    Detected Warning Indicators ({result.findings.length})
                  </h3>
                  {result.findings.length === 0 ? (
                    <p className="rounded-lg border border-[#17282A] bg-[#070E10] p-3 text-[12px] text-[#9A9E9F]">
                      No heuristic threat patterns matched. Note: a low score does not guarantee
                      that content is safe.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {result.findings.slice(0, 4).map((f) => (
                        <li
                          key={f.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-[#172628] bg-[#081012] px-3 py-2 text-[12px]"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#E6EBEB]">{f.title}</p>
                            <p className="cs-mono-meta mt-0.5 truncate text-[10.5px] text-[#8A9496]">
                              Evidence: {f.evidence}
                            </p>
                          </div>
                          <RiskBadge level={f.severity} className="shrink-0" />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Top Recommendation */}
                {result.recommendations[0] && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-[#1E3B3E] bg-[#0B191B] p-3 text-[12px]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#37E5DB]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-medium text-[#FBFBFB]">
                        {result.recommendations[0].title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#B4BEBF]">
                        {result.recommendations[0].description}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
