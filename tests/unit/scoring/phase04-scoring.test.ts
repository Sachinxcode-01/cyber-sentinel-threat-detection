import { describe, expect, it } from 'vitest';
import { analyzeCommunication } from '@/core/detection/engine';
import { calculateExplainableScore } from '@/core/scoring/scoring-engine';

describe('Phase 04 scoring determinism, deduplication & incomplete coverage neutrality', () => {
  it('never inflates risk score merely because email headers are unavailable', () => {
    const contentOnly = analyzeCommunication({
      mode: 'email',
      email: {
        subject: 'Meeting Notes',
        body: 'Hi team, please review the agenda for Friday morning.',
      },
    });
    const withHeaders = analyzeCommunication({
      mode: 'email',
      email: {
        rawEml: [
          'From: "Alex" <alex@docs.example.org>',
          'Subject: Meeting Notes',
          'Authentication-Results: mx.example.org; spf=pass; dkim=pass; dmarc=pass',
          '',
          'Hi team, please review the agenda for Friday morning.',
        ].join('\n'),
      },
    });

    expect(contentOnly.success && withHeaders.success).toBe(true);
    if (contentOnly.success && withHeaders.success) {
      expect(contentOnly.data.riskScore).toBe(0);
      expect(withHeaders.data.riskScore).toBe(0);
    }
  });

  it('caps repeated communication signals so multiple mentions do not inflate linearly', () => {
    const repeated = analyzeCommunication({
      mode: 'sms',
      channel: 'sms',
      content:
        'Act immediately! Urgent notice! Transfer immediately! Verify immediately! Before midnight! Last warning!',
    });

    expect(repeated.success).toBe(true);
    if (repeated.success) {
      const urgencyContrib = repeated.data.scoreContributions.find(
        (c) => c.signalGroup === 'artificial-urgency',
      );
      expect(urgencyContrib?.appliedWeight).toBeLessThanOrEqual(10);
      expect(repeated.data.riskScore).toBeLessThan(20);
    }
  });

  it('applies contextual BEC + Reply-To modifier deterministically', () => {
    const outcome = analyzeCommunication({
      mode: 'email',
      email: {
        from: '"Finance VP" <vp@corp-portal.example>',
        replyTo: 'urgent.wire.collect@gmail.com',
        subject: 'Urgent wire transfer',
        body: 'Are you at your desk for an urgent wire transfer? Bank details have changed—pay to this new account today and keep this transfer confidential.',
      },
      analyzedAt: '2026-12-08T12:00:00.000Z',
    });

    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.riskScore).toBeGreaterThanOrEqual(60);
      expect(
        outcome.data.contextualModifiers.some((m) => m.id === 'mod-bec-redirection-combo'),
      ).toBe(true);
      const recalculated = calculateExplainableScore(outcome.data.findings);
      expect(recalculated.riskScore).toBe(outcome.data.riskScore);
    }
  });
});
