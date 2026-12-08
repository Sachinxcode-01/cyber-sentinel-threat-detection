import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const BANKING_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'BANK-001',
    version: '2026.12.0-phase04',
    signalGroup: 'payment-redirection',
    category: 'financial-fraud',
    communicationCategory: 'payment-redirection',
    channels: ['email', 'whatsapp', 'sms', 'general-text'],
    title: 'Urgent bank-account or invoice payment redirection',
    description:
      'Instructs the recipient to pay an updated/alternate bank account or bypass prior payment instructions—a primary Business Email Compromise (BEC) and invoice-fraud indicator.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['payment-redirection'],
    pattern:
      /\b(?:updated\s+(?:bank|beneficiary|remittance|wire)\s+(?:account|details)|bank\s+details\s+have\s+changed|pay\s+to\s+(?:this\s+)?new\s+(?:account|upi|beneficiary)|remit\s+(?:immediately|today)\s+to\s+(?:the\s+)?(?:new|revised)\s+account|do\s+not\s+use\s+(?:the\s+)?previous\s+bank\s+account)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'BANK-002',
    version: '2026.12.0-phase04',
    signalGroup: 'bec-indicator',
    category: 'phishing',
    communicationCategory: 'business-email-compromise',
    channels: ['email', 'whatsapp'],
    title: 'Executive / finance urgent transfer & secrecy indicator (BEC)',
    description:
      'Mimics an executive, vendor, or finance manager requesting an urgent confidential payment, gift card purchase, or invoice settlement.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['bec-indicator'],
    pattern:
      /\b(?:are\s+you\s+(?:at\s+your\s+desk|available)\s+for\s+(?:an?\s+)?urgent\s+(?:wire|transfer|payment|task)|process\s+(?:this\s+)?(?:wire|neft|rtgs|invoice)\s+(?:today|immediately)\s+without\s+delay|buy\s+(?:apple|google\s+play|amazon)\s+gift\s+cards?\s+(?:and\s+send|for\s+client)|keep\s+this\s+(?:transfer|payment)\s+confidential\s+until)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'BANK-003',
    version: '2026.12.0-phase04',
    signalGroup: 'financial-demand',
    category: 'financial-fraud',
    communicationCategory: 'refund-fraud',
    channels: ['email', 'sms', 'whatsapp', 'notification', 'general-text'],
    title: 'Deceptive refund approval or verification transfer lure',
    description:
      'Claims a refund or failed order reversal requires clicking an unverified link, approving a UPI collect request, or paying a small test/verification amount.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['financial-demand'],
    pattern:
      /\b(?:click\s+(?:here|below|the\s+link)\s+to\s+(?:claim|receive|process)\s+(?:your\s+)?(?:tax\s+|bank\s+|order\s+)?refund|pay\s+(?:rs\.?\s*\d+|inr\s*\d+|\$\s*\d+)\s+to\s+(?:verify|unlock|release)\s+(?:your\s+)?refund|refund\s+(?:of\s+)?(?:rs\.?|inr|\$)\s*[\d,.]+\s+(?:is\s+pending|failed)\s*[-–:]?\s*(?:update|confirm|click))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'BANK-004',
    version: '2026.12.0-phase04',
    signalGroup: 'account-threat',
    category: 'phishing',
    communicationCategory: 'kyc-fraud',
    channels: ['sms', 'email', 'whatsapp', 'general-text'],
    title: 'Urgent KYC expiration or PAN linking suspension threat',
    description:
      'Claims KYC, PAN, or Aadhaar status has expired and directs the user to update details urgently to avoid account restriction.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['account-threat'],
    pattern:
      /\b(?:your\s+)?(?:bank\s+|sbi\s+|hdfc\s+|icici\s+|paytm\s+|upi\s+)?(?:kyc|pan\s+(?:card|update)|e-?kyc)\s+(?:is\s+|has\s+)?(?:expired|pending|incomplete|suspended|blocked)\b/i,
    requiredContext: ['urgency-or-threat'],
    exclusionContext: ['routine-receipt'],
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
