import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const IMPERSONATION_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'IMP-001',
    signalGroup: 'authority-impersonation',
    category: 'digital-arrest',
    title: 'Law enforcement or regulatory authority claim',
    description:
      'Message claims to originate from Police, CBI, ED, NCB, Cyber Cell, Customs, FedEx/DHL/Blue Dart, SEBI, MHA, Interpol, IRS, RBI, TRAI, or a Court.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['authority-impersonation'],
    pattern:
      /\b(?:cbi|enforcement\s+directorate|ed\s+officer|ncb|narcotics\s+control|cyber\s*(?:cell|crime\s*(?:branch|police|department))|crime\s+branch|police\s+(?:commissioner|station|headquarters|notice)|customs\s+(?:department|officer|notice|clearance)|trai\s+(?:notice|officer|department|&|and)?|sebi\s+(?:officer|notice|order)|mha\s+(?:notice|order|officer)|interpol\s+(?:notice|warrant)|irs\s+(?:officer|agent|notice|tax\s+fraud|treasury)|(?:fedex|dhl|blue\s*dart)\s+(?:customs|security|parcel|compliance)|(?:supreme|high)\s+court\s+(?:notice|order|virtual\s+hearing)|magistrate\s+(?:order|hearing)|reserve\s+bank\s+notice)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'IMP-002',
    signalGroup: 'authority-impersonation',
    category: 'digital-arrest',
    title: 'Official warrant, case number, or parcel seizure claim',
    description:
      'References an alleged illegal parcel, money-laundering case, FIR, or identity misuse tied to Aadhaar/PAN/SIM.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['authority-impersonation'],
    pattern:
      /\b(?:aadhaar|pan|passport|sim\s+card|mobile\s+number)\s+(?:is\s+|was\s+|are\s+)?(?:linked|used|involved)\s+(?:to|in|with)\s+(?:an?\s+)?(?:illegal\s+parcel|money\s+laundering|drugs|narcotics|fraud\s+case|fir|cyber\s+crime)|(?:illegal\s+parcel|arrest\s+warrant|non[\s-]bailable\s+warrant|money\s+laundering(?:\s+case)?)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'IMP-003',
    signalGroup: 'brand-impersonation',
    category: 'phishing',
    title: 'Institution or courier notice framing',
    description:
      'Frames an unsolicited alert as an official bank, electricity board, or courier clearance notice alongside pressure cues.',
    severity: 'caution',
    weight: SIGNAL_WEIGHTS['brand-impersonation'],
    pattern:
      /\b(?:dear\s+(?:customer|user|account\s+holder)|official\s+(?:kyc|bank|billing|customs)\s+notice|customer\s+care\s+alert|electricity\s+(?:board|connection)\s+(?:alert|notice)|courier\s+delivery\s+held|fedex\s+parcel\s+(?:held|seized|intercepted))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'IMP-004',
    signalGroup: 'authority-impersonation',
    category: 'digital-arrest',
    title: 'Hinglish / Hindi authority impersonation framing',
    description:
      'Claims in Hindi or Hinglish to be calling from CBI, TRAI, Police, or Cyber Cell regarding an Aadhaar/SIM/parcel case.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['authority-impersonation'],
    pattern:
      /(?:\b(?:cbi|trai|cyber\s*cell|police|customs)\s+se\s+(?:bol\s+rah(?:a|e)|call\s+hai)|aapka\s+(?:aadhaar|sim|parcel)\s+(?:band|block|pakda\s+gaya)|सीबीआई|ट्राई|पुलिस\s+अधिकारी|साइबर\s+सेल)/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
