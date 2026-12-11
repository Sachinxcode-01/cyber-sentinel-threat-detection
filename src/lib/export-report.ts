import type { ApplicationSecurityReport } from '@/core/application/types';
import type { ScanResult } from '@/core/detection/types';
import type { HistoryScanRecord } from '@/core/history/types';

function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports a sanitized JSON Threat Intelligence Report for any completed scan.
 */
export function downloadJsonReport(scan: ScanResult): void {
  const payload = {
    reportType: 'CyberSentinel Threat Intelligence Report',
    exportedAt: new Date().toISOString(),
    scanId: scan.scanId,
    inputType: scan.inputType,
    riskScore: scan.riskScore,
    riskLevel: scan.riskLevel,
    categories: scan.categories,
    vectorScores: scan.vectorScores ?? null,
    explanations: scan.explanations ?? [],
    extractedIocs: scan.extractedIocs ?? {
      urls: scan.extractedUrls,
    },
    findings: scan.findings.map((f) => ({
      ruleId: f.ruleId,
      category: f.category,
      severity: f.severity,
      title: f.title,
      description: f.description,
      evidence: f.evidence,
    })),
    recommendations: scan.recommendations,
    moduleStatuses: scan.moduleStatuses ?? [],
    analyzedAt: scan.analyzedAt,
    engineVersion: scan.engineVersion,
    limitations: scan.limitations,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerBlobDownload(blob, `cybersentinel-report-${scan.scanId}.json`);
}

function toAsciiPdfSafe(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(text: string, maxChars = 84): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w.length > maxChars ? w.slice(0, maxChars - 3) + '...' : w;
    } else {
      current = current ? `${current} ${w}` : w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Generates a self-contained PDF 1.4 Threat Intelligence Report in pure TypeScript
 * with zero external dependencies and triggers browser download.
 */
export function buildThreatReportPdfBytes(scan: ScanResult): Uint8Array {
  const lines: string[] = [
    'CYBERSENTINEL THREAT INTELLIGENCE REPORT',
    `Scan ID: ${scan.scanId}   |   Analyzed: ${scan.analyzedAt}`,
    `Input Type: ${scan.inputType.toUpperCase()}   |   Risk Score: ${scan.riskScore}/100 (${scan.riskLevel.toUpperCase()})`,
    `Categories: ${scan.categories.join(', ')}`,
    '--------------------------------------------------------------------------------',
  ];

  if (scan.vectorScores) {
    lines.push('THREAT VECTOR CONFIDENCE SCORES (0-100%):');
    lines.push(
      `  Phishing: ${scan.vectorScores.phishing}%  |  URL Deception: ${scan.vectorScores.urlDeception}%  |  Authority Coercion: ${scan.vectorScores.authorityCoercion}%`,
    );
    lines.push(
      `  Malicious App: ${scan.vectorScores.maliciousApp}%  |  Social Engineering: ${scan.vectorScores.socialEngineering}%`,
    );
    lines.push('');
  }

  if (scan.explanations && scan.explanations.length > 0) {
    lines.push('WHY FLAGGED (PLAIN-ENGLISH ASSESSMENT):');
    for (const exp of scan.explanations.slice(0, 8)) {
      for (const wrapped of wrapLines(`- ${exp}`, 82)) {
        lines.push(`  ${wrapped}`);
      }
    }
    lines.push('');
  }

  const iocs = scan.extractedIocs;
  if (iocs) {
    lines.push('EXTRACTED INDICATORS OF COMPROMISE (IoCs):');
    if (iocs.urls.length > 0) lines.push(`  URLs (defanged): ${iocs.urls.slice(0, 4).join(', ')}`);
    if (iocs.domains.length > 0) {
      const domStr = iocs.domains
        .slice(0, 4)
        .map((d) => (d.ageDays !== null ? `${d.domain} (${d.ageDays}d)` : d.domain))
        .join(', ');
      lines.push(`  Domains: ${domStr}`);
    }
    if (iocs.upiIds.length > 0) lines.push(`  UPI IDs: ${iocs.upiIds.join(', ')}`);
    if (iocs.bankAccounts.length > 0) lines.push(`  Bank Accounts: ${iocs.bankAccounts.join(', ')}`);
    if (iocs.ifscCodes.length > 0) lines.push(`  IFSC Codes: ${iocs.ifscCodes.join(', ')}`);
    if (iocs.cryptoAddresses.length > 0) {
      lines.push(
        `  Crypto Wallets: ${iocs.cryptoAddresses.map((c) => `${c.currency}:${c.address}`).join(', ')}`,
      );
    }
    if (iocs.claimedAgencies.length > 0) {
      lines.push(`  Claimed Agencies: ${iocs.claimedAgencies.join(', ')}`);
    }
    if (iocs.badgeOrCaseNumbers.length > 0) {
      lines.push(`  Case / Badge Refs: ${iocs.badgeOrCaseNumbers.join(', ')}`);
    }
    if (iocs.phoneNumbers.length > 0) {
      lines.push(`  Masked Phone Handles: ${iocs.phoneNumbers.join(', ')}`);
    }
    if (iocs.apkPermissions.length > 0) {
      lines.push(`  APK Permissions: ${iocs.apkPermissions.join(', ')}`);
    }
    if (iocs.c2Webhooks.length > 0) {
      lines.push(`  C2 Webhooks: ${iocs.c2Webhooks.join(', ')}`);
    }
    if (iocs.suspiciousIps.length > 0) {
      lines.push(`  Direct IP Endpoints: ${iocs.suspiciousIps.join(', ')}`);
    }
    lines.push('');
  }

  if (scan.recommendations.length > 0) {
    lines.push('RECOMMENDED MITIGATIONS:');
    for (const rec of scan.recommendations.slice(0, 5)) {
      for (const wrapped of wrapLines(`[${rec.priority.toUpperCase()}] ${rec.title}: ${rec.description}`, 82)) {
        lines.push(`  ${wrapped}`);
      }
    }
  }

  const maxVisibleLines = 52;
  const visible = lines.slice(0, maxVisibleLines);

  const streamOps: string[] = ['BT', '/F1 10 Tf', '42 756 Td', '13 TL'];
  visible.forEach((line, idx) => {
    const safe = toAsciiPdfSafe(line);
    if (idx === 0) {
      streamOps.push(`(${safe}) Tj`);
    } else {
      streamOps.push(`T* (${safe}) Tj`);
    }
  });
  streamOps.push('ET');
  const contentStream = streamOps.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i] ?? 0).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export function downloadPdfReport(scan: ScanResult): void {
  const bytes = buildThreatReportPdfBytes(scan);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  triggerBlobDownload(blob, `cybersentinel-report-${scan.scanId}.pdf`);
}

export const APPLICATION_REPORT_NOTICE =
  'Static application security assessment. This report does not establish that an application is malware-free.';

export function buildSanitizedApplicationReportPayload(
  report: ApplicationSecurityReport,
  options: { includeSha256?: boolean } = {},
) {
  return {
    reportType: 'CyberSentinel Application Security Assessment',
    notice: APPLICATION_REPORT_NOTICE,
    exportedAt: new Date().toISOString(),
    scanId: report.scanId,
    analysisMode: report.mode,
    installationSource: report.installationSource,
    riskScore: report.riskScore,
    riskLevel: report.riskLevel,
    engineVersion: report.engineVersion,
    rulesVersion: report.rulesVersion,
    analyzedAt: report.analyzedAt,
    metadataSummary: report.apkMetadata
      ? {
          packageName: report.apkMetadata.packageName,
          appLabel: report.apkMetadata.appLabel,
          versionName: report.apkMetadata.versionName,
          versionCode: report.apkMetadata.versionCode,
          minSdkVersion: report.apkMetadata.minSdkVersion,
          targetSdkVersion: report.apkMetadata.targetSdkVersion,
          fileSizeBytes: report.apkMetadata.fileSizeBytes,
          sha256: options.includeSha256 ? report.apkMetadata.sha256 : '[EXCLUDED_BY_DEFAULT]',
          certificateStatus: report.apkMetadata.certificates.statusLabel,
          certificateCount: report.apkMetadata.certificates.certificateCount,
          extractionStatus: report.apkMetadata.extractionStatus,
        }
      : null,
    permissionFindings: report.permissionAnalysis
      ? {
          totalRequested: report.permissionAnalysis.requestedPermissions.length,
          specialCapabilityCount: report.permissionAnalysis.specialCapabilityCount,
          runtimeSensitiveCount: report.permissionAnalysis.runtimeSensitiveCount,
          combinations: report.permissionAnalysis.combinations.map((c) => ({
            id: c.id,
            title: c.title,
            severity: c.severity,
            matchedPermissions: c.matchedPermissions,
          })),
        }
      : null,
    reputationStatus: report.reputation
      ? {
          providerId: report.reputation.providerId,
          status: report.reputation.status,
          maliciousCount: report.reputation.maliciousCount ?? null,
          suspiciousCount: report.reputation.suspiciousCount ?? null,
          harmlessCount: report.reputation.harmlessCount ?? null,
          undetectedCount: report.reputation.undetectedCount ?? null,
          analysisDate: report.reputation.analysisDate ?? null,
        }
      : { status: 'not-checked' },
    findings: report.findings.map((f) => ({
      ruleId: f.ruleId,
      severity: f.severity,
      title: f.title,
      description: f.description,
    })),
    recommendations: report.recommendations.map((r) => ({
      priority: r.priority,
      title: r.title,
      description: r.description,
    })),
    limitations: report.limitations,
  };
}

export function downloadApplicationJsonReport(
  report: ApplicationSecurityReport,
  options: { includeSha256?: boolean } = {},
): void {
  const payload = buildSanitizedApplicationReportPayload(report, options);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerBlobDownload(blob, `cybersentinel-app-report-${report.scanId}.json`);
}

/**
 * Phase 08 sanitized visual-security export (§31).
 *
 * Default contents exclude raw screenshots, unredacted OCR text, and complete
 * private QR payloads. URLs are defanged (non-executable) and evidence strings
 * are truncated. Image inclusion is never implied by this helper.
 */
export function buildSanitizedVisualReportPayload(
  scan: ScanResult,
  options: {
    mode: 'Screenshot OCR' | 'QR Image' | 'Live Camera QR' | 'Multi-Image' | 'Payment QR';
    imageCount?: number;
    qrPayloadType?: string;
    qrPayeeSummary?: string;
    limitations?: string[];
    exportedAt?: string;
  },
) {
  const defang = (u: string) =>
    u.replace(/^https:\/\//i, 'hxxps://').replace(/^http:\/\//i, 'hxxp://');
  return {
    reportType: 'CyberSentinel Visual Security Assessment',
    notice:
      'Sanitized export: raw images, unredacted OCR text, and complete QR payloads are excluded by default.',
    exportedAt: options.exportedAt ?? new Date().toISOString(),
    scanId: scan.scanId,
    analysisMode: options.mode,
    imageCount: options.imageCount ?? 1,
    qrPayloadType: options.qrPayloadType ?? null,
    qrPayeeSummary: options.qrPayeeSummary ?? null,
    riskScore: scan.riskScore,
    riskLevel: scan.riskLevel,
    categories: scan.categories,
    vectorScores: scan.vectorScores ?? null,
    explanations: scan.explanations ?? [],
    extractedUrlsDefanged: (scan.extractedUrls ?? []).slice(0, 10).map(defang),
    findings: scan.findings.slice(0, 20).map((f) => ({
      ruleId: f.ruleId,
      category: f.category,
      severity: f.severity,
      title: f.title,
      signalGroup: f.signalGroup,
    })),
    recommendations: scan.recommendations.map((r) => ({
      priority: r.priority,
      title: r.title,
      description: r.description,
    })),
    analyzedAt: scan.analyzedAt,
    engineVersion: scan.engineVersion,
    rulesVersion: scan.rulesVersion,
    durationMs: scan.durationMs,
    limitations: options.limitations ?? scan.limitations,
  };
}

export function downloadVisualJsonReport(
  scan: ScanResult,
  options: Parameters<typeof buildSanitizedVisualReportPayload>[1],
): void {
  const payload = buildSanitizedVisualReportPayload(scan, options);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerBlobDownload(blob, `cybersentinel-visual-report-${scan.scanId}.json`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Phase 09: History CSV export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Escapes a cell value to prevent CSV formula injection.
 * Prefixes dangerous lead characters with a tab so spreadsheet apps cannot
 * execute them as formulas.
 */
function csvEscapeCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Dangerous lead characters in spreadsheet formula injection
  if (/^[=+\-@\t\r|]/.test(str)) {
    return `"\t${str.replace(/"/g, '""')}"`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvRow(values: Array<string | number | null | undefined>): string {
  return values.map(csvEscapeCell).join(',');
}

/**
 * Exports a sanitized CSV of saved assessment records.
 * Excludes raw content, URLs, and sensitive personal identifiers.
 * Prevents spreadsheet formula injection.
 */
export function downloadHistoryCsv(records: HistoryScanRecord[]): void {
  const headers = [
    'ID',
    'Scan ID',
    'Title',
    'Scanner Type',
    'Risk Score',
    'Risk Level',
    'Assessment Status',
    'Findings Count',
    'Threat Categories',
    'Is Bookmarked',
    'Analyzed At',
  ];

  const rows = records.map((r) =>
    buildCsvRow([
      r.id,
      r.scanId,
      r.title ?? '',
      r.scannerType ?? r.inputType,
      r.riskScore,
      r.riskLevel,
      r.assessmentStatus,
      r.findingsCount,
      (r.categories ?? []).join('; '),
      r.isBookmarked ? 'Yes' : 'No',
      r.analyzedAt,
    ]),
  );

  const csv = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const exportedAt = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `cybersentinel-history-${exportedAt}.csv`);
}
