'use client';

import Link from 'next/link';
import { ArrowLeft, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { ANDROID_PERMISSION_REGISTRY } from '@/core/application/permission-classifier';
import type { ApplicationAnalysisMode } from '@/core/application/types';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { AnalysisModeSelector } from '@/features/application-security/components/analysis-mode-selector';
import { ApkFileSelector } from '@/features/application-security/components/apk-file-selector';
import { ApplicationReport } from '@/features/application-security/components/application-report';
import { InstallationSourcePanel } from '@/features/application-security/components/installation-source-panel';
import { useApplicationScan } from '@/features/application-security/hooks/use-application-scan';
import { cn } from '@/lib/utils';

interface ApplicationScannerProps {
  initialMode?: ApplicationAnalysisMode;
  initialPermissions?: string[];
}

export function ApplicationScanner({
  initialMode = 'apk-file',
  initialPermissions = [],
}: ApplicationScannerProps) {
  const {
    mode,
    setMode,
    installationSource,
    setInstallationSource,
    claimedOrganization,
    setClaimedOrganization,
    claimedPurpose,
    setClaimedPurpose,
    installUrl,
    setInstallUrl,
    installMessage,
    setInstallMessage,
    sha256Input,
    setSha256Input,
    selectedPermissions,
    setSelectedPermissions,
    togglePermission,
    validationError,
    setValidationError,
    report,
    apk,
    rep,
    runAnalysis,
    checkReputationWithConsent,
    skipReputationCheck,
    handleClearAll,
  } = useApplicationScan(initialMode, initialPermissions);

  const isInspectingApk = apk.status === 'inspecting';

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Operations Center</span>
        </Link>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Local Static Inspection · Never Installs or Executes</span>
        </span>
      </div>

      {/* Page Heading */}
      <div className="mb-5">
        <h1 className="cs-title-page">Application Security Inspector</h1>
        <p className="cs-subtitle-page mt-1 max-w-3xl">
          Assess suspicious installation links, Android application files, permission requests and
          known file reputation indicators before making a security decision.
        </p>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Analytical Panel */}
        <aside className="space-y-3 lg:col-span-4 xl:col-span-4">
          <section aria-label="Application input controls" className="cs-card space-y-3 p-4">
            <h2 className="cs-card-title">Analysis Mode &amp; Inputs</h2>

            <AnalysisModeSelector
              mode={mode}
              disabled={isInspectingApk}
              onChange={(nextMode) => {
                setMode(nextMode);
                setValidationError(null);
              }}
            />

            <div className="border-t border-[#142325] pt-3">
              {mode === 'apk-file' && (
                <ApkFileSelector
                  selectedInfo={apk.selectedInfo}
                  status={apk.status}
                  stage={apk.stage}
                  errorMessage={apk.errorMessage}
                  onSelectFile={(file) => {
                    apk.selectFile(file);
                    setValidationError(null);
                  }}
                  onStartInspection={() => void runAnalysis()}
                  onCancelInspection={apk.cancelInspection}
                  onClear={handleClearAll}
                />
              )}

              {mode === 'install-url' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] text-[#7D8587]">Synthetic Sample:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInstallUrl('https://apkpure-mirror.example/downloads/sbi-kyc-update.apk');
                        setInstallationSource('unverified-link');
                        setClaimedOrganization('State Bank of India');
                        setValidationError(null);
                      }}
                      className="rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] hover:border-[#19C0BA] hover:text-[#37E5DB]"
                    >
                      Sideloaded KYC APK URL
                    </button>
                  </div>
                  <label
                    htmlFor="app-install-url"
                    className="block text-[11.5px] font-medium text-[#D2DADB]"
                  >
                    Application Download or Store URL
                  </label>
                  <input
                    id="app-install-url"
                    type="text"
                    value={installUrl}
                    onChange={(e) => {
                      setInstallUrl(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="https://example.com/app-release.apk"
                    className="cs-scanner-field w-full rounded-lg border bg-[#070E10] px-3 py-2 text-[12px] text-[#FBFBFB] focus:outline-none"
                  />
                  <p className="text-[10.5px] text-[#8A9496]">
                    Evaluated structurally with zero remote fetching or file downloading.
                  </p>
                </div>
              )}

              {mode === 'permissions' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium text-[#D2DADB]">
                      Select Permissions ({selectedPermissions.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPermissions([
                            'android.permission.INTERNET',
                            'android.permission.READ_SMS',
                            'android.permission.BIND_ACCESSIBILITY_SERVICE',
                            'android.permission.SYSTEM_ALERT_WINDOW',
                          ]);
                          setInstallationSource('messaging-app');
                          setValidationError(null);
                        }}
                        className="rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10px] text-[#B8C1C2] hover:border-[#19C0BA]"
                      >
                        Sample Trojan Combo
                      </button>
                      <Link
                        href="/scan/application/permissions"
                        className="text-[10.5px] text-[#37E5DB] hover:underline"
                      >
                        Full Explorer →
                      </Link>
                    </div>
                  </div>
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                    {ANDROID_PERMISSION_REGISTRY.map((perm) => {
                      const checked = selectedPermissions.includes(perm.name);
                      const short = perm.name.split('.').pop() ?? perm.name;
                      return (
                        <label
                          key={perm.id}
                          className={cn(
                            'flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]',
                            checked
                              ? 'border-[#19C0BA] bg-[#102426] text-[#FBFBFB]'
                              : 'border-[#172628] bg-[#070E10] text-[#9A9E9F] hover:border-[#243F42]',
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(perm.name)}
                              className="h-3.5 w-3.5 shrink-0 accent-[#19C0BA]"
                            />
                            <span className="truncate">{perm.displayName}</span>
                          </span>
                          <span className="cs-mono-meta shrink-0 text-[9.5px] text-[#7D8587]">
                            {short}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === 'file-hash' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] text-[#7D8587]">Sample Format:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSha256Input(
                          'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
                        );
                        setValidationError(null);
                      }}
                      className="rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10px] text-[#B8C1C2] hover:border-[#19C0BA]"
                    >
                      Valid 64-Hex Example
                    </button>
                  </div>
                  <label
                    htmlFor="app-sha256-input"
                    className="block text-[11.5px] font-medium text-[#D2DADB]"
                  >
                    SHA-256 File Fingerprint (64 Hex Characters)
                  </label>
                  <input
                    id="app-sha256-input"
                    type="text"
                    maxLength={64}
                    value={sha256Input}
                    onChange={(e) => {
                      setSha256Input(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="64-character hexadecimal SHA-256 hash"
                    className="cs-scanner-field cs-mono-meta w-full rounded-lg border bg-[#070E10] px-3 py-2 text-[11.5px] text-[#37E5DB] focus:outline-none"
                  />
                  <p className="text-[10.5px] text-[#8A9496]">
                    Validated locally first. External reputation lookup requires explicit consent
                    after validation.
                  </p>
                </div>
              )}

              {mode === 'install-message' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] text-[#7D8587]">Synthetic Sample:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInstallMessage(
                          'Urgent: Download rbi-kyc-update.apk, disable Google Play Protect, and grant BIND_ACCESSIBILITY_SERVICE and READ_SMS or install AnyDesk to verify your bank account.',
                        );
                        setInstallationSource('messaging-app');
                        setValidationError(null);
                      }}
                      className="rounded border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10px] text-[#B8C1C2] hover:border-[#19C0BA]"
                    >
                      Sideload + Play Protect Bypass
                    </button>
                  </div>
                  <label
                    htmlFor="app-install-message"
                    className="block text-[11.5px] font-medium text-[#D2DADB]"
                  >
                    Suspicious Installation Prompt or Message
                  </label>
                  <textarea
                    id="app-install-message"
                    rows={4}
                    maxLength={SCANNER_MAX_LENGTH}
                    value={installMessage}
                    onChange={(e) => {
                      setInstallMessage(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Paste WhatsApp, SMS, or support instructions asking you to install an app..."
                    className="cs-scanner-field w-full rounded-lg border bg-[#070E10] p-2.5 text-[12px] text-[#FBFBFB] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <InstallationSourcePanel
              sourceId={installationSource}
              onSourceChange={setInstallationSource}
              claimedOrganization={claimedOrganization}
              onClaimedOrganizationChange={setClaimedOrganization}
              claimedPurpose={claimedPurpose}
              onClaimedPurposeChange={setClaimedPurpose}
            />

            {validationError && (
              <ScannerError
                message={validationError}
                onDismiss={() => setValidationError(null)}
              />
            )}

            {mode !== 'apk-file' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void runAnalysis()}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#19C0BA] px-4 py-2 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Run Application Assessment</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#1C292B] bg-[#0B1113] px-3 py-2 text-[12px] font-medium text-[#9A9E9F] hover:text-[#FBFBFB]"
                >
                  Clear
                </button>
              </div>
            )}
          </section>
        </aside>

        {/* Center + Right Inspection Workspace */}
        <main className="lg:col-span-8 xl:col-span-8">
          {isInspectingApk ? (
            <section className="cs-card flex min-h-72 flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#37E5DB]" aria-hidden="true" />
              <h2 className="mt-3 text-[15px] font-medium text-[#FBFBFB]">
                Inspecting APK locally inside Web Worker…
              </h2>
              <p className="mt-1 text-[12px] text-[#9A9E9F]">
                Validating archive boundaries, parsing AndroidManifest.xml, and computing SHA-256
                without transmitting the file.
              </p>
            </section>
          ) : report ? (
            <ApplicationReport
              report={report}
              isCheckingReputation={rep.isChecking}
              reputationDeclined={rep.declined}
              onCheckReputation={(consent) => void checkReputationWithConsent(consent)}
              onSkipReputation={skipReputationCheck}
              onReset={handleClearAll}
            />
          ) : (
            <section className="cs-card space-y-4 p-6">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#E6EBEB]">
                <ShieldCheck className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
                <span>Five Defensive Assessment Modes</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    title: '1. Local APK Inspection',
                    body: 'Reads ZIP headers, AndroidManifest.xml (binary XML), declared permissions, components, signing certificate metadata, and SHA-256 strictly in your browser.',
                  },
                  {
                    title: '2. Installation Link Check',
                    body: 'Evaluates APK download URLs for lookalike brands, IP hosts, Punycode homographs, and third-party mirrors without ever fetching or downloading the file.',
                  },
                  {
                    title: '3. Permission Intelligence',
                    body: 'Classifies normal, runtime, and special capabilities alongside contextual combinations and legitimate uses.',
                  },
                  {
                    title: '4. Optional Hash Reputation',
                    body: 'Checks validated 64-character SHA-256 digests against VirusTotal only after explicit user consent—never uploading APK binaries.',
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="rounded-lg border border-[#172628] bg-[#070E10] p-3.5"
                  >
                    <h3 className="text-[12.5px] font-medium text-[#FBFBFB]">{card.title}</h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#9A9E9F]">{card.body}</p>
                  </div>
                ))}
              </div>
              <p className="border-t border-[#142325] pt-3 text-[11px] text-[#7D8587]">
                Need to inspect individual Android permissions or compare two APK builds? Open the{' '}
                <Link href="/scan/application/permissions" className="text-[#37E5DB] hover:underline">
                  Permission Explorer
                </Link>{' '}
                or{' '}
                <Link href="/scan/application/compare" className="text-[#37E5DB] hover:underline">
                  Application Metadata Comparator
                </Link>
                .
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
