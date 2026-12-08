import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const CREDENTIAL_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'CRED-001',
    version: '2026.12.0-phase04',
    signalGroup: 'credential-solicitation',
    category: 'phishing',
    communicationCategory: 'credential-phishing',
    channels: ['email', 'sms', 'whatsapp', 'notification', 'general-text'],
    title: 'Direct password, recovery code, or authentication token request',
    description:
      'Requests disclosure or entry of an account password, 2FA/recovery code, seed phrase, or authentication token.',
    severity: 'critical',
    weight: SIGNAL_WEIGHTS['credential-solicitation'],
    pattern:
      /\b(?:send|share|enter|provide|verify|submit|confirm|reply\s+with|type|give)\s+(?:your\s+|the\s+)?(?:email\s+password|account\s+password|2fa\s+code|recovery\s+(?:code|phrase)|backup\s+codes?|seed\s+phrase|auth(?:entication)?\s+token|verification\s+code)\b/i,
    skipWhenNegated: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'CRED-002',
    version: '2026.12.0-phase04',
    signalGroup: 'credential-solicitation',
    category: 'phishing',
    communicationCategory: 'identity-theft',
    channels: ['email', 'sms', 'whatsapp', 'general-text'],
    title: 'Sensitive identity document or card security code solicitation',
    description:
      'Asks the recipient to reply with or upload sensitive card CVV, expiry date, Aadhaar/PAN number, or banking PIN for "verification".',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['credential-solicitation'],
    pattern:
      /\b(?:reply|send|share|upload|submit|enter|provide)\s+(?:your\s+)?(?:cvv|card\s+security\s+code|expiry\s+date|atm\s*pin|upi\s*pin|aadhaar\s+(?:number|copy)|pan\s+(?:number|copy)|passport\s+scan)\b/i,
    skipWhenNegated: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'CRED-003',
    version: '2026.12.0-phase04',
    signalGroup: 'verification-avoidance',
    category: 'social-engineering',
    communicationCategory: 'social-engineering',
    channels: ['email', 'sms', 'whatsapp', 'general-text'],
    title: 'Pressure to bypass official verification channels',
    description:
      'Tells the recipient not to call the official number on their card, not to visit the branch, or only to reply via a private message.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['verification-avoidance'],
    pattern:
      /\b(?:do\s+not\s+(?:call\s+(?:the\s+)?(?:bank|helpline|official\s+number)|visit\s+(?:the\s+)?branch|check\s+the\s+app)|reply\s+only\s+on\s+this\s+(?:number|whatsapp)|do\s+not\s+verify\s+with\s+anyone)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
