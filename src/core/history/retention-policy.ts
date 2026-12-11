import type { RetentionDays } from './types';

export const RETENTION_OPTIONS: Array<{ value: RetentionDays; label: string; description: string }> = [
  { value: 7,   label: '7 days',   description: 'Assessments expire after 7 days.' },
  { value: 30,  label: '30 days',  description: 'Assessments expire after 30 days.' },
  { value: 90,  label: '90 days',  description: 'Assessments expire after 90 days. Recommended.' },
  { value: 365, label: '1 year',   description: 'Assessments expire after one year.' },
  { value: -1,  label: 'Manual',   description: 'Retained until you delete them.' },
];

export function computeExpiresAt(retentionDays: RetentionDays): string | null {
  if (retentionDays === -1) return null;
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + retentionDays);
  return d.toISOString();
}

export function isValidRetentionDays(v: unknown): v is RetentionDays {
  return v === 7 || v === 30 || v === 90 || v === 365 || v === -1;
}
