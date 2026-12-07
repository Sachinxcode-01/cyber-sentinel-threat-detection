import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import evalDataset from '../../fixtures/evaluation-dataset.json';

describe('Labelled evaluation dataset metrics', () => {
  it('computes precision, recall, F1, and false-positive rate on the synthetic evaluation set', () => {
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;

    for (const sample of evalDataset) {
      const outcome = analyzeThreat(sample.content);
      expect(outcome.success).toBe(true);
      if (!outcome.success) continue;

      const predictedThreat = outcome.data.riskScore >= 40;
      const actualThreat = sample.label === 'threat';

      if (actualThreat && predictedThreat) tp += 1;
      else if (!actualThreat && predictedThreat) fp += 1;
      else if (!actualThreat && !predictedThreat) tn += 1;
      else fn += 1;
    }

    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    const fpr = fp + tn === 0 ? 0 : fp / (fp + tn);

    expect(tp).toBe(10);
    expect(fp).toBe(0);
    expect(tn).toBe(10);
    expect(fn).toBe(0);
    expect(precision).toBeGreaterThanOrEqual(0.9);
    expect(recall).toBeGreaterThanOrEqual(0.9);
    expect(f1).toBeGreaterThanOrEqual(0.9);
    expect(fpr).toBeLessThanOrEqual(0.1);
  });
});
