'use client';

import { useCallback, useState } from 'react';
import {
  evaluateApplicationSecurity,
  toSessionScanResult,
} from '@/core/application/assessment-engine';
import type {
  ApplicationAnalysisMode,
  ApplicationSecurityReport,
  FileReputationResult,
  InstallationSourceId,
} from '@/core/application/types';
import { isValidSha256 } from '@/core/crypto/file-hash';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { useApkInspection } from '@/features/application-security/hooks/use-apk-inspection';
import { useFileReputation } from '@/features/application-security/hooks/use-file-reputation';
import { useSessionScanStore } from '@/stores/session-scan.store';

export function useApplicationScan(initialMode: ApplicationAnalysisMode = 'apk-file', initialPerms: string[] = []) {
  const addScanResult = useSessionScanStore((s) => s.addScanResult);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);

  const [mode, setMode] = useState<ApplicationAnalysisMode>(initialMode);
  const [installationSource, setInstallationSource] = useState<InstallationSourceId>('unknown');
  const [claimedOrganization, setClaimedOrganization] = useState('');
  const [claimedPurpose, setClaimedPurpose] = useState('');
  const [installUrl, setInstallUrl] = useState('');
  const [installMessage, setInstallMessage] = useState('');
  const [sha256Input, setSha256Input] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(initialPerms);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [report, setReport] = useState<ApplicationSecurityReport | null>(null);

  const apk = useApkInspection();
  const rep = useFileReputation();

  const togglePermission = useCallback((permName: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permName) ? prev.filter((p) => p !== permName) : [...prev, permName],
    );
    setValidationError(null);
  }, []);

  const rebuildReportWithReputation = useCallback(
    (
      baseReport: ApplicationSecurityReport,
      fileRep: FileReputationResult | null,
      declined: boolean,
    ) => {
      const updated = evaluateApplicationSecurity({
        mode: baseReport.mode,
        installationSource: baseReport.installationSource,
        claimedOrganization: baseReport.claimedOrganization,
        claimedPurpose: baseReport.claimedPurpose,
        apkMetadata: baseReport.apkMetadata,
        selectedPermissions:
          baseReport.permissionAnalysis?.requestedPermissions.map((p) => p.rawName) ??
          selectedPermissions,
        installUrl: mode === 'install-url' ? installUrl : undefined,
        installMessage: mode === 'install-message' ? installMessage : undefined,
        sha256: baseReport.submittedSha256,
        fileReputation: fileRep,
        reputationDeclined: declined,
        durationMs: baseReport.durationMs,
      });
      setReport(updated);
      addScanResult(toSessionScanResult(updated));
      return updated;
    },
    [addScanResult, installMessage, installUrl, mode, selectedPermissions],
  );

  const runAnalysis = useCallback(async () => {
    setValidationError(null);
    rep.resetReputation();
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();

    if (mode === 'apk-file') {
      if (!apk.selectedFile) {
        setValidationError('Select an Android .apk file to inspect locally.');
        return;
      }
      const outcome = await apk.inspectSelectedFile();
      if (!outcome || !outcome.ok) {
        return;
      }
      const durationMs = Math.max(
        1,
        Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 100) / 100,
      );
      const nextReport = evaluateApplicationSecurity({
        mode: 'apk-file',
        installationSource,
        claimedOrganization: claimedOrganization.trim() || undefined,
        claimedPurpose: claimedPurpose.trim() || undefined,
        apkMetadata: outcome.metadata,
        durationMs,
      });
      setReport(nextReport);
      addScanResult(toSessionScanResult(nextReport));
      return;
    }

    if (mode === 'install-url') {
      const trimmed = installUrl.trim();
      if (trimmed.length < 4 || /\s/.test(trimmed)) {
        setValidationError('Enter a valid installation URL without spaces.');
        return;
      }
      if (trimmed.length > SCANNER_MAX_LENGTH) {
        setValidationError('Installation URL exceeds maximum length.');
        return;
      }
      const nextReport = evaluateApplicationSecurity({
        mode: 'install-url',
        installationSource,
        claimedOrganization: claimedOrganization.trim() || undefined,
        claimedPurpose: claimedPurpose.trim() || undefined,
        installUrl: trimmed,
        durationMs: 2,
      });
      setReport(nextReport);
      addScanResult(toSessionScanResult(nextReport));
      return;
    }

    if (mode === 'permissions') {
      if (selectedPermissions.length === 0) {
        setValidationError('Select at least one Android permission to assess.');
        return;
      }
      const nextReport = evaluateApplicationSecurity({
        mode: 'permissions',
        installationSource,
        claimedOrganization: claimedOrganization.trim() || undefined,
        claimedPurpose: claimedPurpose.trim() || undefined,
        selectedPermissions,
        durationMs: 2,
      });
      setReport(nextReport);
      addScanResult(toSessionScanResult(nextReport));
      return;
    }

    if (mode === 'file-hash') {
      const trimmedHash = sha256Input.trim();
      if (!isValidSha256(trimmedHash)) {
        setValidationError('Enter a valid 64-character hexadecimal SHA-256 fingerprint.');
        return;
      }
      const nextReport = evaluateApplicationSecurity({
        mode: 'file-hash',
        installationSource,
        claimedOrganization: claimedOrganization.trim() || undefined,
        claimedPurpose: claimedPurpose.trim() || undefined,
        sha256: trimmedHash,
        durationMs: 1,
      });
      setReport(nextReport);
      addScanResult(toSessionScanResult(nextReport));
      return;
    }

    if (mode === 'install-message') {
      const trimmedMsg = installMessage.trim();
      if (trimmedMsg.length < 4) {
        setValidationError('Paste at least 4 characters of the installation prompt or message.');
        return;
      }
      const nextReport = evaluateApplicationSecurity({
        mode: 'install-message',
        installationSource,
        claimedOrganization: claimedOrganization.trim() || undefined,
        claimedPurpose: claimedPurpose.trim() || undefined,
        installMessage: trimmedMsg,
        durationMs: 2,
      });
      setReport(nextReport);
      addScanResult(toSessionScanResult(nextReport));
    }
  }, [
    addScanResult,
    apk,
    claimedOrganization,
    claimedPurpose,
    installMessage,
    installUrl,
    installationSource,
    mode,
    rep,
    selectedPermissions,
    sha256Input,
  ]);

  const checkReputationWithConsent = useCallback(
    async (consent: boolean) => {
      const targetHash = report?.submittedSha256 ?? (isValidSha256(sha256Input) ? sha256Input : null);
      if (!targetHash || !report) return;
      const result = await rep.lookupHash(targetHash, consent);
      if (result) {
        rebuildReportWithReputation(report, result, false);
      }
    },
    [rebuildReportWithReputation, rep, report, sha256Input],
  );

  const skipReputationCheck = useCallback(() => {
    const targetHash = report?.submittedSha256 ?? null;
    rep.skipReputation(targetHash);
    if (report) {
      rebuildReportWithReputation(
        report,
        {
          providerId: 'virustotal',
          providerName: 'VirusTotal File Hash Intelligence',
          status: 'not-checked',
          sha256: targetHash ?? '',
          statusDetail: 'External hash reputation check skipped by user.',
          limitations: ['External SHA-256 reputation check was skipped by user.'],
        },
        true,
      );
    }
  }, [rebuildReportWithReputation, rep, report]);

  const handleClearAll = useCallback(() => {
    apk.clearSelection();
    rep.resetReputation();
    setValidationError(null);
    setReport(null);
    setInstallUrl('');
    setInstallMessage('');
    setSha256Input('');
    setSelectedPermissions([]);
    setClaimedOrganization('');
    setClaimedPurpose('');
    setInstallationSource('unknown');
    clearActiveReport();
  }, [apk, clearActiveReport, rep]);

  return {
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
  };
}
