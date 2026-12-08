export const PROTECTIVE_LANGUAGE_RULES: ReadonlyArray<{
  id: string;
  version: string;
  description: string;
  pattern: RegExp;
}> = [
  {
    id: 'PROT-001',
    version: '2026.12.0-phase04',
    description: 'Explicit warning never to share OTP, PIN, CVV, or password.',
    pattern: /\b(?:never|do\s+not|don't)\s+share\s+(?:your\s+)?(?:otp|pin|cvv|password|mpin|upi\s*pin)\b/i,
  },
  {
    id: 'PROT-002',
    version: '2026.12.0-phase04',
    description: 'Institutional disclaimer stating banks/police never request credentials or transfers.',
    pattern: /\b(?:banks?|rbi|police|officials?|agencies)\s+(?:will\s+)?never\s+(?:ask|call|request|demand)\s+(?:for\s+)?(?:your\s+)?(?:otp|pin|password|money|transfer)\b/i,
  },
  {
    id: 'PROT-003',
    version: '2026.12.0-phase04',
    description: 'Cybersecurity awareness or official fraud-reporting reference (1930 / cybercrime.gov.in).',
    pattern: /\b(?:report\s+(?:cyber\s+fraud|scams?)\s+(?:at|on|to)\s+(?:1930|cybercrime\.gov\.in)|beware\s+of\s+(?:scams?|phishing|digital\s+arrest|fraud))\b/i,
  },
  {
    id: 'PROT-004',
    version: '2026.12.0-phase04',
    description: 'Educational/news reporting context describing third-party scam tactics.',
    pattern: /\b(?:news\s+report|according\s+to\s+(?:police|reports)|scammers?\s+(?:often|typically|usually)\s+(?:claim|pretend|impersonate|use|ask))\b/i,
  },
];
