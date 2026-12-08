import type { ContextualModifier } from '@/core/detection/types';

/**
 * Evaluates cross-signal contextual modifiers for communication threats
 * (e.g., sender impersonation + credential ask, BEC + Reply-To divergence,
 * attachment risk + urgency).
 */
export function evaluateCommunicationContextualModifiers(
  groups: Set<string>,
): ContextualModifier[] {
  const modifiers: ContextualModifier[] = [];

  if (
    (groups.has('sender-impersonation') || groups.has('brand-impersonation')) &&
    (groups.has('credential-solicitation') ||
      groups.has('account-threat') ||
      groups.has('deceptive-domain'))
  ) {
    modifiers.push({
      id: 'mod-sender-impersonation-phish',
      label: 'Sender Impersonation Paired with Credential / Link Pressure',
      bonusWeight: 12,
      reason:
        'Pairs mismatched or lookalike sender identity with credential solicitation, account threats, or deceptive links.',
      categories: ['phishing', 'deceptive-url'],
    });
  }

  if (
    (groups.has('payment-redirection') || groups.has('bec-indicator')) &&
    (groups.has('reply-to-mismatch') ||
      groups.has('artificial-urgency') ||
      groups.has('secrecy-pressure'))
  ) {
    modifiers.push({
      id: 'mod-bec-redirection-combo',
      label: 'Payment Redirection & Reply-To / Secrecy Combination',
      bonusWeight: 14,
      reason:
        'Combines urgent payment/invoice redirection instructions with Reply-To divergence, urgency, or secrecy pressure.',
      categories: ['financial-fraud', 'social-engineering'],
    });
  }

  if (
    groups.has('attachment-risk') &&
    (groups.has('artificial-urgency') ||
      groups.has('authority-impersonation') ||
      groups.has('account-threat'))
  ) {
    modifiers.push({
      id: 'mod-attachment-lure-combo',
      label: 'High-Risk Attachment Metadata with Coercive Lure',
      bonusWeight: 12,
      reason:
        'Pairs executable, scriptable, or double-extension attachment metadata with urgent or threatening email text.',
      categories: ['phishing', 'malicious-application'],
    });
  }

  if (
    groups.has('authentication-anomaly') &&
    (groups.has('sender-impersonation') ||
      groups.has('credential-solicitation') ||
      groups.has('deceptive-domain'))
  ) {
    modifiers.push({
      id: 'mod-auth-fail-corroboration',
      label: 'Reported Authentication Failure Corroborated by Content Signals',
      bonusWeight: 10,
      reason:
        'Reported SPF/DKIM/DMARC failure aligns with sender impersonation or phishing content indicators.',
      categories: ['phishing'],
    });
  }

  if (
    (groups.has('reward-manipulation') ||
      groups.has('employment-scam') ||
      groups.has('investment-scam') ||
      groups.has('delivery-scam')) &&
    (groups.has('financial-demand') ||
      groups.has('financial-handle-coercion') ||
      groups.has('artificial-urgency') ||
      groups.has('suspicious-url-structure') ||
      groups.has('deceptive-domain'))
  ) {
    modifiers.push({
      id: 'mod-lure-payment-combo',
      label: 'Unsolicited Lure Paired with Fee Demand or Deceptive Link',
      bonusWeight: 12,
      reason:
        'Pairs an unsolicited job, subsidy, investment, or delivery lure with an advance-fee demand, urgency, or unverified link.',
      categories: ['financial-fraud', 'phishing'],
    });
  }

  return modifiers;
}
