import { isMatchNegatedOrProtective } from '@/core/detection/context/negation-handler';
import { isQuotedOrEducationalMatch } from '@/core/detection/context/quotation-analyzer';
import type { CommunicationChannel, DetectorContext } from '@/core/detection/types';

export interface ContextualRuleOptions {
  channels?: readonly CommunicationChannel[];
  requiredContext?: readonly string[];
  exclusionContext?: readonly string[];
  respectProtectiveContext?: boolean;
  respectEducationalContext?: boolean;
  skipWhenNegated?: boolean;
}

const CONTEXT_PATTERNS: Record<string, RegExp> = {
  'imperative-action':
    /\b(?:click|tap|open|visit|verify|update|send|share|enter|submit|pay|transfer|deposit|call|download|install|scan|confirm|reply)\b/i,
  'urgency-or-threat':
    /\b(?:urgent|immediately|within\s+\d+\s+(?:minutes?|hours?)|tonight|today|suspended|blocked|frozen|disconnected|deactivated|arrest|warrant|penalty|fine|expire|expiring)\b/i,
  'has-url': /https?:\/\/|hxxps?:\/\/|www\./i,
  'financial-transfer':
    /\b(?:rs\.?|inr|\$|usd|upi|pay|transfer|deposit|fee|refund|cashback|salary|commission|profit|returns?|investment)\b/i,
  'credential-mention':
    /\b(?:otp|pin|password|cvv|mpin|netbanking|passcode|recovery\s+code|seed\s+phrase|kyc|aadhaar|pan)\b/i,
  'routine-receipt':
    /\b(?:payment\s+(?:of|to)\s+(?:inr|rs\.?|\$)?\s*[\d,.]+\s+(?:to|received|succeeded|completed)|thank\s+you\s+for\s+using|reference\s+id\s+txn|monthly\s+bank\s+account\s+statement\s+for)\b/i,
  'protective-only':
    /\b(?:never\s+share|do\s+not\s+share|banks?\s+(?:will\s+)?never\s+ask|official\s+rbi\s+advisory|report\s+cyber\s+fraud)\b/i,
};

export function ruleAppliesToChannel(
  ruleChannels: readonly CommunicationChannel[] | undefined,
  activeChannel: CommunicationChannel,
): boolean {
  if (!ruleChannels || ruleChannels.length === 0) return true;
  if (activeChannel === 'unknown' || activeChannel === 'general-text') return true;
  return ruleChannels.includes(activeChannel);
}

export function satisfiesRuleContext(
  ctx: DetectorContext,
  options: ContextualRuleOptions,
): boolean {
  if (!ruleAppliesToChannel(options.channels, ctx.channel)) {
    return false;
  }

  if (options.requiredContext && options.requiredContext.length > 0) {
    for (const req of options.requiredContext) {
      if (req === 'has-url') {
        if (ctx.extractedUrls.length === 0 && !CONTEXT_PATTERNS['has-url']!.test(ctx.original)) {
          return false;
        }
        continue;
      }
      const pat = CONTEXT_PATTERNS[req];
      if (pat && !pat.test(ctx.normalized)) {
        return false;
      }
    }
  }

  if (options.exclusionContext && options.exclusionContext.length > 0) {
    for (const excl of options.exclusionContext) {
      const pat = CONTEXT_PATTERNS[excl];
      if (pat && pat.test(ctx.normalized)) {
        // Never allow routine-receipt exclusion to hide an active credential/URL phishing lure
        if (
          excl === 'routine-receipt' &&
          (CONTEXT_PATTERNS['credential-mention']!.test(ctx.normalized) || ctx.extractedUrls.length > 0)
        ) {
          continue;
        }
        return false;
      }
    }
  }

  return true;
}

export function shouldSkipMatchByContext(params: {
  ctx: DetectorContext;
  options: ContextualRuleOptions;
  normMatchIndex: number;
  origStartIndex: number;
}): boolean {
  const { ctx, options, normMatchIndex, origStartIndex } = params;

  if (options.respectProtectiveContext && ctx.hasProtectiveGuidance) {
    return true;
  }

  if (options.skipWhenNegated && isMatchNegatedOrProtective(ctx.normalized, normMatchIndex)) {
    return true;
  }

  if (
    options.respectEducationalContext &&
    (ctx.hasEducationalContext ||
      isQuotedOrEducationalMatch(ctx.original, ctx.normalized, normMatchIndex, origStartIndex))
  ) {
    return true;
  }

  return false;
}
