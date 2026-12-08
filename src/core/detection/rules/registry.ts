import { APPLICATION_RULES } from '@/core/detection/rules/application.rules';
import { BANKING_RULES } from '@/core/detection/rules/banking.rules';
import { COERCION_RULES } from '@/core/detection/rules/coercion.rules';
import { CREDENTIAL_RULES } from '@/core/detection/rules/credential.rules';
import { IMPERSONATION_RULES } from '@/core/detection/rules/impersonation.rules';
import { MESSAGING_RULES } from '@/core/detection/rules/messaging.rules';
import { PHISHING_RULES } from '@/core/detection/rules/phishing.rules';
import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import type {
  CommunicationChannel,
  CommunicationDetectionRule,
  CommunicationThreatCategory,
} from '@/core/detection/types';
import { RULES_VERSION } from '@/core/scoring/risk-weights';

const ALL_CHANNELS: CommunicationChannel[] = [
  'email',
  'sms',
  'whatsapp',
  'notification',
  'general-text',
  'unknown',
];

function inferCommunicationCategory(rule: TextRuleDefinition): CommunicationThreatCategory {
  if (rule.communicationCategory) return rule.communicationCategory;
  if (rule.signalGroup === 'credential-solicitation') return 'credential-phishing';
  if (rule.signalGroup === 'account-threat') return 'fake-account-suspension';
  if (rule.signalGroup === 'authority-impersonation') return 'government-impersonation';
  if (rule.signalGroup === 'arrest-threat' || rule.signalGroup === 'coercive-isolation') {
    return 'digital-arrest';
  }
  if (rule.signalGroup === 'financial-demand' || rule.signalGroup === 'financial-handle-coercion') {
    return 'financial-coercion';
  }
  if (rule.signalGroup === 'apk-installation' || rule.signalGroup === 'remote-access') {
    return 'malicious-app-promotion';
  }
  if (rule.category === 'financial-fraud') return 'financial-coercion';
  if (rule.category === 'phishing') return 'banking-phishing';
  if (rule.category === 'digital-arrest') return 'digital-arrest';
  if (rule.category === 'malicious-application') return 'malicious-app-promotion';
  return 'social-engineering';
}

function inferRecommendations(rule: TextRuleDefinition): string[] {
  if (rule.recommendationIds && rule.recommendationIds.length > 0) {
    return [...rule.recommendationIds];
  }
  const recs: string[] = ['verify-official-channel'];
  if (rule.signalGroup === 'credential-solicitation') recs.push('protect-credentials');
  if (rule.signalGroup === 'financial-demand' || rule.signalGroup === 'payment-redirection') {
    recs.push('stop-suspicious-payments');
  }
  if (rule.signalGroup === 'remote-access') recs.push('end-remote-access');
  if (rule.signalGroup === 'apk-installation') recs.push('avoid-apk-sideloading');
  if (rule.category === 'digital-arrest') recs.push('digital-arrest-emergency');
  return recs;
}

function buildValidatedRuleRegistry(): {
  rules: readonly CommunicationDetectionRule[];
  byId: ReadonlyMap<string, CommunicationDetectionRule>;
} {
  const rawGroups: readonly TextRuleDefinition[] = [
    ...PHISHING_RULES,
    ...BANKING_RULES,
    ...MESSAGING_RULES,
    ...CREDENTIAL_RULES,
    ...IMPERSONATION_RULES,
    ...COERCION_RULES,
    ...APPLICATION_RULES,
  ];

  const byId = new Map<string, CommunicationDetectionRule>();
  const rules: CommunicationDetectionRule[] = [];

  for (const r of rawGroups) {
    if (byId.has(r.ruleId)) {
      throw new Error(`Duplicate detection rule ID detected in registry: ${r.ruleId}`);
    }
    const entry: CommunicationDetectionRule = {
      id: r.ruleId,
      version: r.version ?? RULES_VERSION,
      title: r.title,
      category: r.category,
      communicationCategory: inferCommunicationCategory(r),
      channels: r.channels ? [...r.channels] : [...ALL_CHANNELS],
      signalGroup: r.signalGroup,
      severity: r.severity,
      weight: r.weight,
      description: r.description,
      requiredContext: r.requiredContext ? [...r.requiredContext] : undefined,
      exclusionContext: r.exclusionContext ? [...r.exclusionContext] : undefined,
      recommendationIds: inferRecommendations(r),
    };
    byId.set(entry.id, entry);
    rules.push(entry);
  }

  return { rules, byId };
}

export const COMMUNICATION_RULE_REGISTRY = buildValidatedRuleRegistry();

export function getRegisteredRulesForChannel(
  channel: CommunicationChannel,
): CommunicationDetectionRule[] {
  if (channel === 'unknown' || channel === 'general-text') {
    return [...COMMUNICATION_RULE_REGISTRY.rules];
  }
  return COMMUNICATION_RULE_REGISTRY.rules.filter((r) => r.channels.includes(channel));
}
