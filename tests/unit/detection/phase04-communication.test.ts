import { describe, expect, it } from 'vitest';
import { classifyCommunicationChannel } from '@/core/detection/classifier';
import { analyzeCommunication, analyzeThreat } from '@/core/detection/engine';
import { COMMUNICATION_RULE_REGISTRY } from '@/core/detection/rules/registry';
import legitCases from '../../fixtures/legitimate-messages/legit-communication-cases.json';
import phishingCases from '../../fixtures/phishing/phishing-cases.json';
import smsCases from '../../fixtures/sms/sms-cases.json';
import whatsappCases from '../../fixtures/messaging/whatsapp-cases.json';

describe('Phase 04 communication classification, contextual rules & detectors', () => {
  it('validates the rule registry has unique versioned rules', () => {
    expect(COMMUNICATION_RULE_REGISTRY.rules.length).toBeGreaterThanOrEqual(20);
    expect(COMMUNICATION_RULE_REGISTRY.byId.size).toBe(COMMUNICATION_RULE_REGISTRY.rules.length);
  });

  it('does not falsely claim WhatsApp/SMS/Email provenance for plain ambiguous text', () => {
    const plain = classifyCommunicationChannel(
      'Please verify the updated meeting schedule before 4 PM tomorrow.',
    );
    expect(plain.channel).toBe('unknown');

    const emailLike = classifyCommunicationChannel(
      'From: user@example.org\nSubject: Hello\n\nTest body content here.',
    );
    expect(emailLike.channel).toBe('email');

    const waLike = classifyCommunicationChannel(
      'Forwarded many times on WhatsApp group admin chat.',
    );
    expect(waLike.channel).toBe('whatsapp');
  });

  it('keeps legitimate messages (protective advice, educational articles, receipts) in low risk', () => {
    for (const item of legitCases) {
      const outcome = analyzeCommunication({
        content: item.content,
        channel: item.channel as 'sms' | 'email' | 'whatsapp' | 'general-text',
      });
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        expect(outcome.data.riskScore, `High score for ${item.id}`).toBeLessThanOrEqual(
          item.expectedMaxScore,
        );
        expect(outcome.data.riskLevel).toBe('low');
      }
    }
  });

  it('separates protective credential warnings from coercive credential demands', () => {
    const warning = analyzeThreat('Security tip: Never share your OTP or UPI PIN with anyone.');
    expect(warning.success).toBe(true);
    if (warning.success) {
      expect(warning.data.riskScore).toBeLessThan(20);
      const inds = warning.data.communicationAssessment?.sensitiveDataIndicators ?? [];
      expect(inds.some((i) => i.intent === 'protective-warning')).toBe(true);
    }

    const attack = analyzeThreat(
      'URGENT: Share your OTP and ATM PIN immediately to avoid account freeze.',
    );
    expect(attack.success).toBe(true);
    if (attack.success) {
      expect(attack.data.riskScore).toBeGreaterThanOrEqual(40);
      const inds = attack.data.communicationAssessment?.sensitiveDataIndicators ?? [];
      expect(inds.some((i) => i.intent === 'coercive-demand')).toBe(true);
    }
  });

  it('handles quoted/reported text safely without flagging awareness examples', () => {
    const quoted =
      'Awareness article: Scammers often send > "Your electricity power will be disconnected tonight, share OTP immediately."';
    const outcome = analyzeThreat(quoted);
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.riskScore).toBeLessThan(20);
    }
  });

  it('detects phishing, SMS smishing, and WhatsApp scam fixtures accurately', () => {
    for (const p of phishingCases) {
      const res = analyzeCommunication({ content: p.content, mode: 'phishing' });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.riskScore, `Low score for ${p.id}`).toBeGreaterThanOrEqual(
          p.expectedMinScore,
        );
      }
    }

    for (const s of smsCases) {
      const res = analyzeCommunication({
        content: s.content,
        mode: 'sms',
        channel: 'sms',
        senderContext: { smsSenderId: s.senderId },
      });
      expect(res.success).toBe(true);
      if (res.success) {
        if (s.label === 'threat') {
          expect(res.data.riskScore, `Low score for ${s.id}`).toBeGreaterThanOrEqual(
            s.expectedMinScore ?? 40,
          );
        } else {
          expect(res.data.riskScore, `High score for ${s.id}`).toBeLessThanOrEqual(
            s.expectedMaxScore ?? 19,
          );
        }
      }
    }

    for (const w of whatsappCases) {
      const res = analyzeCommunication({
        content: w.content,
        mode: 'whatsapp',
        channel: 'whatsapp',
        senderContext: { whatsappContactType: w.contactType as 'unknown' | 'saved' | 'group' },
      });
      expect(res.success).toBe(true);
      if (res.success) {
        if (w.label === 'threat') {
          expect(res.data.riskScore, `Low score for ${w.id}`).toBeGreaterThanOrEqual(
            w.expectedMinScore ?? 40,
          );
        } else {
          expect(res.data.riskScore, `High score for ${w.id}`).toBeLessThanOrEqual(
            w.expectedMaxScore ?? 19,
          );
        }
      }
    }
  });

  it('preserves accurate original-text evidence offsets and derives 10 manipulation indicators', () => {
    const text = 'URGENT: Share your OTP immediately at http://sbi-kyc.example/login!';
    const outcome = analyzeThreat(text);
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      const spanned = outcome.data.findings.filter(
        (f) => typeof f.startIndex === 'number' && typeof f.endIndex === 'number',
      );
      expect(spanned.length).toBeGreaterThan(0);
      for (const f of spanned) {
        expect(f.startIndex!).toBeGreaterThanOrEqual(0);
        expect(f.endIndex!).toBeLessThanOrEqual(text.length);
        expect(text.slice(f.startIndex!, f.endIndex!).length).toBeGreaterThan(0);
      }

      const dims = outcome.data.communicationAssessment?.manipulationIndicators ?? [];
      expect(dims).toHaveLength(10);
      expect(dims.find((d) => d.dimension === 'credential-solicitation')?.score).toBeGreaterThan(0);
      expect(dims.find((d) => d.dimension === 'urgency')?.score).toBeGreaterThan(0);
    }
  });
});
