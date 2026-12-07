import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const IMPERSONATION_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'IMP-001',
    signalGroup: 'authority-impersonation',
    category: 'digital-arrest',
    title: 'Law enforcement or regulatory authority claim',
    description:
      'Message claims to originate from Police, CBI, ED, NCB, Cyber Cell, Customs, RBI, TRAI, or a Court.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['authority-impersonation'],
    pattern:
      /\b(?:cbi|enforcement\s+directorate|ed\s+officer|ncb|narcotics\s+control|cyber\s*(?:cell|crime\s*(?:branch|police|department))|crime\s+branch|police\s+(?:commissioner|station|headquarters|notice)|customs\s+(?:department|officer|notice)|trai\s+(?:notice|officer)|supreme\s+court\s+notice|reserve\s+bank\s+notice)\b/i,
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
      /\b(?:aadhaar|pan|passport|sim\s+card)\s+(?:is\s+|was\s+)?(?:linked|used|involved)\s+(?:to|in)\s+(?:an?\s+)?(?:illegal\s+parcel|money\s+laundering|drugs|narcotics|fraud\s+case|fir|cyber\s+crime)|(?:illegal\s+parcel|arrest\s+warrant|non[\s-]bailable\s+warrant|money\s+laundering\s+case)\b/i,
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
      /\b(?:dear\s+(?:customer|user|account\s+holder)|official\s+(?:kyc|bank|billing|customs)\s+notice|customer\s+care\s+alert|electricity\s+(?:board|connection)\s+(?:alert|notice)|courier\s+delivery\s+held)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
