import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import type { DetectionFinding } from '@/core/detection/types';
import { classifyRiskScore } from '@/core/scoring/risk-levels';
import { calculateExplainableScore } from '@/core/scoring/scoring-engine';

describe('scoring-engine', () => {
  it('maps score boundaries to exact classifications', () => {
    expect(classifyRiskScore(0)).toBe('low');
    expect(classifyRiskScore(19)).toBe('low');
    expect(classifyRiskScore(20)).toBe('caution');
    expect(classifyRiskScore(39)).toBe('caution');
    expect(classifyRiskScore(40)).toBe('suspicious');
    expect(classifyRiskScore(59)).toBe('suspicious');
    expect(classifyRiskScore(60)).toBe('high');
    expect(classifyRiskScore(79)).toBe('high');
    expect(classifyRiskScore(80)).toBe('critical');
    expect(classifyRiskScore(100)).toBe('critical');
  });

  it('deduplicates repeated signals in the same group and clamps scores between 0 and 100', () => {
    const repeatedUrgency: DetectionFinding[] = Array.from({ length: 6 }, (_, idx) => ({
      id: `urg-${idx}`,
      ruleId: 'COERCE-003',
      signalGroup: 'artificial-urgency',
      category: 'social-engineering',
      title: 'Artificial urgency',
      description: 'Urgent wording',
      evidence: `immediately-${idx}`,
      severity: 'caution',
      weight: 10,
      startIndex: idx * 12,
      endIndex: idx * 12 + 10,
    }));

    const outcome = calculateExplainableScore(repeatedUrgency);
    expect(outcome.scoreContributions).toHaveLength(1);
    expect(outcome.scoreContributions[0]?.capped).toBe(true);
    expect(outcome.scoreContributions[0]?.appliedWeight).toBe(10);
    expect(outcome.riskScore).toBe(10);
  });

  it('produces identical deterministic results for identical inputs', () => {
    const input = 'URGENT: Share your OTP at http://sbi-verify.example/login immediately.';
    const first = analyzeThreat(input, { analyzedAt: '2026-12-07T00:00:00.000Z' });
    const second = analyzeThreat(input, { analyzedAt: '2026-12-07T00:00:00.000Z' });

    expect(first.success && second.success).toBe(true);
    if (first.success && second.success) {
      expect(first.data.riskScore).toBe(second.data.riskScore);
      expect(first.data.findings.length).toBe(second.data.findings.length);
      expect(first.data.scoreContributions).toEqual(second.data.scoreContributions);
    }
  });
});
