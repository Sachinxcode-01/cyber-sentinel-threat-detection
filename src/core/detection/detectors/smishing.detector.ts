import { MESSAGING_RULES } from '@/core/detection/rules/messaging.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

const MOBILE_SENDER_ID_RE = /^(?:\+?\d{7,15})$/;

export function runSmishingDetector(ctx: DetectorContext): DetectionFinding[] {
  const findings = evaluateTextRules(MESSAGING_RULES, ctx);

  // If user supplied an SMS sender ID that is a raw personal phone number while message claims institutional authority/bank
  const senderId = ctx.senderContext?.smsSenderId?.trim() ?? '';
  if (
    senderId &&
    MOBILE_SENDER_ID_RE.test(senderId.replace(/[\s-]/g, '')) &&
    /\b(?:bank|sbi|hdfc|icici|kyc|electricity|fastag|trai|income\s+tax|customs|india\s+post)\b/i.test(
      ctx.normalized,
    ) &&
    !ctx.hasProtectiveGuidance &&
    !ctx.hasEducationalContext
  ) {
    findings.push({
      id: 'SMS-SENDER-001',
      ruleId: 'SMS-SENDER-001',
      ruleVersion: '2026.12.0-phase04',
      signalGroup: 'sender-impersonation',
      category: 'phishing',
      communicationCategory: 'banking-phishing',
      title: 'Institutional alert sent from personal mobile number',
      description:
        'Message references a bank, utility, or government service while originating from a standard numeric mobile number rather than a registered institutional header. Note: an alphanumeric SMS header also does not independently guarantee legitimacy.',
      evidence: `Sender ID: ******${senderId.replace(/\D/g, '').slice(-4) || senderId.slice(0, 6)}`,
      severity: 'high',
      weight: SIGNAL_WEIGHTS['sender-impersonation'],
    });
  }

  return findings;
}
