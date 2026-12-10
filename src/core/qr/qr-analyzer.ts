import type {
  DetectionFinding,
  RiskLevel,
  SafetyRecommendation,
  ThreatCategory,
} from '@/core/detection/types';
import { assessScheme } from '@/core/qr/dangerous-scheme-detector';
import { parseContactPayload, parseSimpleActionPayload, parseWifiPayload } from '@/core/qr/payload-parser';
import { classifyPayload, maskSensitiveValue } from '@/core/qr/payload-classifier';
import { parseUpiPayload, UPI_REFUND_SAFETY_NOTE, type ParsedUpiPayload } from '@/core/qr/upi-parser';
import { analyzeUrlStructure } from '@/core/url/structural-analyzer';
import type { FullUrlAnalysisResult } from '@/core/url/types';
import type { QRPayloadType } from '@/core/image/types';

export interface QrSecurityAssessment {
  payloadType: QRPayloadType;
  label: string;
  isActionOriented: boolean;
  /** Findings suitable for the centralized scoring engine. */
  findings: DetectionFinding[];
  limitations: string[];
  upi?: ParsedUpiPayload;
  urlAnalysis?: FullUrlAnalysisResult;
  wifiMasked?: ReturnType<typeof parseWifiPayload>;
  contactMasked?: ReturnType<typeof parseContactPayload>;
  actionMasked?: ReturnType<typeof parseSimpleActionPayload>;
  schemeRisk?: ReturnType<typeof assessScheme>;
  recommendations: SafetyRecommendation[];
}

const QR_RULES_VERSION = '2026.12.0-phase08';

function finding(params: {
  id: string;
  ruleId: string;
  signalGroup: string;
  category: ThreatCategory;
  title: string;
  description: string;
  evidence: string;
  severity: RiskLevel;
  weight: number;
}): DetectionFinding {
  return { ...params, ruleVersion: QR_RULES_VERSION };
}

function recommendation(
  id: string,
  priority: SafetyRecommendation['priority'],
  title: string,
  description: string,
  actionType: SafetyRecommendation['actionType'],
  relatedCategories: ThreatCategory[],
): SafetyRecommendation {
  return { id, priority, title, description, actionType, relatedCategories };
}

/**
 * Defensive QR payload security analysis (§24–§27 integration).
 *
 * - URL payloads flow through the existing Phase 03 structural analyzer;
 *   the destination is never visited, fetched, or prefetched.
 * - UPI payloads are parsed inertly with explicit "unverified" framing.
 * - Dangerous schemes become high-weight findings via the existing
 *   `dangerous-url-scheme` signal group (shared scoring, no parallel engine).
 * - Wi-Fi/contact/email/phone/SMS payloads are privacy-masked; absence of
 *   malice is not asserted as "safe".
 */
