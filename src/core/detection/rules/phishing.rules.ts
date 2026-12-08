import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const PHISHING_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'PHISH-001',
    signalGroup: 'credential-solicitation',
    category: 'phishing',
    title: 'Sensitive credential or OTP solicitation',
    description:
      'Message directly asks the recipient to share, enter, submit, or forward an OTP, PIN, password, CVV, or banking login credential.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['credential-solicitation'],
    pattern:
      /\b(?:send|share|enter|provide|verify|submit|confirm|tell|forward|type|reply(?:\s+with)?)\s+(?:your\s+|the\s+)?(?:otp|one[\s-]time\s+password|upi\s*pin|atm\s*pin|mpin|pin\s+number|cvv|card\s+(?:number|details)|netbanking\s+(?:id|password)|login\s+(?:password|credentials)|bank\s+password)\b/i,
    skipWhenNegated: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'PHISH-002',
    signalGroup: 'credential-solicitation',
    category: 'phishing',
    title: 'Request to enter confidential banking or KYC credentials',
    description:
      'Prompt instructs the user to update sensitive KYC, PAN, Aadhaar, or card credentials via an unsolicited link or reply.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['credential-solicitation'],
    pattern:
      /\b(?:update|complete|submit|re-?verify|reactivate)\s+(?:your\s+)?(?:bank\s+)?(?:kyc|pan\s+card|aadhaar|account\s+details|card\s+details|banking\s+details)\s+(?:via|through|at|on|by\s+clicking|link|immediately)\b/i,
  },
  {
    ruleId: 'PHISH-003',
    signalGroup: 'account-threat',
    category: 'phishing',
    title: 'Account suspension or service disconnection threat',
    description:
      'Claims an account, SIM card, KYC, or utility connection will be blocked, frozen, suspended, or disconnected unless immediate action is taken.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['account-threat'],
    pattern:
      /\b(?:account|kyc|sim|card|wallet|electricity|power|connection|service)\s+(?:is|will\s+be|has\s+been|stands)\s+(?:blocked|suspended|frozen|deactivated|closed|disconnected|terminated)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'PHISH-004',
    signalGroup: 'account-threat',
    category: 'phishing',
    title: 'Avoidance-of-freeze pressure phrasing',
    description:
      'Warns of an imminent account freeze or disconnection to pressure rapid clicking without verification.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['account-threat'],
    pattern:
      /\b(?:avoid|prevent)\s+(?:account\s+)?(?:freeze|suspension|blocking|deactivation|disconnection)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'PHISH-005',
    signalGroup: 'financial-demand',
    category: 'financial-fraud',
    title: 'Unsolicited refund, prize, or reward claim lure',
    description:
      'Offers an unexpected refund, lottery, cashback, or prize requiring a claim click, fee, or PIN confirmation.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['unsolicited-lure'],
    pattern:
      /\b(?:claim\s+(?:your\s+)?(?:refund|reward|cashback|prize|bonus)|won\s+(?:a\s+)?(?:lottery|prize|reward)|unclaimed\s+refund|tax\s+refund\s+ready)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'PHISH-006',
    signalGroup: 'financial-demand',
    category: 'financial-fraud',
    title: 'Unsolicited payment, customs fee, or transfer demand',
    description:
      'Requests an unexpected fee, UPI transfer, security deposit, or clearance charge.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['financial-demand'],
    pattern:
      /\b(?:pay|transfer|deposit|send)\s+(?:a\s+)?(?:processing\s+fee|redelivery\s+fee|customs\s+(?:fee|duty|charge)|clearance\s+fee|security\s+deposit|prepaid\s+task\s+deposit|verification\s+(?:amount|deposit|fee)|fine|penalty|rs\.?\s*\d+|inr\s*\d+|\$\s*\d+)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'PHISH-007',
    signalGroup: 'financial-demand',
    category: 'financial-fraud',
    title: 'Deceptive UPI / QR refund instruction',
    description:
      'Asks the recipient to scan a QR code or enter a UPI PIN to "receive" money—a common payment-reversal fraud pattern.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['financial-demand'],
    pattern:
      /\b(?:scan\s+(?:this\s+)?qr\s+code\s+to\s+receive|enter\s+(?:your\s+)?upi\s*pin\s+to\s+receive|approve\s+(?:the\s+)?collect\s+request\s+to\s+get)\b/i,
  },
];
