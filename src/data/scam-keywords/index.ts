export const PROTECTIVE_GUIDANCE_PHRASES = [
  /\bnever\s+share\s+(?:your\s+)?(?:otp|pin|cvv|password|mpin|upi\s*pin)\b/i,
  /\bdo\s+not\s+share\s+(?:your\s+)?(?:otp|pin|cvv|password|mpin)\b/i,
  /\b(?:bank|rbi|police|officials?)\s+(?:will\s+)?never\s+(?:ask|call|request|demand)\s+(?:for\s+)?(?:your\s+)?(?:otp|pin|password|money|transfer)\b/i,
  /\b(?:beware|alert|warning|advisory)\s+(?:of|against|about)\s+(?:scams?|phishing|digital\s+arrest|fraud)\b/i,
  /\bthis\s+(?:is\s+a\s+)?(?:scam|fraud)\s+awareness\b/i,
  /\breport\s+(?:cyber\s+fraud|scams?)\s+(?:at|on|to)\s+(?:1930|cybercrime\.gov\.in)\b/i,
  /\bno\s+(?:police|agency|government)\s+(?:conducts|places\s+citizens\s+under)\s+["']?digital\s+arrest["']?\b/i,
] as const;

export const EDUCATIONAL_CONTEXT_PHRASES = [
  /\b(?:news\s+report|article|according\s+to\s+(?:police|reports)|research\s+shows|awareness\s+campaign|how\s+to\s+recognize|how\s+to\s+spot|protect\s+yourself\s+from|tips\s+to\s+avoid)\b/i,
  /\b(?:scammers?\s+(?:often|typically|usually)\s+(?:claim|pretend|impersonate|use|ask))\b/i,
  /\b(?:victims?\s+(?:are|were)\s+(?:told|asked|pressured)\s+to)\b/i,
] as const;
