import { getInstallationSourceMeta } from '@/core/application/package-analyzer';
import type { InstallationSourceId } from '@/core/application/types';
import type { DetectionFinding } from '@/core/detection/types';

export interface SourceContextAnalysis {
  sourceId: InstallationSourceId;
  label: string;
  isUntrustedSideload: boolean;
  summary: string;
  findings: DetectionFinding[];
}

/**
 * Evaluates user-reported installation origin context without assuming an official
 * store guarantees safety or that every sideloaded APK is automatically malicious.
 */
export function analyzeInstallationSource(
  sourceId: InstallationSourceId,
  options: { hasSensitivePermissions?: boolean } = {},
): SourceContextAnalysis {
  const meta = getInstallationSourceMeta(sourceId);
  const findings: DetectionFinding[] = [];

  if (meta.isUntrustedSideload) {
    findings.push({
      id: `APP-SOURCE-${sourceId}`,
      ruleId: 'APP-SRC-001',
      signalGroup: 'apk-installation',
      category: 'malicious-application',
      title: `Untrusted installation origin reported: ${meta.label}`,
      description: `${meta.summary}${options.hasSensitivePermissions ? ' Combined with sensitive permission requests, manual sideloading carries elevated risk.' : ''}`,
      evidence: meta.label,
      severity: options.hasSensitivePermissions ? 'high' : 'suspicious',
      weight: meta.contextRiskWeight,
    });
  }

  return {
    sourceId: meta.id,
    label: meta.label,
    isUntrustedSideload: meta.isUntrustedSideload,
    summary: meta.summary,
    findings,
  };
}
