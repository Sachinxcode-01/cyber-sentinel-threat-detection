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
      /\b(?:stay\s+on\s+(?:the\s+)?(?:skype|whatsapp|zoom|video)\s+call|do\s+not\s+(?:disconnect|hang\s+up|end\s+(?:the\s+)?call)|do\s+not\s+(?:tell|inform|contact)\s+(?:anyone|your\s+family|relatives|friends)|keep\s+camera\s+on|remain\s+under\s+surveillance)\b/i,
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
      /\b(?:urgent\s*(?:notice|alert|action)?|act\s+immediately|verify\s+immediately|transfer\s+immediately|within\s+\d+\s+(?:minutes?|hours?)|before\s+(?:midnight|tonight|\d{1,2}:\d{2}\s*(?:am|pm))|tonight\s+at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|last\s+(?:warning|chance|notice))\b/i,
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
];
