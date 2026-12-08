import { describe, expect, it } from 'vitest';
import { analyzeCommunication } from '@/core/detection/engine';
import { analyzeEmailAuthentication } from '@/core/email/authentication-analyzer';
import { parseEmailSubmission } from '@/core/email/email-parser';
import { decodeRfc2047Header, parseRawEmailHeaders } from '@/core/email/header-parser';
import { analyzeSenderIdentity } from '@/core/email/sender-analyzer';
import emailCases from '../../fixtures/email-headers/email-cases.json';

describe('Phase 04 email parsing, sender analysis, auth provenance & attachments', () => {
  it('decodes RFC 2047 encoded subjects and folded/duplicate headers safely', () => {
    const encoded = '=?UTF-8?B?VXJnZW50IHdpcmUgdHJhbnNmZXI=?=';
    expect(decodeRfc2047Header(encoded)).toBe('Urgent wire transfer');

    const rawHeaders = [
      'From: "Support" <a@example.org>',
      'From: "Other" <b@example.org>',
      'Subject: Multi-line',
      ' folded subject here',
      'Received: from mail.example.org by mx.example.org; Tue, 08 Dec 2026 10:00:00 +0000',
    ].join('\n');

    const parsed = parseRawEmailHeaders(rawHeaders);
    expect(parsed.headerMap.get('subject')?.[0]).toBe('Multi-line folded subject here');
    expect(parsed.warnings.some((w) => w.includes('Duplicate "from"'))).toBe(true);
    expect(parsed.receivedHops).toHaveLength(1);
    expect(parsed.receivedHops[0]?.fromHost).toBe('mail.example.org');
  });

  it('labels SPF/DKIM/DMARC strictly as reported results and handles unavailable headers without inflating risk', () => {
    const unavailable = analyzeEmailAuthentication([]);
    expect(unavailable.provenanceLabel).toBe('Reported email authentication results');
    expect(unavailable.spf.status).toBe('unavailable');
    expect(unavailable.dkim.status).toBe('unavailable');
    expect(unavailable.dmarc.status).toBe('unavailable');

    const parsedAuth = analyzeEmailAuthentication([
      'mx.example.org; spf=pass smtp.mailfrom=docs.example.org; dkim=softfail header.d=docs.example.org; dmarc=fail header.from=docs.example.org',
    ]);
    expect(parsedAuth.spf.status).toBe('reported-pass');
    expect(parsedAuth.dkim.status).toBe('softfail');
    expect(parsedAuth.dmarc.status).toBe('reported-fail');
    expect(parsedAuth.disclaimer).toContain('without live DNS');

    const benignBodyOnly = analyzeCommunication({
      mode: 'email',
      email: {
        subject: 'Team Sprint Schedule',
        body: 'Hi team, our weekly architecture sync is at 3 PM tomorrow.',
      },
    });
    expect(benignBodyOnly.success).toBe(true);
    if (benignBodyOnly.success) {
      expect(benignBodyOnly.data.riskScore).toBeLessThan(20);
      expect(
        benignBodyOnly.data.communicationAssessment?.coverage.headerAuthentication,
      ).toBe('unavailable');
    }
  });

  it('distinguishes legitimate mailing-service Return-Path from suspicious free-webmail Reply-To redirection', () => {
    const mailer = analyzeSenderIdentity({
      fromRaw: '"Example Digest" <digest@docs.example.org>',
      returnPathRaw: '<bounces+123@amazonses.com>',
    });
    expect(mailer.mismatches).toHaveLength(0);

    const webmailReply = analyzeSenderIdentity({
      fromRaw: '"SBI Support" <alert@sbi-verify.example>',
      replyToRaw: 'collector@gmail.com',
      bodyText: 'Your KYC is suspended, enter OTP immediately.',
    });
    expect(webmailReply.replyToDiffers).toBe(true);
    expect(webmailReply.mismatches.some((m) => m.kind === 'reply-to-domain-difference')).toBe(true);
    expect(webmailReply.mismatches.some((m) => m.kind === 'display-name-brand-claim')).toBe(true);
  });

  it('inspects email attachment metadata safely with explicit non-malware-scan disclaimer', () => {
    const parsed = parseEmailSubmission({
      rawEml: emailCases[2]!.rawEml,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.attachments).toHaveLength(1);
      const att = parsed.attachments[0]!;
      expect(att.filename).toBe('invoice_details.pdf.exe');
      expect(att.hasMultipleExtensions).toBe(true);
      expect(att.isExecutableOrScript).toBe(true);
      expect(att.hasMimeMismatch).toBe(true);
      expect(att.assessmentNotice).toContain('Attachment metadata assessment only');
    }
  });

  it('evaluates full email fixtures accurately', () => {
    for (const c of emailCases) {
      const outcome = analyzeCommunication({
        mode: 'email',
        email: { rawEml: c.rawEml },
      });
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        if (c.label === 'threat') {
          expect(outcome.data.riskScore, `Low score for ${c.id}`).toBeGreaterThanOrEqual(
            c.expectedMinScore ?? 40,
          );
        } else {
          expect(outcome.data.riskScore, `High score for ${c.id}`).toBeLessThanOrEqual(
            c.expectedMaxScore ?? 19,
          );
        }
      }
    }
  });
});
