export const SCORING_ENGINE_VERSION = '4.0.0-phase04';
export const RULES_VERSION = '2026.12.0-phase04';

/**
 * Centralized, versioned heuristic & intelligence signal weights (not statistical probabilities).
 * Each signal group is capped so repeated keywords or multiple providers
 * never double-penalize the same underlying indicator.
 */
export const SIGNAL_WEIGHTS = {
  'artificial-urgency': 10,
  'credential-solicitation': 25,
  'financial-demand': 20,
  'unsolicited-lure': 15,
  'account-threat': 15,
  'brand-impersonation': 8,
  'authority-impersonation': 20,
  'arrest-threat': 25,
  'coercive-isolation': 20,
  'secrecy-pressure': 12,
  'fear-manipulation': 12,
  'deceptive-domain': 20,
  'dangerous-url-scheme': 30,
  'suspicious-url-structure': 10,
  'shortened-url': 5,
  'apk-installation': 25,
  'security-bypass': 20,
  'risky-permissions': 20,
  'remote-access': 20,
  'permission-combo': 25,
  'third-party-app-store': 20,
  'c2-webhook': 30,
  'app-identity-concern': 24,
  'apk-static-config': 12,
  'financial-handle-coercion': 25,
  'crypto-scam-indicator': 25,
  'newly-registered-domain': 25,
  'external-threat-intelligence': 45,
  'sender-impersonation': 20,
  'reply-to-mismatch': 12,
  'authentication-anomaly': 14,
  'attachment-risk': 22,
  'employment-scam': 22,
  'investment-scam': 24,
  'delivery-scam': 18,
  'support-impersonation': 20,
  'payment-redirection': 22,
  'bec-indicator': 24,
  'reward-manipulation': 15,
  'verification-avoidance': 14,
  'trust-exploitation': 16,
} as const;

export type SignalGroupKey = keyof typeof SIGNAL_WEIGHTS;

export const SIGNAL_GROUP_LABELS: Record<string, { label: string; cap: number }> = {
  'artificial-urgency': { label: 'Artificial Urgency', cap: 10 },
  'credential-solicitation': { label: 'Sensitive Credential Solicitation', cap: 25 },
  'financial-demand': { label: 'Suspicious Financial Demand', cap: 20 },
  'unsolicited-lure': { label: 'Unsolicited Reward / Refund Lure', cap: 15 },
  'account-threat': { label: 'Account Suspension Threat', cap: 15 },
  'brand-impersonation': { label: 'Institution / Courier Framing', cap: 8 },
  'authority-impersonation': { label: 'Suspicious Authority Impersonation', cap: 20 },
  'arrest-threat': { label: 'Coercive Arrest Threat', cap: 25 },
  'coercive-isolation': { label: 'Coercive Video-Call Isolation', cap: 20 },
  'secrecy-pressure': { label: 'Secrecy / Verification Bypass', cap: 12 },
  'fear-manipulation': { label: 'Legal / Financial Fear Induction', cap: 12 },
  'deceptive-domain': { label: 'Deceptive Domain Structure', cap: 25 },
  'dangerous-url-scheme': { label: 'Dangerous URL Scheme', cap: 30 },
  'suspicious-url-structure': { label: 'Unusual URL Structure', cap: 12 },
  'shortened-url': { label: 'Shortened URL', cap: 5 },
  'apk-installation': { label: 'Unsolicited APK Installation Indicator', cap: 25 },
  'security-bypass': { label: 'Device Security Bypass Request', cap: 20 },
  'risky-permissions': { label: 'High-Sensitivity App Permissions', cap: 20 },
  'remote-access': { label: 'Coercive Remote-Access Request', cap: 20 },
  'permission-combo': { label: 'Spyware Permission Combination', cap: 25 },
  'third-party-app-store': { label: 'Third-Party APK Distribution Mirror', cap: 20 },
  'c2-webhook': { label: 'Hardcoded C2 Webhook / Endpoint', cap: 30 },
  'app-identity-concern': { label: 'Application Identity / Impersonation Concern', cap: 25 },
  'apk-static-config': { label: 'APK Static Configuration Indicator', cap: 18 },
  'financial-handle-coercion': { label: 'Coercive Payment Handle Demand', cap: 25 },
  'crypto-scam-indicator': { label: 'Irrevocable Crypto Wallet Demand', cap: 25 },
  'newly-registered-domain': { label: 'Newly Registered Domain (< 30 Days)', cap: 25 },
  'external-threat-intelligence': {
    label: 'Verified External Threat Listing',
    cap: 45,
  },
  'sender-impersonation': {
    label: 'Sender Domain / Display Name Impersonation',
    cap: 25,
  },
  'reply-to-mismatch': {
    label: 'Suspicious Reply-To / Return-Path Divergence',
    cap: 15,
  },
  'authentication-anomaly': {
    label: 'Reported Email Authentication Failure',
    cap: 16,
  },
  'attachment-risk': {
    label: 'High-Risk Attachment Metadata Indicator',
    cap: 25,
  },
  'employment-scam': {
    label: 'Unsolicited Job / Task Scam Indicators',
    cap: 22,
  },
  'investment-scam': {
    label: 'Unrealistic Investment / Crypto Return Lure',
    cap: 24,
  },
  'delivery-scam': {
    label: 'Fake Delivery / Customs Fee Lure',
    cap: 20,
  },
  'support-impersonation': {
    label: 'Fake Customer Support Impersonation',
    cap: 22,
  },
  'payment-redirection': {
    label: 'Payment Redirection / Invoice Diversion',
    cap: 24,
  },
  'bec-indicator': {
    label: 'Business Email Compromise (BEC) Indicators',
    cap: 25,
  },
  'reward-manipulation': {
    label: 'Reward / Cashback Manipulation',
    cap: 16,
  },
  'verification-avoidance': {
    label: 'Verification Avoidance Pressure',
    cap: 16,
  },
  'trust-exploitation': {
    label: 'Personal Trust / Emergency Impersonation',
    cap: 18,
  },
};
