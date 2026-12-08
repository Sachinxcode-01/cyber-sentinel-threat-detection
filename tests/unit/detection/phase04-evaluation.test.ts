import { describe, expect, it } from 'vitest';
import { analyzeCommunication } from '@/core/detection/engine';
import type { CommunicationChannel } from '@/core/detection/types';
import evalDataset from '../../fixtures/phase04-evaluation-dataset.json';

describe('Phase 04 independent communication evaluation metrics', () => {
  it('measures precision, recall, F1, FPR, FNR, confusion matrix, and latency across synthetic dataset', () => {
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    const latenciesMs: number[] = [];
    const byChannel = new Map<string, { total: number; correct: number }>();

    for (const sample of evalDataset) {
      const started = performance.now();
      const outcome = analyzeCommunication({
        content: sample.content,
        channel: sample.channel as CommunicationChannel,
      });
      const elapsed = performance.now() - started;
      latenciesMs.push(elapsed);

      expect(outcome.success).toBe(true);
      if (!outcome.success) continue;

      const predictedThreat = outcome.data.riskScore >= 40;
      const actualThreat = sample.label === 'threat';

      if (actualThreat && predictedThreat) tp += 1;
      else if (!actualThreat && predictedThreat) fp += 1;
      else if (!actualThreat && !predictedThreat) tn += 1;
      else fn += 1;

      const chStat = byChannel.get(sample.channel) ?? { total: 0, correct: 0 };
      chStat.total += 1;
      if (predictedThreat === actualThreat) chStat.correct += 1;
      byChannel.set(sample.channel, chStat);
    }

    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    const fpr = fp + tn === 0 ? 0 : fp / (fp + tn);
    const fnr = tp + fn === 0 ? 0 : fn / (tp + fn);
    const avgLatencyMs = latenciesMs.reduce((a, b) => a + b, 0) / latenciesMs.length;

    // Emit sanitized summary for build verification logs
    console.info(
      '[Phase04Eval]',
      JSON.stringify({
        total: evalDataset.length,
        tp,
        fp,
        tn,
        fn,
        precision: Number(precision.toFixed(4)),
        recall: Number(recall.toFixed(4)),
        f1: Number(f1.toFixed(4)),
        fpr: Number(fpr.toFixed(4)),
        fnr: Number(fnr.toFixed(4)),
        avgLatencyMs: Number(avgLatencyMs.toFixed(3)),
        channels: Object.fromEntries(byChannel),
      }),
    );

    expect(tp).toBeGreaterThanOrEqual(11);
    expect(fp).toBe(0);
    expect(tn).toBe(12);
    expect(precision).toBeGreaterThanOrEqual(0.9);
    expect(recall).toBeGreaterThanOrEqual(0.9);
    expect(f1).toBeGreaterThanOrEqual(0.9);
    expect(fpr).toBeLessThanOrEqual(0.05);
  });
});
