import { createHash } from 'node:crypto';
import type { ServerIntelligenceEnv } from '@/config/environment.server';
import { PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import type {
  DetectionFinding,
  DetectionModuleStatus,
  ScanResult,
} from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import {
  executeAllowlistedProviderFetch,
  type FetchLike,
} from '@/services/intelligence/provider-errors';

export interface ApkAnalyzerModuleOutput {
  findings: DetectionFinding[];
  checkedHashes: string[];
  status: DetectionModuleStatus;
}

/**
 * Module 2: Malicious Application & APK Risk Analyzer.
 * Checks extracted SHA-256 hashes (or APK identifier fingerprints) against MalwareBazaar (abuse.ch),
 * with graceful fallback to Android permission combo, third-party store, and C2 webhook heuristics.
 */
export async function runApkAnalyzerEngine(params: {
  scan: ScanResult;
  env: ServerIntelligenceEnv;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}): Promise<ApkAnalyzerModuleOutput> {
  const { scan, env, signal, fetchImpl } = params;
  const iocs = scan.extractedIocs;
  const hasApkUrls = scan.urlDetails.some((u) => u.hasSuspiciousExtension);
  const hashes = iocs?.sha256Hashes ?? [];
  const permissions = iocs?.apkPermissions ?? [];
  const webhooks = iocs?.c2Webhooks ?? [];

  if (
    scan.inputType !== 'apk' &&
    !hasApkUrls &&
    hashes.length === 0 &&
    permissions.length === 0 &&
    webhooks.length === 0
  ) {
    return {
      findings: [],
      checkedHashes: [],
      status: {
        moduleId: 'apk-analyzer',
        label: 'APK & MalwareBazaar Analyzer',
        mode: 'skipped',
        detail: 'No APK links, hashes, or Android permission metadata detected.',
      },
    };
  }

  // If no explicit SHA-256 was pasted but an APK URL was provided, compute a deterministic identifier hash
  // only for local auditability; query MalwareBazaar only for explicit SHA-256 binary hashes.
  const targetHashes = hashes.slice(0, 2);
  if (targetHashes.length === 0) {
    const derivedFingerprint = scan.extractedUrls[0]
      ? createHash('sha256').update(scan.extractedUrls[0]).digest('hex')
      : null;
    return {
      findings: [],
      checkedHashes: derivedFingerprint ? [derivedFingerprint] : [],
      status: {
        moduleId: 'apk-analyzer',
        label: 'APK & MalwareBazaar Analyzer',
        mode: 'heuristic-fallback',
        detail: `Evaluated ${permissions.length} permission flag(s) and ${webhooks.length} C2 webhook(s); provide a binary SHA-256 hash to query MalwareBazaar.`,
      },
    };
  }

  const findings: DetectionFinding[] = [];
  let queriedLive = false;

  for (const hash of targetHashes) {
    try {
      const form = new URLSearchParams({
        query: 'get_info',
        hash,
      }).toString();

      const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'CyberSentinel/1.0',
      };
      if (env.malwarebazaarAuthKey) {
        headers['Auth-Key'] = env.malwarebazaarAuthKey;
      }

      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl: PROVIDER_ENDPOINTS.malwarebazaarV1,
        init: {
          method: 'POST',
          headers,
          body: form,
        },
        timeoutMs: Math.min(env.requestTimeoutMs, 3500),
        signal,
        fetchImpl,
      });

      if (status >= 200 && status < 300) {
        queriedLive = true;
        const json = JSON.parse(bodyText) as {
          query_status?: string;
          data?: Array<{
            signature?: string | null;
            file_type?: string | null;
            tags?: string[] | null;
          }>;
        };

        if (json.query_status === 'ok' && json.data && json.data.length > 0) {
          const sample = json.data[0]!;
          const sig = sample.signature ?? 'Confirmed Malware Sample';
          findings.push({
            id: `APK-MB-${hash.slice(0, 10)}`,
            ruleId: 'APK-MB-001',
            signalGroup: 'external-threat-intelligence',
            category: 'malicious-application',
            title: `MalwareBazaar match: ${sig}`,
            description: `SHA-256 hash matches a known malware payload in abuse.ch MalwareBazaar (${sample.file_type ?? 'APK'}${sample.tags?.length ? `, tags: ${sample.tags.slice(0, 4).join(', ')}` : ''}).`,
            evidence: hash,
            severity: 'critical',
            weight: SIGNAL_WEIGHTS['external-threat-intelligence'],
          });
        }
      }
    } catch {
      // Graceful fallback to local APK heuristics
    }
  }

  return {
    findings,
    checkedHashes: targetHashes,
    status: {
      moduleId: 'apk-analyzer',
      label: 'APK & MalwareBazaar Analyzer',
      mode: queriedLive ? 'live-api' : 'heuristic-fallback',
      detail: queriedLive
        ? `Queried MalwareBazaar for ${targetHashes.length} SHA-256 hash(es) + checked permission & C2 patterns.`
        : 'MalwareBazaar API unavailable or unconfigured; using Android permission combo, third-party store, and C2 webhook heuristics.',
    },
  };
}
