import { describe, expect, it } from 'vitest';
import { assessDigitalArrest, parseTranscriptText } from '@/core/digital-arrest/assessment-engine';
import {
  classifyAuthorityReferences,
  OFFICER_VERIFICATION_DISCLAIMER,
} from '@/core/digital-arrest/authority-classifier';
import {
  ALL_EMERGENCY_SITUATIONS,
  evaluateEmergencyPolicy,
} from '@/core/digital-arrest/emergency-policy';
import { evaluateDigitalArrestQuestionnaire } from '@/core/digital-arrest/questionnaire-engine';
import { redactSensitiveText } from '@/core/security/redaction';

describe('Phase 06 Digital Arrest detection, questionnaire & emergency policy', () => {
  it('detects contextual digital arrest, authority impersonation, isolation, and financial coercion', () => {
    const outcome = assessDigitalArrest({
      mode: 'message',
      messageText:
        'URGENT CBI & TRAI Notice Case #CBI-2026-9910: Your Aadhaar is linked to an illegal FedEx parcel. Stay on Skype video call and do not inform anyone or arrest warrant will execute. Transfer Rs. 50,000 to RBI safe custody UPI cbi.escrow@ybl.',
    });

    expect(outcome.success).toBe(true);
    if (!outcome.success) return;

    const { scanResult, authorityInspection, emergencyDecision, timeline } = outcome.data;
    expect(scanResult.riskScore).toBeGreaterThanOrEqual(80);
    expect(scanResult.riskLevel).toBe('critical');
    expect(scanResult.categories).toContain('digital-arrest');
    expect(authorityInspection.hasCoerciveImpersonation).toBe(true);
    expect(authorityInspection.officerIdentityVerificationPossible).toBe(false);
    expect(authorityInspection.disclaimer).toBe(OFFICER_VERIFICATION_DISCLAIMER);
    expect(emergencyDecision.triggerEmergency).toBe(true);
    expect(emergencyDecision.activeSituations).toContain('ongoing-communication');
    expect(emergencyDecision.activeSituations).toContain('immediate-payment-demand');
    expect(timeline.filter((t) => t.status === 'observed').length).toBeGreaterThanOrEqual(3);
  });

  it('does not classify ordinary government references or educational articles as active scams', () => {
    const advisory = assessDigitalArrest({
      mode: 'message',
      messageText:
        'Official RBI and Cyber Cell advisory: According to police, scammers often pretend to be CBI or TRAI officers and threaten digital arrest. Never share OTPs or transfer money; report fraud at 1930.',
    });
    expect(advisory.success).toBe(true);
    if (!advisory.success) return;

    expect(advisory.data.scanResult.riskScore).toBeLessThan(20);
    expect(advisory.data.scanResult.riskLevel).toBe('low');
    expect(advisory.data.authorityInspection.hasCoerciveImpersonation).toBe(false);
    expect(advisory.data.authorityInspection.hasOrdinaryOrEducationalReference).toBe(true);

    const ordinary = classifyAuthorityReferences(
      'I submitted my passport application at the regional passport office and checked TRAI tariff rules.',
    );
    expect(ordinary.hasCoerciveImpersonation).toBe(false);
    expect(ordinary.officerIdentityVerificationPossible).toBe(false);
  });

  it('parses and analyzes multi-turn conversation transcripts across stages', () => {
    const transcript = [
      'Caller: Calling from Mumbai Cyber Cell regarding FedEx parcel #FDX-8841.',
      'Caller: Stay on WhatsApp video call, keep camera on, and do not tell your family.',
      'Recipient: Can I visit the local police station?',
      'Caller: Mandatory secrecy applies. Break your FD and transfer to safe custody A/C 123456789012 IFSC SBIN0001234.',
    ].join('\n');

    const turns = parseTranscriptText(transcript);
    expect(turns).toHaveLength(4);
    expect(turns[0]?.speaker).toBe('caller');
    expect(turns[2]?.speaker).toBe('recipient');

    const outcome = assessDigitalArrest({
      mode: 'transcript',
      transcriptText: transcript,
    });
    expect(outcome.success).toBe(true);
    if (!outcome.success) return;

    expect(outcome.data.transcriptTurns).toHaveLength(4);
    expect(outcome.data.scanResult.riskScore).toBeGreaterThanOrEqual(75);
    expect(outcome.data.scanResult.extractedIocs?.ifscCodes).toContain('SBIN0001234');
    expect(outcome.data.timeline.every((s) => s.status !== 'not-observed')).toBe(true);
  });

  it('evaluates guided questionnaire and emits uncertainty guidance for unknown responses', () => {
    const qEval = evaluateDigitalArrestQuestionnaire({
      video_call_isolation: 'yes',
      escrow_transfer_demand: 'unknown',
      money_already_sent: 'no',
    });

    expect(qEval.answeredCount).toBe(3);
    expect(qEval.yesIds).toEqual(['video_call_isolation']);
    expect(qEval.noIds).toEqual(['money_already_sent']);
    expect(qEval.unknownIds).toEqual(['escrow_transfer_demand']);
    expect(qEval.uncertaintyNotices).toHaveLength(1);
    expect(qEval.completenessLabel).toContain('1 marked unknown');

    const assessed = assessDigitalArrest({
      mode: 'questionnaire',
      questionnaire: {
        video_call_isolation: 'unknown',
        authority_badge_claim: 'unknown',
      },
    });
    expect(assessed.success).toBe(true);
    if (!assessed.success) return;
    expect(assessed.data.scanResult.riskScore).toBe(0);
    expect(assessed.data.scanResult.explanations?.some((e) => e.includes('Unknown'))).toBe(true);
  });

  it('triggers score-independent emergency policy across all 6 emergency situations', () => {
    for (const situation of ALL_EMERGENCY_SITUATIONS) {
      const decision = evaluateEmergencyPolicy({ situations: [situation] });
      expect(decision.triggerEmergency).toBe(true);
      expect(decision.activeSituations).toContain(situation);
      expect(decision.actionPlans).toHaveLength(1);
      expect(decision.indiaHelpline).toBe('1930');
      expect(decision.indiaPortalUrl).toBe('https://cybercrime.gov.in/');
    }

    const fromQuestionnaire = evaluateEmergencyPolicy({
      questionnaire: { money_already_sent: 'yes' },
    });
    expect(fromQuestionnaire.triggerEmergency).toBe(true);
    expect(fromQuestionnaire.severity).toBe('critical-emergency');
    expect(fromQuestionnaire.headline).toContain('1930');
  });

  it('masks UPI handles, 10-digit Indian phone numbers, and Aadhaar/account numbers in redaction', () => {
    const raw =
      'Call +91 9876543210, send to fraud.desk@ybl or A/C 123456789012 with OTP: 654321';
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('fraud.desk@ybl');
    expect(redacted).not.toContain('123456789012');
    expect(redacted).not.toContain('654321');
    expect(redacted).toContain('[REDACTED_UPI]');
    expect(redacted).toContain('[REDACTED_PHONE]');
  });
});
