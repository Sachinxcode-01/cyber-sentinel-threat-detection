import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const COERCION_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'COERCE-001',
    signalGroup: 'arrest-threat',
    category: 'digital-arrest',
    title: 'Coercive arrest or digital arrest threat',
    description:
      'Threatens immediate arrest, digital arrest, house arrest, or criminal prosecution unless the victim complies.',
    severity: 'critical',
    weight: SIGNAL_WEIGHTS['arrest-threat'],
    pattern:
      /\b(?:digital\s+arrest|under\s+digital\s+arrest|house\s+arrest|immediate\s+arrest|will\s+be\s+arrested|(?:issue\s+)?(?:non[\s-]bailable\s+)?arrest\s+warrant|warrant\s+issued|police\s+will\s+arrive|custody\s+unless)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-002',
    signalGroup: 'coercive-isolation',
    category: 'digital-arrest',
    title: 'Coercive video-call surveillance or isolation demand',
    description:
      'Instructs the recipient to stay continuously on a Skype/WhatsApp/Zoom video call or avoid contacting family or lawyers.',
    severity: 'critical',
    weight: SIGNAL_WEIGHTS['coercive-isolation'],
    pattern:
      /\b(?:stay\s+on\s+(?:the\s+)?(?:skype|whatsapp|zoom|telegram|video)\s+call|virtual\s+(?:court|hearing)\s+(?:video|call)|do\s+not\s+(?:disconnect|hang\s+up|end\s+(?:the\s+)?call)|do\s+not\s+(?:tell|inform|contact)\s+(?:anyone|your\s+family|relatives|friends)|keep\s+camera\s+on|remain\s+under\s+surveillance|safe\s+custody\s+(?:transfer|account)|asset\s+verification\s+(?:transfer|deposit)|break\s+(?:your\s+)?fd)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-003',
    signalGroup: 'artificial-urgency',
    category: 'social-engineering',
    title: 'Artificial urgency or countdown deadline',
    description:
      'Creates panic with tight deadlines ("immediately", "within 2 hours", "tonight", "urgent action required") to discourage verification.',
    severity: 'caution',
    weight: SIGNAL_WEIGHTS['artificial-urgency'],
    pattern:
      /\b(?:urgent(?:ly)?(?:\s*(?:notice|alert|action|needed))?|act\s+immediately|verify\s+immediately|transfer\s+immediately|immediately\s+or\s+lose|immediately\b|expires?\s+(?:tonight|today|within\s+\d+\s+hours?)|within\s+\d+\s+(?:minutes?|hours?)|before\s+(?:midnight|tonight|\d{1,2}:\d{2}\s*(?:am|pm))|tonight\s+at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|last\s+(?:warning|chance|notice))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-004',
    signalGroup: 'secrecy-pressure',
    category: 'social-engineering',
    title: 'Secrecy or verification-bypass pressure',
    description:
      'Pressures the target to keep the interaction confidential or bypass normal branch/official verification steps.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['secrecy-pressure'],
    pattern:
      /\b(?:strictly\s+confidential|do\s+not\s+visit\s+(?:the\s+)?branch|do\s+not\s+disclose\s+to\s+anyone|mandatory\s+secrecy|national\s+security\s+secrecy)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-005',
    signalGroup: 'fear-manipulation',
    category: 'social-engineering',
    title: 'Legal or financial fear induction',
    description:
      'Invokes severe legal or financial consequences (jail, asset freeze, blacklisting) to override critical judgment.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['fear-manipulation'],
    pattern:
      /\b(?:legal\s+action\s+will\s+be\s+taken|assets?\s+(?:will\s+be\s+)?frozen|bank\s+accounts?\s+(?:will\s+be\s+)?seized|blacklist(?:ed)?|prosecution\s+initiated)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-006',
    signalGroup: 'arrest-threat',
    category: 'digital-arrest',
    title: 'Hinglish / Hindi digital arrest or police coercion cue',
    description:
      'Uses Hindi or Hinglish intimidation phrases threatening arrest, warrant, or police action unless immediate compliance/payment occurs.',
    severity: 'critical',
    weight: SIGNAL_WEIGHTS['arrest-threat'],
    pattern:
      /(?:\b(?:turant\s+giraftari|giraftar\s+ho\s+jao(?:ge|gi)|arrest\s+ho\s+jao(?:ge|gi)|warrant\s+nikla\s+hai|police\s+bhej\s+rahe|kanooni\s+karwai|thana\s+jana\s+padega|digital\s+arrest\s+me)\b|डिजिटल\s+अरेस्ट|गिरफ्तार(?:ी)?|अरेस्ट\s+वारंट|कानूनी\s+कार्रवाई)/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-007',
    signalGroup: 'coercive-isolation',
    category: 'digital-arrest',
    title: 'Hinglish / Hindi secrecy or video-call isolation demand',
    description:
      'Instructs the recipient in Hindi/Hinglish to remain on video call or hide the threat from family and friends.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['coercive-isolation'],
    pattern:
      /(?:\b(?:kisi\s+ko\s+mat\s+batana|ghar\s+walon\s+ko\s+mat\s+bata(?:o|na)|call\s+mat\s+kaatna|video\s+call\s+par\s+(?:raho|bane\s+raho))\b|किसी\s+को\s+मत\s+बताना|वीडियो\s+कॉल\s+पर\s+रहें|कॉल\s+मत\s+काटना)/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'COERCE-008',
    signalGroup: 'artificial-urgency',
    category: 'social-engineering',
    title: 'Hinglish / Hindi artificial urgency or account-block threat',
    description:
      'Creates panic in Hindi or Hinglish claiming a bank account, SIM, or KYC will be blocked immediately.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['artificial-urgency'],
    pattern:
      /(?:\b(?:abhi\s+ke\s+abhi|turant\s+(?:karein|karo|bhejo|verify\s+karo)|khata\s+band\s+ho\s+jayega|account\s+band\s+ho\s+jayega|sim\s+band\s+ho\s+jayega|paisa\s+bhejo|otp\s+batao)\b|तुरंत|खाता\s+बंद|ओटीपी\s+बताएं|पैसा\s+भेजें)/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
