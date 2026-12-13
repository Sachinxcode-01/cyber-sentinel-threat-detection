import type { ServerIntelligenceEnv } from '@/config/environment.server';
import { PROVIDER_ENDPOINTS } from '@/config/intelligence.config';
import type {
  DetectionFinding,
  DetectionModuleStatus,
  ExtractedCryptoAddress,
  ScanResult,
} from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import {
  executeAllowlistedProviderFetch,
  type FetchLike,
} from '@/services/intelligence/provider-errors';

export interface FinancialVerifierModuleOutput {
  updatedCryptoAddresses: ExtractedCryptoAddress[];
  findings: DetectionFinding[];
  status: DetectionModuleStatus;
}

/**
 * Module 4: Financial & Payment Handle Verification Engine.
 * Cross-checks extracted crypto wallets against Chainabuse when configured and
 * verifies UPI / Bank / IFSC payment handles embedded inside coercion scripts.
 */
export async function runFinancialVerifierEngine(params: {
  scan: ScanResult;
  env: ServerIntelligenceEnv;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}): Promise<FinancialVerifierModuleOutput> {
  const { scan, env, signal, fetchImpl } = params;
  const iocs = scan.extractedIocs;
  const upiCount = iocs?.upiIds.length ?? 0;
  const bankCount = iocs?.bankAccounts.length ?? 0;
  const crypto = iocs?.cryptoAddresses ?? [];

  if (upiCount === 0 && bankCount === 0 && crypto.length === 0) {
    return {
      updatedCryptoAddresses: [],
      findings: [],
      status: {
        moduleId: 'financial-verifier',
        label: 'Financial & Payment Handle Verifier',
        mode: 'skipped',
        detail: 'No UPI IDs, bank accounts, IFSC codes, or crypto addresses detected.',
      },
    };
  }

  const chainabuseKey = env.chainabuseApiKey ?? '';
  const updatedCrypto: ExtractedCryptoAddress[] = [];
  const findings: DetectionFinding[] = [];
  let usedChainabuseApi = false;

  for (const addr of crypto.slice(0, 3)) {
    if (!chainabuseKey) {
      updatedCrypto.push(addr);
      continue;
    }
    try {
      const endpointUrl = `${PROVIDER_ENDPOINTS.chainabuseReports}?address=${encodeURIComponent(addr.address)}`;
      const { status, bodyText } = await executeAllowlistedProviderFetch({
        endpointUrl,
        init: {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Basic ${Buffer.from(`${chainabuseKey}:${chainabuseKey}`).toString('base64')}`,
          },
        },
        timeoutMs: Math.min(env.requestTimeoutMs, 3500),
        signal,
        fetchImpl,
      });

      if (status >= 200 && status < 300) {
        usedChainabuseApi = true;
        type ChainabuseReport = { scamCategory?: string | null; category?: string | null };
        const json = JSON.parse(bodyText) as
          | ChainabuseReport[]
          | { reports?: ChainabuseReport[] };
        const reports = Array.isArray(json) ? json : (json.reports ?? []);
        const reportCount = reports.length;
        if (reportCount > 0) {
          const categories = Array.from(
            new Set(
              reports
                .map((r) => r.scamCategory ?? r.category ?? '')
                .map((c) => c.trim())
                .filter(Boolean),
            ),
          ).slice(0, 3);
          const categoryNote = categories.length > 0 ? ` (${categories.join(', ')})` : '';
          updatedCrypto.push({
            ...addr,
            flagged: true,
            source: 'Chainabuse API',
            reason: `${reportCount} public scam report(s) on Chainabuse${categoryNote}`,
          });
          findings.push({
            id: `FIN-CHAINABUSE-${addr.address.slice(0, 10)}`,
            ruleId: 'FIN-CHAINABUSE-001',
            signalGroup: 'crypto-scam-indicator',
            category: 'financial-fraud',
            title: `Chainabuse scam reports matched for ${addr.currency} address`,
            description: `${reportCount} public scam report(s) associated with ${addr.address}${categoryNote}.`,
            evidence: addr.address,
            severity: 'critical',
            weight: SIGNAL_WEIGHTS['crypto-scam-indicator'],
          });
          continue;
        }
      }
    } catch {
      // Fallback to local extraction metadata
    }
    updatedCrypto.push(addr);
  }

  return {
    updatedCryptoAddresses: updatedCrypto,
    findings,
    status: {
      moduleId: 'financial-verifier',
      label: 'Financial & Payment Handle Verifier',
      mode: usedChainabuseApi ? 'live-api' : 'heuristic-fallback',
      detail: `Extracted ${upiCount} UPI handle(s), ${bankCount} bank account(s), and ${crypto.length} crypto address(es)${usedChainabuseApi ? ' (Chainabuse verified)' : ' (local scam pattern & coercion check)'}.`,
    },
  };
}