export function analyzeQrPayload(rawPayload: string): QrSecurityAssessment {
  const classified = classifyPayload(rawPayload);
  const findings: DetectionFinding[] = [];
  const limitations: string[] = [...classified.limitations];
  const recommendations: SafetyRecommendation[] = [];
  const scheme = assessScheme(rawPayload);

  let upi: ParsedUpiPayload | undefined;
  let urlAnalysis: FullUrlAnalysisResult | undefined;
  let wifiMasked: ReturnType<typeof parseWifiPayload> = null;
  let contactMasked: ReturnType<typeof parseContactPayload> = null;
  let actionMasked: ReturnType<typeof parseSimpleActionPayload> = null;

  if (scheme.isDangerous) {
    findings.push(
      finding({
        id: 'QR-SCHEME-001',
        ruleId: 'QR-001',
        signalGroup: 'dangerous-url-scheme',
        category: 'deceptive-url',
        title: `Dangerous QR scheme (${scheme.scheme}:)`,
        description: `${scheme.reason} The payload remains inert and was not launched.`,
        evidence: 'QR payload scheme flagged (inert)',
        severity: scheme.severity === 'critical' ? 'critical' : 'high',
        weight: scheme.severity === 'critical' ? 30 : 25,
      }),
    );
    recommendations.push(
      recommendation(
        'qr-dangerous-scheme-action',
        'immediate',
        'Do not open or act on this QR destination',
        'This QR code encodes a potentially executable or app-launching instruction. Discard it and warn others who received the same code.',
        'link-safety',
        ['deceptive-url'],
      ),
    );
  }

  switch (classified.type) {
    case 'url': {
      urlAnalysis = analyzeUrlStructure(rawPayload);
      for (const f of urlAnalysis.findings) {
        findings.push({ ...f, id: `QR-${f.id}` });
      }
      limitations.push(
        'A successful decode does not establish that the encoded website is safe; analysis is structural only and the destination was never visited.',
      );
      if (urlAnalysis.findings.length > 0) {
        recommendations.push(
          recommendation(
            'qr-url-verify-independently',
            'high',
            'Verify the destination independently',
            'Type the expected official address manually instead of trusting this QR code. The highlighted registrable domain must match the official domain exactly.',
            'verify-channel',
            ['deceptive-url', 'phishing'],
          ),
        );
      }
      break;
    }
    case 'upi-payment': {
      upi = parseUpiPayload(rawPayload);
      limitations.push(...upi.info.limitations);
      if (!upi.isWellFormed) {
        findings.push(
          finding({
            id: 'QR-UPI-MALFORMED-001',
            ruleId: 'QR-UPI-MALFORMED',
            signalGroup: 'suspicious-url-structure',
            category: 'financial-fraud',
            title: 'Malformed or incomplete UPI payment payload',
            description: upi.warnings.join(' '),
            evidence: 'UPI payload structure (inert)',
            severity: 'suspicious',
            weight: 10,
          }),
        );
      }
      const noteLower = (upi.info.transactionNote ?? '').toLowerCase();
      const refundClaim = /refund|cashback|reward|won|prize|receive.*money|credit/.test(noteLower);
      if (refundClaim) {
        findings.push(
          finding({
            id: 'QR-UPI-REFUND-001',
            ruleId: 'QR-UPI-REFUND',
            signalGroup: 'unsolicited-lure',
            category: 'financial-fraud',
            title: 'Payment QR paired with refund/reward claim',
            description:
              'The payload note suggests money will be received via payment. Receiving money never requires scanning a payment QR or entering a UPI PIN — this pairing is a classic refund-scam pattern.',
            evidence: 'Transaction note suggests refund/receipt lure',
            severity: 'high',
            weight: 15,
          }),
        );
      }
      recommendations.push(
        recommendation(
          'qr-upi-verify-payee',
          'immediate',
          'Confirm payee and amount before any payment',
          UPI_REFUND_SAFETY_NOTE,
          'payment-safety',
          ['financial-fraud'],
        ),
      );
      break;
    }
    case 'wifi': {
      wifiMasked = parseWifiPayload(rawPayload);
      limitations.push(
        ...(wifiMasked?.limitations ?? ['Wi-Fi credentials are masked and never saved or transmitted.']),
      );
      recommendations.push(
        recommendation(
          'qr-wifi-manual-connect',
          'recommended',
          'Connect manually and verify the network owner',
          'Join Wi-Fi networks only when you know and trust the owner. A QR code alone does not prove a network is legitimate; avoid entering banking credentials on unfamiliar networks.',
          'link-safety',
          ['unknown'],
        ),
      );
      break;
    }
    case 'contact': {
      contactMasked = parseContactPayload(rawPayload);
      limitations.push(
        ...(contactMasked?.limitations ?? ['Contact details are shown minimally and never imported automatically.']),
      );
      break;
    }
    case 'email':
    case 'telephone':
    case 'sms': {
      actionMasked = parseSimpleActionPayload(rawPayload, classified.type);
      limitations.push(...(actionMasked?.limitations ?? []));
      break;
    }
    case 'application-deep-link': {
      findings.push(
        finding({
          id: 'QR-DEEPLINK-001',
          ruleId: 'QR-DEEPLINK',
          signalGroup: 'dangerous-url-scheme',
          category: 'social-engineering',
          title: 'Application deep-link instruction in QR',
          description:
            'This QR attempts to launch an application or custom scheme. CyberSentinel keeps it inert; only follow deep links from sources you fully trust.',
          evidence: 'Deep-link scheme flagged (inert)',
          severity: 'suspicious',
          weight: 12,
        }),
      );
      break;
    }
    default:
      break;
  }

  return {
    payloadType: classified.type,
    label: classified.label,
    isActionOriented: classified.isActionOriented,
    findings,
    limitations: Array.from(new Set(limitations)),
    upi,
    urlAnalysis,
    wifiMasked,
    contactMasked,
    actionMasked,
    schemeRisk: scheme,
    recommendations,
  };
}

export { maskSensitiveValue };
