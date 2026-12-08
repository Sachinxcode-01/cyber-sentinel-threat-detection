import type { SenderIdentityMismatch } from '@/core/email/types';
import { parseDomainComponents } from '@/core/url/domain-parser';

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'proton.me',
  'protonmail.com',
  'icloud.com',
  'aol.com',
  'rediffmail.com',
  'yandex.com',
]);

const KNOWN_MAILING_INFRASTRUCTURE_DOMAINS = new Set([
  'amazonses.com',
  'sendgrid.net',
  'mailgun.org',
  'sparkpostmail.com',
  'mandrillapp.com',
  'postmarkapp.com',
  'rsgsv.net',
  'mcsv.net',
  'salesforce.com',
]);

export function extractEmailAddressParts(rawField: string): {
  displayName: string | null;
  address: string | null;
  domain: string | null;
  registrableDomain: string | null;
} {
  const trimmed = rawField.trim();
  if (!trimmed) {
    return { displayName: null, address: null, domain: null, registrableDomain: null };
  }

  // Match "Display Name <user@domain>" or bare "<user@domain>" or "user@domain"
  const angleMatch = /^(.*?)<([^<>\s]+@[^<>\s]+)>\s*$/.exec(trimmed);
  let displayName: string | null = null;
  let address: string | null = null;

  if (angleMatch) {
    const rawName = (angleMatch[1] ?? '').trim().replace(/^["']|["']$/g, '').trim();
    displayName = rawName || null;
    address = (angleMatch[2] ?? '').trim().toLowerCase();
  } else {
    const bareMatch = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[A-Za-z0-9._%+-]+@[^\s@<>]+)/.exec(
      trimmed,
    );
    if (bareMatch?.[1]) {
      address = bareMatch[1].trim().toLowerCase();
    }
  }

  if (!address) {
    return { displayName: trimmed, address: null, domain: null, registrableDomain: null };
  }

  const atIdx = address.lastIndexOf('@');
  const domain = atIdx !== -1 ? address.slice(atIdx + 1) : null;
  const parsedDomain = domain ? parseDomainComponents(domain, false) : null;

  return {
    displayName,
    address,
    domain,
    registrableDomain: parsedDomain?.registrableDomain ?? domain,
  };
}

export interface ReplyToAnalysisOutput {
  replyToDiffers: boolean;
  returnPathDiffers: boolean;
  mismatches: SenderIdentityMismatch[];
}

/**
 * Evaluates differences between From, Reply-To, and Return-Path domains
 * without blindly flagging legitimate mailing-service bounce domains.
 */
export function analyzeReplyToAndReturnPath(params: {
  senderRegistrableDomain: string | null;
  replyToRegistrableDomain: string | null;
  returnPathRegistrableDomain: string | null;
}): ReplyToAnalysisOutput {
  const { senderRegistrableDomain, replyToRegistrableDomain, returnPathRegistrableDomain } = params;
  const mismatches: SenderIdentityMismatch[] = [];

  const replyToDiffers = Boolean(
    senderRegistrableDomain &&
      replyToRegistrableDomain &&
      senderRegistrableDomain !== replyToRegistrableDomain,
  );

  const returnPathDiffers = Boolean(
    senderRegistrableDomain &&
      returnPathRegistrableDomain &&
      senderRegistrableDomain !== returnPathRegistrableDomain,
  );

  if (replyToDiffers && replyToRegistrableDomain) {
    const replyIsFreeWebmail = FREE_WEBMAIL_DOMAINS.has(replyToRegistrableDomain);
    const senderIsFreeWebmail = senderRegistrableDomain
      ? FREE_WEBMAIL_DOMAINS.has(senderRegistrableDomain)
      : false;

    if (replyIsFreeWebmail && !senderIsFreeWebmail) {
      mismatches.push({
        kind: 'reply-to-domain-difference',
        severity: 'high',
        title: 'Replies redirected from organizational sender to free webmail',
        explanation: `From domain (${senderRegistrableDomain}) differs from Reply-To domain (${replyToRegistrableDomain}), which uses a free consumer webmail provider.`,
        contextualNote:
          'Reply-To redirection to webmail is a common impersonation and BEC indicator, though misconfigured support forms can occasionally use webmail.',
      });
    } else {
      mismatches.push({
        kind: 'reply-to-domain-difference',
        severity: 'caution',
        title: 'Reply-To domain differs from From domain',
        explanation: `Replies go to ${replyToRegistrableDomain} rather than ${senderRegistrableDomain}.`,
        contextualNote:
          'Legitimate newsletters, ticketing desks, and payment processors sometimes route replies to a separate operational domain; evaluate alongside message claims.',
      });
    }
  }

  if (returnPathDiffers && returnPathRegistrableDomain) {
    const isKnownMailer = KNOWN_MAILING_INFRASTRUCTURE_DOMAINS.has(returnPathRegistrableDomain);
    if (!isKnownMailer) {
      mismatches.push({
        kind: 'return-path-domain-difference',
        severity: 'low',
        title: 'Return-Path bounce domain differs from From domain',
        explanation: `Return-Path (${returnPathRegistrableDomain}) differs from visible From domain (${senderRegistrableDomain}).`,
        contextualNote:
          'Different Return-Path domains are routinely used by third-party email service providers for bounce handling and do not establish malicious intent on their own.',
      });
    }
  }

  return {
    replyToDiffers,
    returnPathDiffers,
    mismatches,
  };
}
