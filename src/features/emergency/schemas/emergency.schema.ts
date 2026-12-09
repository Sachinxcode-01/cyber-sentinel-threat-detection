import { z } from 'zod';
import { ALL_EMERGENCY_SITUATIONS } from '@/core/digital-arrest/emergency-policy';
import type { EmergencySituationId } from '@/core/digital-arrest/types';

export const emergencySituationSchema = z.enum(
  ALL_EMERGENCY_SITUATIONS as [EmergencySituationId, ...EmergencySituationId[]],
);

export function parseEmergencySituationParam(
  raw: string | null | undefined,
): EmergencySituationId[] {
  if (!raw) return ['ongoing-communication'];
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const valid: EmergencySituationId[] = [];
  for (const part of parts) {
    const parsed = emergencySituationSchema.safeParse(part);
    if (parsed.success && !valid.includes(parsed.data)) {
      valid.push(parsed.data);
    }
  }
  return valid.length > 0 ? valid : ['ongoing-communication'];
}
